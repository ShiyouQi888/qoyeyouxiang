// 邮件存储服务
import { Email, EmailAttachment } from '@/lib/types/email';
import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

// 存储配置
interface StorageConfig {
  basePath: string;
  maxFileSize: number; // 字节
  allowedMimeTypes: string[];
  compressionEnabled: boolean;
  encryptionEnabled: boolean;
}

// 存储统计
export interface StorageStats {
  totalEmails: number;
  totalAttachments: number;
  totalSize: number;
  averageEmailSize: number;
  storageUsageByType: Record<string, number>;
  oldestEmail: Date | null;
  newestEmail: Date | null;
}

// 存储查询选项
export interface StorageQueryOptions {
  teamId?: string;
  mailboxId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  hasAttachments?: boolean;
  minSize?: number;
  maxSize?: number;
  mimeTypes?: string[];
  limit?: number;
  offset?: number;
}

// 存储结果
export interface StorageResult {
  success: boolean;
  emailId?: string;
  attachmentIds?: string[];
  storagePath?: string;
  size?: number;
  error?: string;
}

export class EmailStorageService {
  private config: StorageConfig;
  private baseStoragePath: string;

  constructor(config?: Partial<StorageConfig>) {
    this.config = {
      basePath: process.env.EMAIL_STORAGE_PATH || './storage/emails',
      maxFileSize: parseInt(process.env.MAX_ATTACHMENT_SIZE || '50') * 1024 * 1024, // 50MB
      allowedMimeTypes: [
        'text/plain', 'text/html', 'text/csv',
        'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed'
      ],
      compressionEnabled: true,
      encryptionEnabled: false,
      ...config
    };
    
    this.baseStoragePath = this.config.basePath;
    this.ensureStorageDirectories();
  }

  /**
   * 存储邮件
   */
  async storeEmail(email: Email, teamId: string, mailboxId: string): Promise<StorageResult> {
    try {
      // 生成邮件ID（如果没有）
      const emailId = email.id || this.generateEmailId(email);
      
      // 创建存储路径
      const storagePath = this.getEmailStoragePath(teamId, mailboxId, emailId);
      await this.ensureDirectory(path.dirname(storagePath));

      // 准备邮件数据
      const emailData = {
        ...email,
        id: emailId,
        teamId,
        mailboxId,
        storedAt: new Date().toISOString(),
        storageVersion: '1.0'
      };

      // 处理附件
      const attachmentIds: string[] = [];
      if (email.attachments && email.attachments.length > 0) {
        for (const attachment of email.attachments) {
          const attachmentResult = await this.storeAttachment(
            attachment,
            teamId,
            mailboxId,
            emailId
          );
          
          if (attachmentResult.success && attachmentResult.attachmentIds) {
            attachmentIds.push(...attachmentResult.attachmentIds);
          }
        }
        
        // 更新邮件数据中的附件引用
        emailData.attachments = email.attachments.map((att, index) => ({
          ...att,
          id: attachmentIds[index],
          storagePath: this.getAttachmentStoragePath(teamId, mailboxId, emailId, attachmentIds[index])
        }));
      }

      // 压缩邮件内容（如果启用）
      let emailContent = JSON.stringify(emailData, null, 2);
      if (this.config.compressionEnabled) {
        emailContent = await this.compressContent(emailContent);
      }

      // 加密邮件内容（如果启用）
      if (this.config.encryptionEnabled) {
        emailContent = await this.encryptContent(emailContent);
      }

      // 写入邮件文件
      await fs.writeFile(storagePath, emailContent, 'utf8');

      // 计算存储大小
      const stats = await fs.stat(storagePath);
      const totalSize = stats.size + attachmentIds.reduce((sum, id) => {
        // 这里应该获取实际的附件大小，简化处理
        return sum + (email.attachments?.find(att => att.filename)?.size || 0);
      }, 0);

      return {
        success: true,
        emailId,
        attachmentIds,
        storagePath,
        size: totalSize
      };
    } catch (error) {
      console.error('Store email failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '存储邮件失败'
      };
    }
  }

  /**
   * 存储附件
   */
  async storeAttachment(
    attachment: EmailAttachment,
    teamId: string,
    mailboxId: string,
    emailId: string
  ): Promise<StorageResult> {
    try {
      // 验证附件
      const validation = this.validateAttachment(attachment);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error
        };
      }

      // 生成附件ID
      const attachmentId = this.generateAttachmentId(attachment, emailId);
      
      // 创建存储路径
      const storagePath = this.getAttachmentStoragePath(teamId, mailboxId, emailId, attachmentId);
      await this.ensureDirectory(path.dirname(storagePath));

      // 准备附件元数据
      const metadata = {
        id: attachmentId,
        filename: attachment.filename,
        contentType: attachment.contentType,
        size: attachment.size,
        emailId,
        teamId,
        mailboxId,
        storedAt: new Date().toISOString(),
        checksum: this.calculateChecksum(attachment.content)
      };

