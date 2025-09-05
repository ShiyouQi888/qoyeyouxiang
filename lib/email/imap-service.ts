// IMAP 邮件接收服务
import Imap from 'node-imap';
import { simpleParser, ParsedMail } from 'mailparser';
import { 
  IMAPConfig, 
  Email, 
  EmailFolder, 
  EmailAddress,
  EmailAttachment,
  EmailError 
} from '../types/email';
import { getImapConfig, validateEmailConfig, EMAIL_FOLDERS } from './config';

export interface IMAPMessage {
  uid: number;
  flags: string[];
  date: Date;
  size: number;
  envelope: {
    from: EmailAddress[];
    to: EmailAddress[];
    cc?: EmailAddress[];
    bcc?: EmailAddress[];
    subject: string;
    messageId: string;
    inReplyTo?: string;
  };
}

export interface SyncResult {
  newEmails: Email[];
  updatedEmails: Email[];
  deletedEmails: string[];
  totalProcessed: number;
}

export class IMAPService {
  private imap: Imap | null = null;
  private config: IMAPConfig;
  private isConnected = false;

  constructor(private domain: string, customConfig?: IMAPConfig) {
    this.config = customConfig || getImapConfig(domain);
  }

  private async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!validateEmailConfig(this.config)) {
        reject(new EmailError('Invalid IMAP configuration', 'INVALID_CONFIG'));
        return;
      }

      this.imap = new Imap({
        user: this.config.auth.user,
        password: this.config.auth.pass,
        host: this.config.host,
        port: this.config.port,
        tls: this.config.secure,
        connTimeout: 60000, // 60 seconds
        authTimeout: 30000, // 30 seconds
        keepalive: true,
      });

      this.imap.once('ready', () => {
        this.isConnected = true;
        resolve();
      });

      this.imap.once('error', (err) => {
        this.isConnected = false;
        reject(new EmailError(`IMAP connection error: ${err.message}`, 'CONNECTION_ERROR'));
      });

      this.imap.once('end', () => {
        this.isConnected = false;
      });

      this.imap.connect();
    });
  }

  private async ensureConnected(): Promise<void> {
    if (!this.isConnected || !this.imap) {
      await this.connect();
    }
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      await this.connect();
      await this.disconnect();
      return { success: true, message: 'IMAP connection successful' };
    } catch (error) {
      return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async getMailboxes(): Promise<string[]> {
    await this.ensureConnected();
    
    return new Promise((resolve, reject) => {
      this.imap!.getBoxes((err, boxes) => {
        if (err) {
          reject(new EmailError(`Failed to get mailboxes: ${err.message}`, 'MAILBOX_ERROR'));
          return;
        }
        
        const mailboxNames = this.extractMailboxNames(boxes);
        resolve(mailboxNames);
      });
    });
  }

  private extractMailboxNames(boxes: any, prefix = ''): string[] {
    const names: string[] = [];
    
    for (const [name, box] of Object.entries(boxes)) {
      const fullName = prefix ? `${prefix}${box.delimiter}${name}` : name;
      names.push(fullName);
      
      if (box.children) {
        names.push(...this.extractMailboxNames(box.children, fullName));
      }
    }
    
    return names;
  }

  async selectMailbox(mailbox: string = 'INBOX'): Promise<{ totalMessages: number; newMessages: number }> {
    await this.ensureConnected();
    
    return new Promise((resolve, reject) => {
      this.imap!.openBox(mailbox, false, (err, box) => {
        if (err) {
          reject(new EmailError(`Failed to select mailbox: ${err.message}`, 'MAILBOX_ERROR'));
          return;
        }
        
        resolve({
          totalMessages: box.messages.total,
          newMessages: box.messages.new,
        });
      });
    });
  }

  async fetchMessages(
    criteria: string[] = ['UNSEEN'], 
    limit?: number
  ): Promise<IMAPMessage[]> {
    await this.ensureConnected();
    
    return new Promise((resolve, reject) => {
      this.imap!.search(criteria, (err, uids) => {
        if (err) {
          reject(new EmailError(`Search failed: ${err.message}`, 'SEARCH_ERROR'));
          return;
        }
        
        if (uids.length === 0) {
          resolve([]);
          return;
        }
        
        // 限制获取的邮件数量
        const targetUids = limit ? uids.slice(-limit) : uids;
        
        const fetch = this.imap!.fetch(targetUids, {
          bodies: 'HEADER.FIELDS (FROM TO CC BCC SUBJECT DATE MESSAGE-ID IN-REPLY-TO)',
          struct: true,
        });
        
        const messages: IMAPMessage[] = [];
        
        fetch.on('message', (msg, seqno) => {
          let uid: number;
          let flags: string[] = [];
          let date: Date = new Date();
          let size = 0;
          let envelope: any = {};
          
          msg.on('attributes', (attrs) => {
            uid = attrs.uid;
            flags = attrs.flags;
            date = attrs.date;
            size = attrs.size;
            envelope = attrs.envelope;
          });
          
          msg.on('body', (stream, info) => {
            let buffer = '';
            stream.on('data', (chunk) => {
              buffer += chunk.toString('ascii');
            });
            
            stream.once('end', () => {
              const parsed = Imap.parseHeader(buffer);
              
              messages.push({
                uid,
                flags,
                date,
                size,
                envelope: {
                  from: this.parseEmailAddresses(parsed.from),
                  to: this.parseEmailAddresses(parsed.to),
                  cc: this.parseEmailAddresses(parsed.cc),
                  bcc: this.parseEmailAddresses(parsed.bcc),
                  subject: parsed.subject?.[0] || '',
                  messageId: parsed['message-id']?.[0] || '',
                  inReplyTo: parsed['in-reply-to']?.[0],
                },
              });
            });
          });
        });
        
        fetch.once('error', (err) => {
          reject(new EmailError(`Fetch failed: ${err.message}`, 'FETCH_ERROR'));
        });
        
        fetch.once('end', () => {
          resolve(messages);
        });
      });
    });
  }

  async fetchFullMessage(uid: number): Promise<ParsedMail> {
    await this.ensureConnected();
    
    return new Promise((resolve, reject) => {
      const fetch = this.imap!.fetch([uid], { bodies: '' });
      
      fetch.on('message', (msg) => {
        msg.on('body', (stream) => {
          simpleParser(stream, (err, parsed) => {
            if (err) {
              reject(new EmailError(`Parse failed: ${err.message}`, 'PARSE_ERROR'));
              return;
            }
            resolve(parsed);
          });
        });
      });
      
      fetch.once('error', (err) => {
        reject(new EmailError(`Fetch full message failed: ${err.message}`, 'FETCH_ERROR'));
      });
    });
  }

  async markAsRead(uids: number[]): Promise<void> {
    await this.ensureConnected();
    
    return new Promise((resolve, reject) => {
      this.imap!.addFlags(uids, ['\\Seen'], (err) => {
        if (err) {
          reject(new EmailError(`Mark as read failed: ${err.message}`, 'FLAG_ERROR'));
          return;
        }
        resolve();
      });
    });
  }

  async markAsUnread(uids: number[]): Promise<void> {
    await this.ensureConnected();
    
    return new Promise((resolve, reject) => {
      this.imap!.delFlags(uids, ['\\Seen'], (err) => {
        if (err) {
          reject(new EmailError(`Mark as unread failed: ${err.message}`, 'FLAG_ERROR'));
          return;
        }
        resolve();
      });
    });
  }

  async moveToFolder(uids: number[], targetFolder: string): Promise<void> {
    await this.ensureConnected();
    
    return new Promise((resolve, reject) => {
      this.imap!.move(uids, targetFolder, (err) => {
        if (err) {
          reject(new EmailError(`Move to folder failed: ${err.message}`, 'MOVE_ERROR'));
          return;
        }
        resolve();
      });
    });
  }

  async deleteMessages(uids: number[]): Promise<void> {
    await this.ensureConnected();
    
    return new Promise((resolve, reject) => {
      this.imap!.addFlags(uids, ['\\Deleted'], (err) => {
        if (err) {
          reject(new EmailError(`Delete failed: ${err.message}`, 'DELETE_ERROR'));
          return;
        }
        
        this.imap!.expunge((expungeErr) => {
          if (expungeErr) {
            reject(new EmailError(`Expunge failed: ${expungeErr.message}`, 'EXPUNGE_ERROR'));
            return;
          }
          resolve();
        });
      });
    });
  }

  private parseEmailAddresses(addresses: string[] | undefined): EmailAddress[] {
    if (!addresses || addresses.length === 0) return [];
    
    return addresses.map(addr => {
      const match = addr.match(/^(.+?)\s*<(.+)>$/);
      if (match) {
        return {
          name: match[1].replace(/"/g, '').trim(),
          email: match[2].trim(),
        };
      }
      return { email: addr.trim() };
    });
  }

  async disconnect(): Promise<void> {
    if (this.imap && this.isConnected) {
      this.imap.end();
      this.isConnected = false;
    }
  }
}

// IMAP 服务管理器
export class IMAPServiceManager {
  private services: Map<string, IMAPService> = new Map();

  getService(domain: string, config?: IMAPConfig): IMAPService {
    const key = `${domain}-${config ? JSON.stringify(config) : 'default'}`;
    
    if (!this.services.has(key)) {
      this.services.set(key, new IMAPService(domain, config));
    }
    
    return this.services.get(key)!;
  }

  async disconnectAll(): Promise<void> {
    for (const service of this.services.values()) {
      await service.disconnect();
    }
    this.services.clear();
  }

  async testAllConnections(): Promise<{ domain: string; result: { success: boolean; message: string } }[]> {
    const results = [];
    
    for (const [key, service] of this.services.entries()) {
      const domain = key.split('-')[0];
      const result = await service.testConnection();
      results.push({ domain, result });
    }
    
    return results;
  }
}

// 全局 IMAP 服务管理器实例
export const imapServiceManager = new IMAPServiceManager();