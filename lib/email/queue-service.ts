// 邮件队列服务
import { 
  EmailQueue, 
  QueueStatus, 
  SendEmailRequest,
  EmailDeliveryError,
  Mailbox 
} from '../types/email';
import { SMTPService, smtpServiceManager } from './smtp-service';
import { DEFAULT_EMAIL_SETTINGS, EMAIL_STATUS } from './config';

export interface QueueOptions {
  priority?: number;
  maxAttempts?: number;
  retryDelay?: number; // milliseconds
  scheduledAt?: Date;
}

export interface QueueStats {
  pending: number;
  sending: number;
  sent: number;
  failed: number;
  total: number;
}

export class EmailQueueService {
  private queue: EmailQueue[] = [];
  private processing = false;
  private processingInterval: NodeJS.Timeout | null = null;
  private readonly PROCESSING_INTERVAL = 5000; // 5 seconds
  private readonly DEFAULT_MAX_ATTEMPTS = 3;
  private readonly DEFAULT_RETRY_DELAY = 60000; // 1 minute

  constructor() {
    this.startProcessing();
  }

  /**
   * 添加邮件到发送队列
   */
  async addToQueue(
    mailbox: Mailbox,
    request: SendEmailRequest,
    options: QueueOptions = {}
  ): Promise<string> {
    const queueItem: EmailQueue = {
      id: this.generateId(),
      mailboxId: mailbox.id,
      fromAddress: mailbox.emailAddress,
      toAddresses: request.to,
      ccAddresses: request.cc,
      bccAddresses: request.bcc,
      subject: request.subject,
      bodyHtml: request.bodyHtml,
      bodyText: request.bodyText,
      attachments: request.attachments,
      priority: options.priority || 3,
      status: 'pending',
      attempts: 0,
      maxAttempts: options.maxAttempts || this.DEFAULT_MAX_ATTEMPTS,
      scheduledAt: options.scheduledAt || new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 验证邮件大小
    const emailSize = this.calculateEmailSize(queueItem);
    if (emailSize > DEFAULT_EMAIL_SETTINGS.maxEmailSize) {
      throw new EmailDeliveryError('Email size exceeds maximum limit');
    }

    // 按优先级插入队列
    this.insertByPriority(queueItem);
    
    console.log(`Email queued: ${queueItem.id} for ${mailbox.emailAddress}`);
    return queueItem.id;
  }

  /**
   * 按优先级插入队列
   */
  private insertByPriority(item: EmailQueue): void {
    let inserted = false;
    for (let i = 0; i < this.queue.length; i++) {
      if (this.queue[i].priority < item.priority) {
        this.queue.splice(i, 0, item);
        inserted = true;
        break;
      }
    }
    if (!inserted) {
      this.queue.push(item);
    }
  }

  /**
   * 开始处理队列
   */
  private startProcessing(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
    }

    this.processingInterval = setInterval(async () => {
      if (!this.processing) {
        await this.processQueue();
      }
    }, this.PROCESSING_INTERVAL);
  }

  /**
   * 处理队列中的邮件
   */
  private async processQueue(): Promise<void> {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    try {
      const now = new Date();
      const readyItems = this.queue.filter(
        item => item.status === 'pending' && item.scheduledAt <= now
      );

      for (const item of readyItems.slice(0, 5)) { // 每次处理最多5封邮件
        await this.processQueueItem(item);
      }
    } catch (error) {
      console.error('Queue processing error:', error);
    } finally {
      this.processing = false;
    }
  }

