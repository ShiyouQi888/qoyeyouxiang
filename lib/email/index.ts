// 邮件服务主入口文件
export * from './config';
export * from './smtp-service';
export * from './imap-service';
export * from './queue-service';

import { SMTPService, smtpServiceManager } from './smtp-service';
import { IMAPService, imapServiceManager } from './imap-service';
import { EmailQueueService, emailQueueService } from './queue-service';
import { 
  SendEmailRequest, 
  Mailbox, 
  Domain,
  EmailListRequest,
  EmailListResponse,
  Email,
  SMTPConfig,
  IMAPConfig,
  EmailDeliveryError
} from '../types/email';

/**
 * 邮件服务管理器 - 统一管理所有邮件相关功能
 */
export class EmailService {
  private smtpManager = smtpServiceManager;
  private imapManager = imapServiceManager;
  private queueService = emailQueueService;

  /**
   * 发送邮件（添加到队列）
   */
  async sendEmail(
    mailbox: Mailbox,
    request: SendEmailRequest,
    options?: {
      priority?: number;
      scheduledAt?: Date;
      immediate?: boolean; // 是否立即发送，跳过队列
    }
  ): Promise<string> {
    try {
      if (options?.immediate) {
        // 立即发送，不使用队列
        const domain = mailbox.emailAddress.split('@')[1];
        const smtpService = this.smtpManager.getService(domain);
        return await smtpService.sendEmail(request, mailbox.emailAddress);
      } else {
        // 添加到队列
        return await this.queueService.addToQueue(mailbox, request, {
          priority: options?.priority,
          scheduledAt: options?.scheduledAt,
        });
      }
    } catch (error) {
      console.error('Failed to send email:', error);
      throw error;
    }
  }