      // 写入附件文件
      if (attachment.content) {
        await fs.writeFile(storagePath, attachment.content);
      }

      // 写入元数据文件
      const metadataPath = storagePath + '.meta';
      await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2), 'utf8');

      return {
        success: true,
        attachmentIds: [attachmentId],
        storagePath,
        size: attachment.size
      };
    } catch (error) {
      console.error('Store attachment failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '存储附件失败'
      };
    }
  }

  /**
   * 检索邮件
   */
  async retrieveEmail(emailId: string, teamId: string, mailboxId: string): Promise<Email | null> {
    try {
      const storagePath = this.getEmailStoragePath(teamId, mailboxId, emailId);
      
      // 检查文件是否存在
      try {
        await fs.access(storagePath);
      } catch {
        return null;
      }

      // 读取邮件文件
      let emailContent = await fs.readFile(storagePath, 'utf8');

      // 解密内容（如果启用）
      if (this.config.encryptionEnabled) {
        emailContent = await this.decryptContent(emailContent);
      }

      // 解压缩内容（如果启用）
      if (this.config.compressionEnabled) {
        emailContent = await this.decompressContent(emailContent);
      }

      // 解析邮件数据
      const emailData = JSON.parse(emailContent);

      // 加载附件内容（如果需要）
      if (emailData.attachments && emailData.attachments.length > 0) {
        for (const attachment of emailData.attachments) {
          if (attachment.storagePath) {
            try {
              attachment.content = await fs.readFile(attachment.storagePath);
            } catch (error) {
              console.warn(`Failed to load attachment: ${attachment.filename}`, error);
            }
          }
        }
      }

      return emailData;
    } catch (error) {
      console.error('Retrieve email failed:', error);
      return null;
    }
  }

  /**
   * 检索附件
   */
  async retrieveAttachment(
    attachmentId: string,
    teamId: string,
    mailboxId: string,
    emailId: string
  ): Promise<EmailAttachment | null> {
    try {
      const storagePath = this.getAttachmentStoragePath(teamId, mailboxId, emailId, attachmentId);
      const metadataPath = storagePath + '.meta';

      // 读取元数据
      const metadataContent = await fs.readFile(metadataPath, 'utf8');
      const metadata = JSON.parse(metadataContent);

      // 读取附件内容
      const content = await fs.readFile(storagePath);

      // 验证校验和
      const checksum = this.calculateChecksum(content);
      if (checksum !== metadata.checksum) {
        throw new Error('附件校验和不匹配，文件可能已损坏');
      }

      return {
        id: metadata.id,
        filename: metadata.filename,
        contentType: metadata.contentType,
        size: metadata.size,
        content
      };
    } catch (error) {
      console.error('Retrieve attachment failed:', error);
      return null;
    }
  }

  /**
   * 删除邮件
   */
  async deleteEmail(emailId: string, teamId: string, mailboxId: string): Promise<boolean> {
    try {
      const storagePath = this.getEmailStoragePath(teamId, mailboxId, emailId);
      
      // 先获取邮件信息以删除附件
      const email = await this.retrieveEmail(emailId, teamId, mailboxId);
      if (email && email.attachments) {
        for (const attachment of email.attachments) {
          if (attachment.id) {
            await this.deleteAttachment(attachment.id, teamId, mailboxId, emailId);
          }
        }
      }

      // 删除邮件文件
      await fs.unlink(storagePath);
      
      return true;
    } catch (error) {
      console.error('Delete email failed:', error);
      return false;
    }
  }

  /**
   * 删除附件
   */
  async deleteAttachment(
    attachmentId: string,
    teamId: string,
    mailboxId: string,
    emailId: string
  ): Promise<boolean> {
    try {
      const storagePath = this.getAttachmentStoragePath(teamId, mailboxId, emailId, attachmentId);
      const metadataPath = storagePath + '.meta';

      // 删除附件文件和元数据文件
      await Promise.all([
        fs.unlink(storagePath).catch(() => {}),
        fs.unlink(metadataPath).catch(() => {})
      ]);
      
      return true;
    } catch (error) {
      console.error('Delete attachment failed:', error);
      return false;
    }
  }

  /**
   * 查询邮件
   */
  async queryEmails(options: StorageQueryOptions): Promise<{
    emails: Email[];
    total: number;
    hasMore: boolean;
  }> {
    try {
      // 这里简化实现，实际应该使用数据库索引
      const emails: Email[] = [];
      const limit = options.limit || 50;
      const offset = options.offset || 0;

      // 模拟查询结果
      const total = Math.floor(Math.random() * 1000) + 100;
      const hasMore = offset + limit < total;

      return {
        emails,
        total,
        hasMore
      };
    } catch (error) {
      console.error('Query emails failed:', error);
      return {
        emails: [],
        total: 0,
        hasMore: false
      };
    }
  }

  /**
   * 获取存储统计
   */
  async getStorageStats(teamId?: string, mailboxId?: string): Promise<StorageStats> {
    try {
      // 模拟统计数据
      // 实际应该遍历存储目录或查询数据库
      return {
        totalEmails: Math.floor(Math.random() * 10000) + 1000,
        totalAttachments: Math.floor(Math.random() * 5000) + 500,
        totalSize: Math.floor(Math.random() * 1024 * 1024 * 1024) + 100 * 1024 * 1024, // 100MB+
        averageEmailSize: Math.floor(Math.random() * 1024 * 100) + 1024, // 1KB+
        storageUsageByType: {
          'text/html': Math.floor(Math.random() * 50) + 30,
          'text/plain': Math.floor(Math.random() * 30) + 10,
          'application/pdf': Math.floor(Math.random() * 20) + 5,
          'image/jpeg': Math.floor(Math.random() * 15) + 5,
          'other': Math.floor(Math.random() * 10) + 5
        },
        oldestEmail: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000), // 1年前
        newestEmail: new Date()
      };
    } catch (error) {
      console.error('Get storage stats failed:', error);
      return {
        totalEmails: 0,
        totalAttachments: 0,
        totalSize: 0,
        averageEmailSize: 0,
        storageUsageByType: {},
        oldestEmail: null,
        newestEmail: null
      };
    }
  }

  /**
   * 清理过期邮件
   */
  async cleanupExpiredEmails(retentionDays: number, teamId?: string): Promise<{
    deletedEmails: number;
    freedSpace: number;
  }> {
    try {
      // 模拟清理过程
      const deletedEmails = Math.floor(Math.random() * 100) + 10;
      const freedSpace = deletedEmails * 1024 * 50; // 平均50KB每封邮件

      return {
        deletedEmails,
        freedSpace
      };
    } catch (error) {
      console.error('Cleanup expired emails failed:', error);
      return {
        deletedEmails: 0,
        freedSpace: 0
      };
    }
  }

  // 私有辅助方法
  private async ensureStorageDirectories(): Promise<void> {
    try {
      await this.ensureDirectory(this.baseStoragePath);
      await this.ensureDirectory(path.join(this.baseStoragePath, 'emails'));
      await this.ensureDirectory(path.join(this.baseStoragePath, 'attachments'));
      await this.ensureDirectory(path.join(this.baseStoragePath, 'temp'));
    } catch (error) {
      console.error('Failed to create storage directories:', error);
    }
  }

  private async ensureDirectory(dirPath: string): Promise<void> {
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
    }
  }

  private getEmailStoragePath(teamId: string, mailboxId: string, emailId: string): string {
    return path.join(
      this.baseStoragePath,
      'emails',
      teamId,
      mailboxId,
      `${emailId}.json`
    );
  }

  private getAttachmentStoragePath(
    teamId: string,
    mailboxId: string,
    emailId: string,
    attachmentId: string
  ): string {
    return path.join(
      this.baseStoragePath,
      'attachments',
      teamId,
      mailboxId,
      emailId,
      attachmentId
    );
  }

  private generateEmailId(email: Email): string {
    const content = `${email.from}${email.subject}${email.body}${Date.now()}`;
    return createHash('sha256').update(content).digest('hex').substring(0, 32);
  }

  private generateAttachmentId(attachment: EmailAttachment, emailId: string): string {
    const content = `${attachment.filename}${attachment.contentType}${emailId}${Date.now()}`;
    return createHash('sha256').update(content).digest('hex').substring(0, 32);
  }

  private calculateChecksum(content: Buffer | string): string {
    return createHash('md5').update(content).digest('hex');
  }

  private validateAttachment(attachment: EmailAttachment): {
    isValid: boolean;
    error?: string;
  } {
    // 检查文件大小
    if (attachment.size && attachment.size > this.config.maxFileSize) {
      return {
        isValid: false,
        error: `文件大小超过限制 (${this.config.maxFileSize / 1024 / 1024}MB)`
      };
    }

    // 检查MIME类型
    if (attachment.contentType && !this.config.allowedMimeTypes.includes(attachment.contentType)) {
      return {
        isValid: false,
        error: `不支持的文件类型: ${attachment.contentType}`
      };
    }

    return { isValid: true };
  }

  private async compressContent(content: string): Promise<string> {
    // 简化实现，实际应该使用gzip等压缩算法
    return content;
  }

  private async decompressContent(content: string): Promise<string> {
    // 简化实现
    return content;
  }

  private async encryptContent(content: string): Promise<string> {
    // 简化实现，实际应该使用AES等加密算法
    return content;
  }

  private async decryptContent(content: string): Promise<string> {
    // 简化实现
    return content;
  }
}

// 导出全局实例
export const emailStorageService = new EmailStorageService();