  /**
   * 处理单个队列项
   */
  private async processQueueItem(item: EmailQueue): Promise<void> {
    try {
      // 更新状态为发送中
      item.status = 'sending';
      item.attempts++;
      item.updatedAt = new Date();

      // 获取域名
      const domain = item.fromAddress.split('@')[1];
      const smtpService = smtpServiceManager.getService(domain);

      // 发送邮件
      const messageId = await smtpService.sendQueuedEmail(item);
      
      // 更新状态为已发送
      item.status = 'sent';
      item.sentAt = new Date();
      item.updatedAt = new Date();
      
      console.log(`Email sent successfully: ${item.id}, MessageID: ${messageId}`);
      
      // 从队列中移除
      this.removeFromQueue(item.id);
      
    } catch (error) {
      console.error(`Failed to send email ${item.id}:`, error);
      
      // 更新错误信息
      item.errorMessage = error instanceof Error ? error.message : 'Unknown error';
      item.updatedAt = new Date();
      
      // 检查是否需要重试
      if (item.attempts >= item.maxAttempts) {
        item.status = 'failed';
        console.log(`Email failed permanently: ${item.id}`);
        // 可以选择从队列中移除失败的邮件，或者保留用于分析
        // this.removeFromQueue(item.id);
      } else {
        // 重新调度
        item.status = 'pending';
        item.scheduledAt = new Date(Date.now() + this.DEFAULT_RETRY_DELAY * item.attempts);
        console.log(`Email rescheduled for retry: ${item.id}, attempt ${item.attempts}`);
      }
    }
  }

  /**
   * 从队列中移除项目
   */
  private removeFromQueue(id: string): void {
    const index = this.queue.findIndex(item => item.id === id);
    if (index !== -1) {
      this.queue.splice(index, 1);
    }
  }

  /**
   * 获取队列状态
   */
  getQueueStats(): QueueStats {
    const stats = {
      pending: 0,
      sending: 0,
      sent: 0,
      failed: 0,
      total: this.queue.length,
    };

    for (const item of this.queue) {
      stats[item.status]++;
    }

    return stats;
  }

  /**
   * 获取特定邮箱的队列项
   */
  getQueueByMailbox(mailboxId: string): EmailQueue[] {
    return this.queue.filter(item => item.mailboxId === mailboxId);
  }

  /**
   * 获取队列项详情
   */
  getQueueItem(id: string): EmailQueue | undefined {
    return this.queue.find(item => item.id === id);
  }

  /**
   * 取消队列中的邮件
   */
  cancelQueueItem(id: string): boolean {
    const item = this.queue.find(item => item.id === id);
    if (item && item.status === 'pending') {
      this.removeFromQueue(id);
      return true;
    }
    return false;
  }

  /**
   * 重试失败的邮件
   */
  retryFailedEmail(id: string): boolean {
    const item = this.queue.find(item => item.id === id);
    if (item && item.status === 'failed') {
      item.status = 'pending';
      item.attempts = 0;
      item.errorMessage = undefined;
      item.scheduledAt = new Date();
      item.updatedAt = new Date();
      return true;
    }
    return false;
  }

  /**
   * 清理已完成的队列项
   */
  cleanupCompleted(olderThanHours: number = 24): number {
    const cutoffTime = new Date(Date.now() - olderThanHours * 60 * 60 * 1000);
    const initialLength = this.queue.length;
    
    this.queue = this.queue.filter(item => {
      return !(item.status === 'sent' && item.sentAt && item.sentAt < cutoffTime);
    });
    
    return initialLength - this.queue.length;
  }

  /**
   * 暂停队列处理
   */
  pauseProcessing(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }
  }

  /**
   * 恢复队列处理
   */
  resumeProcessing(): void {
    if (!this.processingInterval) {
      this.startProcessing();
    }
  }

  /**
   * 停止队列服务
   */
  stop(): void {
    this.pauseProcessing();
    this.processing = false;
  }

  /**
   * 计算邮件大小
   */
  private calculateEmailSize(item: EmailQueue): number {
    let size = 0;
    
    size += (item.subject?.length || 0) * 2;
    size += (item.bodyText?.length || 0) * 2;
    size += (item.bodyHtml?.length || 0) * 2;
    
    if (item.attachments) {
      for (const attachment of item.attachments) {
        if (Buffer.isBuffer(attachment.content)) {
          size += attachment.content.length;
        } else if (typeof attachment.content === 'string') {
          size += attachment.content.length * 2;
        }
      }
    }
    
    return size;
  }

  /**
   * 生成唯一ID
   */
  private generateId(): string {
    return `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// 全局邮件队列服务实例
export const emailQueueService = new EmailQueueService();

// 优雅关闭处理
process.on('SIGTERM', () => {
  console.log('Shutting down email queue service...');
  emailQueueService.stop();
});

process.on('SIGINT', () => {
  console.log('Shutting down email queue service...');
  emailQueueService.stop();
});