// SMTP 邮件发送服务
import nodemailer, { Transporter, SendMailOptions } from 'nodemailer';
import { 
  SMTPConfig, 
  SendEmailRequest, 
  EmailQueue, 
  QueueStatus,
  EmailDeliveryError,
  EmailAddress 
} from '../types/email';
import { getSmtpConfig, validateEmailConfig, DEFAULT_EMAIL_SETTINGS } from './config';

export class SMTPService {
  private transporter: Transporter | null = null;
  private config: SMTPConfig;

  constructor(private domain: string, customConfig?: SMTPConfig) {
    this.config = customConfig || getSmtpConfig(domain);
    this.initializeTransporter();
  }

  private async initializeTransporter(): Promise<void> {
    try {
      if (!validateEmailConfig(this.config)) {
        throw new EmailDeliveryError('Invalid SMTP configuration');
      }

      this.transporter = nodemailer.createTransporter({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        auth: {
          user: this.config.auth.user,
          pass: this.config.auth.pass,
        },
        // 连接超时设置
        connectionTimeout: 60000, // 60 seconds
        greetingTimeout: 30000, // 30 seconds
        socketTimeout: 60000, // 60 seconds
      });

      // 验证连接
      await this.verifyConnection();
    } catch (error) {
      console.error('Failed to initialize SMTP transporter:', error);
      throw new EmailDeliveryError(`SMTP initialization failed: ${error}`);
    }
  }

  async verifyConnection(): Promise<boolean> {
    if (!this.transporter) {
      throw new EmailDeliveryError('SMTP transporter not initialized');
    }

    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      console.error('SMTP connection verification failed:', error);
      throw new EmailDeliveryError(`SMTP connection failed: ${error}`);
    }
  }

  async sendEmail(request: SendEmailRequest, fromAddress: string): Promise<string> {
    if (!this.transporter) {
      await this.initializeTransporter();
    }

    try {
      // 验证邮件大小
      const emailSize = this.calculateEmailSize(request);
      if (emailSize > DEFAULT_EMAIL_SETTINGS.maxEmailSize) {
        throw new EmailDeliveryError('Email size exceeds maximum limit');
      }

      // 验证收件人数量
      const totalRecipients = request.to.length + (request.cc?.length || 0) + (request.bcc?.length || 0);
      if (totalRecipients > DEFAULT_EMAIL_SETTINGS.maxRecipientsPerEmail) {
        throw new EmailDeliveryError('Too many recipients');
      }

      const mailOptions: SendMailOptions = {
        from: fromAddress,
        to: this.formatEmailAddresses(request.to),
        cc: request.cc ? this.formatEmailAddresses(request.cc) : undefined,
        bcc: request.bcc ? this.formatEmailAddresses(request.bcc) : undefined,
        subject: request.subject,
        text: request.bodyText,
        html: request.bodyHtml,
        attachments: request.attachments?.map(att => ({
          filename: att.filename,
          content: att.content,
          contentType: att.contentType,
          encoding: att.encoding,
          cid: att.cid,
        })),
        priority: this.mapPriority(request.priority || 3),
      };

      const result = await this.transporter!.sendMail(mailOptions);
      return result.messageId;
    } catch (error) {
      console.error('Failed to send email:', error);
      throw new EmailDeliveryError(`Email sending failed: ${error}`);
    }
  }

  async sendQueuedEmail(queueItem: EmailQueue): Promise<string> {
    const request: SendEmailRequest = {
      to: queueItem.toAddresses,
      cc: queueItem.ccAddresses,
      bcc: queueItem.bccAddresses,
      subject: queueItem.subject || '',
      bodyText: queueItem.bodyText,
      bodyHtml: queueItem.bodyHtml,
      attachments: queueItem.attachments,
      priority: queueItem.priority,
    };

    return await this.sendEmail(request, queueItem.fromAddress);
  }

  private formatEmailAddresses(addresses: EmailAddress[]): string {
    return addresses
      .map(addr => addr.name ? `"${addr.name}" <${addr.email}>` : addr.email)
      .join(', ');
  }

  private mapPriority(priority: number): 'high' | 'normal' | 'low' {
    if (priority >= 5) return 'high';
    if (priority <= 1) return 'low';
    return 'normal';
  }

  private calculateEmailSize(request: SendEmailRequest): number {
    let size = 0;
    
    // 计算文本内容大小
    size += (request.subject?.length || 0) * 2; // UTF-8 可能占用2字节
    size += (request.bodyText?.length || 0) * 2;
    size += (request.bodyHtml?.length || 0) * 2;
    
    // 计算附件大小
    if (request.attachments) {
      for (const attachment of request.attachments) {
        if (Buffer.isBuffer(attachment.content)) {
          size += attachment.content.length;
        } else if (typeof attachment.content === 'string') {
          size += attachment.content.length * 2;
        }
      }
    }
    
    return size;
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      await this.verifyConnection();
      return { success: true, message: 'SMTP connection successful' };
    } catch (error) {
      return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async close(): Promise<void> {
    if (this.transporter) {
      this.transporter.close();
      this.transporter = null;
    }
  }
}

// SMTP 服务管理器
export class SMTPServiceManager {
  private services: Map<string, SMTPService> = new Map();

  getService(domain: string, config?: SMTPConfig): SMTPService {
    const key = `${domain}-${config ? JSON.stringify(config) : 'default'}`;
    
    if (!this.services.has(key)) {
      this.services.set(key, new SMTPService(domain, config));
    }
    
    return this.services.get(key)!;
  }

  async closeAll(): Promise<void> {
    for (const service of this.services.values()) {
      await service.close();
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

// 全局 SMTP 服务管理器实例
export const smtpServiceManager = new SMTPServiceManager();