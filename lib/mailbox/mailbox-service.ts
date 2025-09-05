// 邮箱用户管理服务
import { db } from '@/lib/db';
import { Mailbox, MailboxSettings, CreateMailboxRequest, UpdateMailboxRequest } from '@/lib/types/email';
import { generateRandomPassword, hashPassword } from '@/lib/utils/password';
import { validateEmail } from '@/lib/utils/validation';
import { EmailService } from '@/lib/email';

export class MailboxService {
  private emailService: EmailService;

  constructor() {
    this.emailService = new EmailService();
  }

  /**
   * 创建新邮箱
   */
  async createMailbox(teamId: string, data: CreateMailboxRequest): Promise<Mailbox> {
    try {
      // 验证邮箱地址格式
      if (!validateEmail(data.email)) {
        throw new Error('邮箱地址格式无效');
      }

      // 检查邮箱是否已存在
      const existingMailbox = await this.getMailboxByEmail(data.email);
      if (existingMailbox) {
        throw new Error('邮箱地址已存在');
      }

      // 验证域名是否属于该团队
      const domain = data.email.split('@')[1];
      const teamDomain = await db.query(
        'SELECT * FROM domains WHERE domain = ? AND team_id = ? AND is_verified = true',
        [domain, teamId]
      );

      if (!teamDomain || teamDomain.length === 0) {
        throw new Error('域名未验证或不属于该团队');
      }

      // 生成密码（如果未提供）
      const password = data.password || generateRandomPassword(12);
      const hashedPassword = await hashPassword(password);

      // 创建邮箱记录
      const mailboxId = await db.query(
        `INSERT INTO mailboxes (
          team_id, domain_id, email, display_name, password_hash, 
          quota_mb, is_active, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          teamId,
          teamDomain[0].id,
          data.email,
          data.displayName,
          hashedPassword,
          data.quotaMb || 1024, // 默认1GB
          data.isActive !== false, // 默认激活
          data.createdBy
        ]
      );

      // 创建默认邮箱设置
      await this.createDefaultSettings(mailboxId.insertId);

      // 在邮件服务器上创建邮箱账户
      await this.createMailServerAccount(data.email, password, teamDomain[0]);

      // 返回创建的邮箱信息
      const mailbox = await this.getMailboxById(mailboxId.insertId);
      if (!mailbox) {
        throw new Error('创建邮箱失败');
      }

      return {
        ...mailbox,
        // 不返回密码哈希
        passwordHash: undefined,
        // 返回明文密码（仅在创建时）
        tempPassword: data.password ? undefined : password
      };
    } catch (error) {
      console.error('Create mailbox failed:', error);
      throw error;
    }
  }

  /**
   * 获取团队的所有邮箱
   */
  async getTeamMailboxes(teamId: string, options?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  }): Promise<{
    mailboxes: Mailbox[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const { page = 1, limit = 20, search, isActive } = options || {};
      const offset = (page - 1) * limit;

      let whereClause = 'WHERE m.team_id = ?';
      const params: any[] = [teamId];

      if (search) {
        whereClause += ' AND (m.email LIKE ? OR m.display_name LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
      }

      if (isActive !== undefined) {
        whereClause += ' AND m.is_active = ?';
        params.push(isActive);
      }

      // 获取总数
      const countResult = await db.query(
        `SELECT COUNT(*) as total FROM mailboxes m ${whereClause}`,
        params
      );
      const total = countResult[0].total;

      // 获取邮箱列表
      const mailboxes = await db.query(
        `SELECT 
          m.*,
          d.domain,
          d.display_name as domain_display_name,
          u.name as created_by_name
        FROM mailboxes m
        LEFT JOIN domains d ON m.domain_id = d.id
        LEFT JOIN users u ON m.created_by = u.id
        ${whereClause}
        ORDER BY m.created_at DESC
        LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      return {
        mailboxes: mailboxes.map(this.formatMailbox),
        total,
        page,
        limit
      };
    } catch (error) {
      console.error('Get team mailboxes failed:', error);
      throw error;
    }
  }

  /**
   * 根据ID获取邮箱
   */
  async getMailboxById(mailboxId: string): Promise<Mailbox | null> {
    try {
      const result = await db.query(
        `SELECT 
          m.*,
          d.domain,
          d.display_name as domain_display_name,
          u.name as created_by_name
        FROM mailboxes m
        LEFT JOIN domains d ON m.domain_id = d.id
        LEFT JOIN users u ON m.created_by = u.id
        WHERE m.id = ?`,
        [mailboxId]
      );

      if (result.length === 0) {
        return null;
      }

      return this.formatMailbox(result[0]);
    } catch (error) {
      console.error('Get mailbox by ID failed:', error);
      throw error;
    }
  }

  /**
   * 根据邮箱地址获取邮箱
   */
  async getMailboxByEmail(email: string): Promise<Mailbox | null> {
    try {
      const result = await db.query(
        `SELECT 
          m.*,
          d.domain,
          d.display_name as domain_display_name,
          u.name as created_by_name
        FROM mailboxes m
        LEFT JOIN domains d ON m.domain_id = d.id
        LEFT JOIN users u ON m.created_by = u.id
        WHERE m.email = ?`,
        [email]
      );

      if (result.length === 0) {
        return null;
      }

      return this.formatMailbox(result[0]);
    } catch (error) {
      console.error('Get mailbox by email failed:', error);
      throw error;
    }
  }

  /**
   * 更新邮箱信息
   */
  async updateMailbox(mailboxId: string, data: UpdateMailboxRequest): Promise<Mailbox> {
    try {
      const updateFields: string[] = [];
      const params: any[] = [];

      if (data.displayName !== undefined) {
        updateFields.push('display_name = ?');
        params.push(data.displayName);
      }

      if (data.quotaMb !== undefined) {
        updateFields.push('quota_mb = ?');
        params.push(data.quotaMb);
      }

      if (data.isActive !== undefined) {
        updateFields.push('is_active = ?');
        params.push(data.isActive);
      }

      if (data.password) {
        const hashedPassword = await hashPassword(data.password);
        updateFields.push('password_hash = ?');
        params.push(hashedPassword);
      }

      if (updateFields.length === 0) {
        throw new Error('没有要更新的字段');
      }

      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      params.push(mailboxId);

      await db.query(
        `UPDATE mailboxes SET ${updateFields.join(', ')} WHERE id = ?`,
        params
      );

      // 如果更新了密码，同步到邮件服务器
      if (data.password) {
        const mailbox = await this.getMailboxById(mailboxId);
        if (mailbox) {
          await this.updateMailServerPassword(mailbox.email, data.password);
        }
      }

      const updatedMailbox = await this.getMailboxById(mailboxId);
      if (!updatedMailbox) {
        throw new Error('更新邮箱失败');
      }

      return updatedMailbox;
    } catch (error) {
      console.error('Update mailbox failed:', error);
      throw error;
    }
  }

  /**
   * 删除邮箱
   */
  async deleteMailbox(mailboxId: string): Promise<void> {
    try {
      const mailbox = await this.getMailboxById(mailboxId);
      if (!mailbox) {
        throw new Error('邮箱不存在');
      }

      // 删除邮件服务器账户
      await this.deleteMailServerAccount(mailbox.email);

      // 删除相关数据
      await db.query('DELETE FROM mailbox_settings WHERE mailbox_id = ?', [mailboxId]);
      await db.query('DELETE FROM emails WHERE mailbox_id = ?', [mailboxId]);
      await db.query('DELETE FROM mailboxes WHERE id = ?', [mailboxId]);
    } catch (error) {
      console.error('Delete mailbox failed:', error);
      throw error;
    }
  }

  /**
   * 获取邮箱设置
   */
  async getMailboxSettings(mailboxId: string): Promise<MailboxSettings | null> {
    try {
      const result = await db.query(
        'SELECT * FROM mailbox_settings WHERE mailbox_id = ?',
        [mailboxId]
      );

      if (result.length === 0) {
        return null;
      }

      return this.formatMailboxSettings(result[0]);
    } catch (error) {
      console.error('Get mailbox settings failed:', error);
      throw error;
    }
  }

  /**
   * 更新邮箱设置
   */
  async updateMailboxSettings(mailboxId: string, settings: Partial<MailboxSettings>): Promise<MailboxSettings> {
    try {
      const existingSettings = await this.getMailboxSettings(mailboxId);
      
      if (existingSettings) {
        // 更新现有设置
        const updateFields: string[] = [];
        const params: any[] = [];

        Object.entries(settings).forEach(([key, value]) => {
          if (value !== undefined && key !== 'id' && key !== 'mailboxId') {
            updateFields.push(`${this.camelToSnake(key)} = ?`);
            params.push(typeof value === 'object' ? JSON.stringify(value) : value);
          }
        });

        if (updateFields.length > 0) {
          updateFields.push('updated_at = CURRENT_TIMESTAMP');
          params.push(mailboxId);

          await db.query(
            `UPDATE mailbox_settings SET ${updateFields.join(', ')} WHERE mailbox_id = ?`,
            params
          );
        }
      } else {
        // 创建新设置
        await this.createDefaultSettings(mailboxId, settings);
      }

      const updatedSettings = await this.getMailboxSettings(mailboxId);
      if (!updatedSettings) {
        throw new Error('更新邮箱设置失败');
      }

      return updatedSettings;
    } catch (error) {
      console.error('Update mailbox settings failed:', error);
      throw error;
    }
  }

  /**
   * 重置邮箱密码
   */
  async resetPassword(mailboxId: string): Promise<string> {
    try {
      const newPassword = generateRandomPassword(12);
      await this.updateMailbox(mailboxId, { password: newPassword });
      return newPassword;
    } catch (error) {
      console.error('Reset password failed:', error);
      throw error;
    }
  }

  /**
   * 获取邮箱使用统计
   */
  async getMailboxStats(mailboxId: string): Promise<{
    totalEmails: number;
    unreadEmails: number;
    storageUsed: number;
    quotaUsed: number;
  }> {
    try {
      const [emailStats, storageStats] = await Promise.all([
        db.query(
          'SELECT COUNT(*) as total, SUM(CASE WHEN is_read = false THEN 1 ELSE 0 END) as unread FROM emails WHERE mailbox_id = ?',
          [mailboxId]
        ),
        db.query(
          'SELECT SUM(size) as used FROM emails WHERE mailbox_id = ?',
          [mailboxId]
        )
      ]);

      const mailbox = await this.getMailboxById(mailboxId);
      const quotaMb = mailbox?.quotaMb || 1024;
      const storageUsed = storageStats[0].used || 0;

      return {
        totalEmails: emailStats[0].total || 0,
        unreadEmails: emailStats[0].unread || 0,
        storageUsed,
        quotaUsed: (storageUsed / (quotaMb * 1024 * 1024)) * 100
      };
    } catch (error) {
      console.error('Get mailbox stats failed:', error);
      throw error;
    }
  }

  /**
   * 创建默认邮箱设置
   */
  private async createDefaultSettings(mailboxId: string, customSettings?: Partial<MailboxSettings>): Promise<void> {
    const defaultSettings = {
      signature: '',
      autoReply: false,
      autoReplyMessage: '',
      forwardingEnabled: false,
      forwardingAddress: '',
      spamFilterEnabled: true,
      spamFilterLevel: 'medium',
      ...customSettings
    };

    await db.query(
      `INSERT INTO mailbox_settings (
        mailbox_id, signature, auto_reply, auto_reply_message,
        forwarding_enabled, forwarding_address, spam_filter_enabled, spam_filter_level
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        mailboxId,
        defaultSettings.signature,
        defaultSettings.autoReply,
        defaultSettings.autoReplyMessage,
        defaultSettings.forwardingEnabled,
        defaultSettings.forwardingAddress,
        defaultSettings.spamFilterEnabled,
        defaultSettings.spamFilterLevel
      ]
    );
  }

  /**
   * 在邮件服务器上创建账户
   */
  private async createMailServerAccount(email: string, password: string, domain: any): Promise<void> {
    try {
      // 这里应该调用实际的邮件服务器API
      // 例如：Postfix/Dovecot、Exchange、或其他邮件服务器
      console.log(`Creating mail server account for ${email}`);
      
      // 模拟创建过程
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error('Create mail server account failed:', error);
      throw new Error('创建邮件服务器账户失败');
    }
  }

  /**
   * 更新邮件服务器密码
   */
  private async updateMailServerPassword(email: string, password: string): Promise<void> {
    try {
      // 这里应该调用实际的邮件服务器API
      console.log(`Updating mail server password for ${email}`);
      
      // 模拟更新过程
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.error('Update mail server password failed:', error);
      throw new Error('更新邮件服务器密码失败');
    }
  }

  /**
   * 删除邮件服务器账户
   */
  private async deleteMailServerAccount(email: string): Promise<void> {
    try {
      // 这里应该调用实际的邮件服务器API
      console.log(`Deleting mail server account for ${email}`);
      
      // 模拟删除过程
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.error('Delete mail server account failed:', error);
      // 不抛出错误，因为数据库记录已经删除
      console.warn('邮件服务器账户删除失败，但数据库记录已删除');
    }
  }

  /**
   * 格式化邮箱数据
   */
  private formatMailbox(row: any): Mailbox {
    return {
      id: row.id,
      teamId: row.team_id,
      domainId: row.domain_id,
      email: row.email,
      displayName: row.display_name,
      passwordHash: row.password_hash,
      quotaMb: row.quota_mb,
      isActive: Boolean(row.is_active),
      createdBy: row.created_by,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      domain: row.domain,
      domainDisplayName: row.domain_display_name,
      createdByName: row.created_by_name
    };
  }

  /**
   * 格式化邮箱设置数据
   */
  private formatMailboxSettings(row: any): MailboxSettings {
    return {
      id: row.id,
      mailboxId: row.mailbox_id,
      signature: row.signature,
      autoReply: Boolean(row.auto_reply),
      autoReplyMessage: row.auto_reply_message,
      forwardingEnabled: Boolean(row.forwarding_enabled),
      forwardingAddress: row.forwarding_address,
      spamFilterEnabled: Boolean(row.spam_filter_enabled),
      spamFilterLevel: row.spam_filter_level,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }

  /**
   * 驼峰命名转下划线命名
   */
  private camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }
}

// 导出单例实例
export const mailboxService = new MailboxService();