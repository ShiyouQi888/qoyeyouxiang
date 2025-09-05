// 邮件服务配置
import { SMTPConfig, IMAPConfig } from '../types/email';

// SMTP 配置 - 用于发送邮件
export const getSmtpConfig = (domain: string): SMTPConfig => {
  // 根据域名返回对应的SMTP配置
  // 这里可以根据不同的邮件服务提供商配置不同的SMTP服务器
  
  // 默认使用通用SMTP配置
  return {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  };
};

// IMAP 配置 - 用于接收邮件
export const getImapConfig = (domain: string): IMAPConfig => {
  // 根据域名返回对应的IMAP配置
  
  // 默认使用通用IMAP配置
  return {
    host: process.env.IMAP_HOST || 'imap.gmail.com',
    port: parseInt(process.env.IMAP_PORT || '993'),
    secure: process.env.IMAP_SECURE !== 'false', // true for 993, false for 143
    auth: {
      user: process.env.IMAP_USER || '',
      pass: process.env.IMAP_PASS || '',
    },
  };
};

// 邮件服务提供商配置映射
export const EMAIL_PROVIDERS = {
  gmail: {
    smtp: {
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
    },
    imap: {
      host: 'imap.gmail.com',
      port: 993,
      secure: true,
    },
  },
  outlook: {
    smtp: {
      host: 'smtp-mail.outlook.com',
      port: 587,
      secure: false,
    },
    imap: {
      host: 'outlook.office365.com',
      port: 993,
      secure: true,
    },
  },
  yahoo: {
    smtp: {
      host: 'smtp.mail.yahoo.com',
      port: 587,
      secure: false,
    },
    imap: {
      host: 'imap.mail.yahoo.com',
      port: 993,
      secure: true,
    },
  },
  // 自定义邮件服务器配置
  custom: {
    smtp: {
      host: process.env.CUSTOM_SMTP_HOST || '',
      port: parseInt(process.env.CUSTOM_SMTP_PORT || '587'),
      secure: process.env.CUSTOM_SMTP_SECURE === 'true',
    },
    imap: {
      host: process.env.CUSTOM_IMAP_HOST || '',
      port: parseInt(process.env.CUSTOM_IMAP_PORT || '993'),
      secure: process.env.CUSTOM_IMAP_SECURE !== 'false',
    },
  },
};

// 根据域名获取邮件服务提供商
export const getEmailProvider = (domain: string): keyof typeof EMAIL_PROVIDERS => {
  if (domain.includes('gmail.com')) return 'gmail';
  if (domain.includes('outlook.com') || domain.includes('hotmail.com')) return 'outlook';
  if (domain.includes('yahoo.com')) return 'yahoo';
  return 'custom';
};

// 邮件配置验证
export const validateEmailConfig = (config: SMTPConfig | IMAPConfig): boolean => {
  return !!(config.host && config.port && config.auth.user && config.auth.pass);
};

// 默认邮件设置
export const DEFAULT_EMAIL_SETTINGS = {
  maxAttachmentSize: 25 * 1024 * 1024, // 25MB
  maxEmailSize: 50 * 1024 * 1024, // 50MB
  defaultStorageQuota: 1024, // 1GB in MB
  maxRecipientsPerEmail: 100,
  emailRetentionDays: 365,
  spamThreshold: 5.0,
  autoReplyMaxLength: 1000,
  signatureMaxLength: 500,
};

// 邮件文件夹配置
export const EMAIL_FOLDERS = {
  INBOX: 'INBOX',
  SENT: 'SENT',
  DRAFTS: 'DRAFTS',
  TRASH: 'TRASH',
  SPAM: 'SPAM',
  ARCHIVE: 'ARCHIVE',
} as const;

// 邮件优先级
export const EMAIL_PRIORITY = {
  LOW: 1,
  NORMAL: 3,
  HIGH: 5,
} as const;

// 邮件状态
export const EMAIL_STATUS = {
  PENDING: 'pending',
  SENDING: 'sending',
  SENT: 'sent',
  FAILED: 'failed',
} as const;