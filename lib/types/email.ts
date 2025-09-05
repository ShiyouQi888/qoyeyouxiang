// 企业域名邮箱系统类型定义

export interface Domain {
  id: string;
  teamId: string;
  domainName: string;
  isVerified: boolean;
  verificationToken?: string;
  mxRecordConfigured: boolean;
  spfRecordConfigured: boolean;
  dkimRecordConfigured: boolean;
  dmarcRecordConfigured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Mailbox {
  id: string;
  teamId: string;
  domainId: string;
  userId?: string;
  emailAddress: string;
  displayName?: string;
  passwordHash: string;
  storageQuotaMb: number;
  storageUsedMb: number;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailAddress {
  email: string;
  name?: string;
}

export interface Email {
  id: string;
  mailboxId: string;
  messageId: string;
  threadId?: string;
  fromAddress: string;
  fromName?: string;
  toAddresses: EmailAddress[];
  ccAddresses?: EmailAddress[];
  bccAddresses?: EmailAddress[];
  replyTo?: string;
  subject?: string;
  bodyText?: string;
  bodyHtml?: string;
  isRead: boolean;
  isStarred: boolean;
  isDeleted: boolean;
  isSpam: boolean;
  folder: EmailFolder;
  labels?: string[];
  sizeBytes?: number;
  hasAttachments: boolean;
  receivedAt?: Date;
  sentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type EmailFolder = 'INBOX' | 'SENT' | 'DRAFTS' | 'TRASH' | 'SPAM' | 'ARCHIVE';

export interface EmailAttachment {
  id: string;
  emailId: string;
  filename: string;
  contentType?: string;
  sizeBytes?: number;
  filePath: string;
  contentId?: string;
  isInline: boolean;
  createdAt: Date;
}

export interface Contact {
  id: string;
  mailboxId: string;
  emailAddress: string;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  phone?: string;
  notes?: string;
  isFavorite: boolean;
  lastContactedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailFilter {
  id: string;
  mailboxId: string;
  name: string;
  conditions: FilterCondition[];
  actions: FilterAction[];
  isActive: boolean;
  priority: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface FilterCondition {
  field: 'from' | 'to' | 'subject' | 'body' | 'attachment';
  operator: 'contains' | 'equals' | 'startsWith' | 'endsWith' | 'regex';
  value: string;
}

export interface FilterAction {
  type: 'move' | 'label' | 'star' | 'delete' | 'forward' | 'reply';
  value?: string;
}

export interface MailboxSettings {
  id: string;
  mailboxId: string;
  signatureHtml?: string;
  signatureText?: string;
  autoReplyEnabled: boolean;
  autoReplySubject?: string;
  autoReplyMessage?: string;
  autoReplyStartDate?: Date;
  autoReplyEndDate?: Date;
  forwardEnabled: boolean;
  forwardAddress?: string;
  keepCopy: boolean;
  language: string;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailQueue {
  id: string;
  mailboxId: string;
  fromAddress: string;
  toAddresses: EmailAddress[];
  ccAddresses?: EmailAddress[];
  bccAddresses?: EmailAddress[];
  subject?: string;
  bodyHtml?: string;
  bodyText?: string;
  attachments?: QueueAttachment[];
  priority: number;
  status: QueueStatus;
  attempts: number;
  maxAttempts: number;
  errorMessage?: string;
  scheduledAt: Date;
  sentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type QueueStatus = 'pending' | 'sending' | 'sent' | 'failed';

export interface QueueAttachment {
  filename: string;
  contentType: string;
  content: Buffer | string;
  encoding?: string;
  cid?: string;
}

export interface EmailStats {
  id: string;
  mailboxId: string;
  date: Date;
  emailsReceived: number;
  emailsSent: number;
  spamBlocked: number;
  storageUsedMb: number;
  createdAt: Date;
  updatedAt: Date;
}

// API 请求/响应类型
export interface CreateDomainRequest {
  domainName: string;
  teamId: string;
}

export interface CreateMailboxRequest {
  emailAddress: string;
  displayName?: string;
  password: string;
  domainId: string;
  storageQuotaMb?: number;
}

export interface UpdateMailboxRequest {
  displayName?: string;
  password?: string;
  storageQuotaMb?: number;
  isActive?: boolean;
}

export interface SendEmailRequest {
  to: EmailAddress[];
  cc?: EmailAddress[];
  bcc?: EmailAddress[];
  subject: string;
  bodyHtml?: string;
  bodyText?: string;
  attachments?: QueueAttachment[];
  priority?: number;
  scheduledAt?: Date;
}

export interface EmailListRequest {
  folder?: EmailFolder;
  page?: number;
  limit?: number;
  search?: string;
  unreadOnly?: boolean;
  starredOnly?: boolean;
}

export interface EmailListResponse {
  emails: Email[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface DomainVerificationResponse {
  domain: Domain;
  dnsRecords: {
    mx: { name: string; value: string; priority: number }[];
    spf: { name: string; value: string };
    dkim: { name: string; value: string };
    dmarc: { name: string; value: string };
  };
}

// 邮件服务配置
export interface SMTPConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

export interface IMAPConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

// 错误类型
export class EmailError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'EmailError';
  }
}

export class DomainVerificationError extends EmailError {
  constructor(message: string) {
    super(message, 'DOMAIN_VERIFICATION_FAILED', 400);
  }
}

export class MailboxQuotaError extends EmailError {
  constructor(message: string) {
    super(message, 'MAILBOX_QUOTA_EXCEEDED', 413);
  }
}

export class EmailDeliveryError extends EmailError {
  constructor(message: string) {
    super(message, 'EMAIL_DELIVERY_FAILED', 502);
  }
}