  /**
   * 接收邮件
   */
  async receiveEmails(
    mailbox: Mailbox,
    options?: {
      folder?: string;
      limit?: number;
      unreadOnly?: boolean;
    }
  ): Promise<Email[]> {
    try {
      const domain = mailbox.emailAddress.split('@')[1];
      const imapService = this.imapManager.getService(domain);
      
      // 选择邮箱文件夹
      await imapService.selectMailbox(options?.folder || 'INBOX');
      
      // 构建搜索条件
      const criteria = options?.unreadOnly ? ['UNSEEN'] : ['ALL'];
      
      // 获取邮件列表
      const messages = await imapService.fetchMessages(criteria, options?.limit);
      
      // 转换为Email格式
      const emails: Email[] = [];
      for (const message of messages) {
        const fullMessage = await imapService.fetchFullMessage(message.uid);
        
        const email: Email = {
          id: `${mailbox.id}_${message.uid}`,
          mailboxId: mailbox.id,
          messageId: message.envelope.messageId,
          threadId: message.envelope.inReplyTo,
          fromAddress: message.envelope.from[0]?.email || '',
          fromName: message.envelope.from[0]?.name,
          toAddresses: message.envelope.to,
          ccAddresses: message.envelope.cc,
          bccAddresses: message.envelope.bcc,
          subject: message.envelope.subject,
          bodyText: fullMessage.text,
          bodyHtml: fullMessage.html,
          isRead: message.flags.includes('\\Seen'),
          isStarred: message.flags.includes('\\Flagged'),
          isDeleted: false,
          isSpam: false,
          folder: 'INBOX',
          hasAttachments: (fullMessage.attachments?.length || 0) > 0,
          sizeBytes: message.size,
          receivedAt: message.date,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        
        emails.push(email);
      }
      
      return emails;
    } catch (error) {
      console.error('Failed to receive emails:', error);
      throw error;
    }
  }

  /**
   * 标记邮件为已读
   */
  async markAsRead(mailbox: Mailbox, emailIds: string[]): Promise<void> {
    try {
      const domain = mailbox.emailAddress.split('@')[1];
      const imapService = this.imapManager.getService(domain);
      
      // 提取UID
      const uids = emailIds.map(id => parseInt(id.split('_')[1]));
      
      await imapService.markAsRead(uids);
    } catch (error) {
      console.error('Failed to mark emails as read:', error);
      throw error;
    }
  }

  /**
   * 标记邮件为未读
   */
  async markAsUnread(mailbox: Mailbox, emailIds: string[]): Promise<void> {
    try {
      const domain = mailbox.emailAddress.split('@')[1];
      const imapService = this.imapManager.getService(domain);
      
      const uids = emailIds.map(id => parseInt(id.split('_')[1]));
      
      await imapService.markAsUnread(uids);
    } catch (error) {
      console.error('Failed to mark emails as unread:', error);
      throw error;
    }
  }

  /**
   * 删除邮件
   */
  async deleteEmails(mailbox: Mailbox, emailIds: string[]): Promise<void> {
    try {
      const domain = mailbox.emailAddress.split('@')[1];
      const imapService = this.imapManager.getService(domain);
      
      const uids = emailIds.map(id => parseInt(id.split('_')[1]));
      
      await imapService.deleteMessages(uids);
    } catch (error) {
      console.error('Failed to delete emails:', error);
      throw error;
    }
  }

  /**
   * 移动邮件到文件夹
   */
  async moveToFolder(mailbox: Mailbox, emailIds: string[], targetFolder: string): Promise<void> {
    try {
      const domain = mailbox.emailAddress.split('@')[1];
      const imapService = this.imapManager.getService(domain);
      
      const uids = emailIds.map(id => parseInt(id.split('_')[1]));
      
      await imapService.moveToFolder(uids, targetFolder);
    } catch (error) {
      console.error('Failed to move emails:', error);
      throw error;
    }
  }

  /**
   * 测试邮件服务连接
   */
  async testConnection(
    domain: string,
    smtpConfig?: SMTPConfig,
    imapConfig?: IMAPConfig
  ): Promise<{
    smtp: { success: boolean; message: string };
    imap: { success: boolean; message: string };
  }> {
    const results = {
      smtp: { success: false, message: '' },
      imap: { success: false, message: '' },
    };

    try {
      // 测试SMTP连接
      const smtpService = this.smtpManager.getService(domain, smtpConfig);
      results.smtp = await smtpService.testConnection();
    } catch (error) {
      results.smtp = {
        success: false,
        message: error instanceof Error ? error.message : 'SMTP test failed',
      };
    }

    try {
      // 测试IMAP连接
      const imapService = this.imapManager.getService(domain, imapConfig);
      results.imap = await imapService.testConnection();
    } catch (error) {
      results.imap = {
        success: false,
        message: error instanceof Error ? error.message : 'IMAP test failed',
      };
    }

    return results;
  }

  /**
   * 获取邮件队列状态
   */
  getQueueStats() {
    return this.queueService.getQueueStats();
  }

  /**
   * 获取特定邮箱的队列项
   */
  getMailboxQueue(mailboxId: string) {
    return this.queueService.getQueueByMailbox(mailboxId);
  }

  /**
   * 重试失败的邮件
   */
  retryFailedEmail(queueId: string): boolean {
    return this.queueService.retryFailedEmail(queueId);
  }

  /**
   * 取消队列中的邮件
   */
  cancelQueuedEmail(queueId: string): boolean {
    return this.queueService.cancelQueueItem(queueId);
  }

  /**
   * 清理已完成的队列项
   */
  cleanupQueue(olderThanHours: number = 24): number {
    return this.queueService.cleanupCompleted(olderThanHours);
  }

  /**
   * 关闭所有连接
   */
  async shutdown(): Promise<void> {
    try {
      this.queueService.stop();
      await this.smtpManager.closeAll();
      await this.imapManager.disconnectAll();
    } catch (error) {
      console.error('Error during email service shutdown:', error);
    }
  }
}

// 全局邮件服务实例
export const emailService = new EmailService();

// 导出常用类型和错误
export {
  EmailDeliveryError,
  type SendEmailRequest,
  type Mailbox,
  type Domain,
  type Email,
  type EmailListRequest,
  type EmailListResponse,
  type SMTPConfig,
  type IMAPConfig,
};

// 优雅关闭处理
process.on('SIGTERM', async () => {
  console.log('Shutting down email service...');
  await emailService.shutdown();
});

process.on('SIGINT', async () => {
  console.log('Shutting down email service...');
  await emailService.shutdown();
});