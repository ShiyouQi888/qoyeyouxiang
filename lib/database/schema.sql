-- 企业域名邮箱系统数据库模型
-- 基于现有多租户架构扩展

-- 企业域名表
CREATE TABLE domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id VARCHAR(255) NOT NULL, -- 关联到现有的team系统
  domain_name VARCHAR(255) NOT NULL UNIQUE,
  is_verified BOOLEAN DEFAULT FALSE,
  verification_token VARCHAR(255),
  mx_record_configured BOOLEAN DEFAULT FALSE,
  spf_record_configured BOOLEAN DEFAULT FALSE,
  dkim_record_configured BOOLEAN DEFAULT FALSE,
  dmarc_record_configured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_team_id (team_id),
  INDEX idx_domain_name (domain_name)
);

-- 邮箱用户表
CREATE TABLE mailboxes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id VARCHAR(255) NOT NULL,
  domain_id UUID NOT NULL,
  user_id VARCHAR(255), -- 关联到Stack Auth用户系统
  email_address VARCHAR(255) NOT NULL UNIQUE,
  display_name VARCHAR(255),
  password_hash VARCHAR(255), -- 邮箱专用密码
  storage_quota_mb INTEGER DEFAULT 5120, -- 5GB默认配额
  storage_used_mb INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  last_login_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE,
  INDEX idx_team_id (team_id),
  INDEX idx_domain_id (domain_id),
  INDEX idx_user_id (user_id),
  INDEX idx_email_address (email_address)
);

-- 邮件表
CREATE TABLE emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mailbox_id UUID NOT NULL,
  message_id VARCHAR(255) NOT NULL, -- RFC 2822 Message-ID
  thread_id VARCHAR(255), -- 用于邮件线程
  from_address VARCHAR(255) NOT NULL,
  from_name VARCHAR(255),
  to_addresses JSON NOT NULL, -- 存储多个收件人
  cc_addresses JSON,
  bcc_addresses JSON,
  reply_to VARCHAR(255),
  subject VARCHAR(500),
  body_text TEXT,
  body_html TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  is_starred BOOLEAN DEFAULT FALSE,
  is_deleted BOOLEAN DEFAULT FALSE,
  is_spam BOOLEAN DEFAULT FALSE,
  folder VARCHAR(100) DEFAULT 'INBOX', -- INBOX, SENT, DRAFTS, TRASH, SPAM
  labels JSON, -- 自定义标签
  size_bytes INTEGER,
  has_attachments BOOLEAN DEFAULT FALSE,
  received_at TIMESTAMP,
  sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (mailbox_id) REFERENCES mailboxes(id) ON DELETE CASCADE,
  INDEX idx_mailbox_id (mailbox_id),
  INDEX idx_message_id (message_id),
  INDEX idx_thread_id (thread_id),
  INDEX idx_folder (folder),
  INDEX idx_received_at (received_at),
  INDEX idx_is_read (is_read),
  INDEX idx_is_deleted (is_deleted)
);

-- 邮件附件表
CREATE TABLE email_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id UUID NOT NULL,
  filename VARCHAR(255) NOT NULL,
  content_type VARCHAR(100),
  size_bytes INTEGER,
  file_path VARCHAR(500), -- 文件存储路径
  content_id VARCHAR(255), -- 用于内联图片
  is_inline BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (email_id) REFERENCES emails(id) ON DELETE CASCADE,
  INDEX idx_email_id (email_id)
);

-- 联系人表
CREATE TABLE contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mailbox_id UUID NOT NULL,
  email_address VARCHAR(255) NOT NULL,
  display_name VARCHAR(255),
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  company VARCHAR(255),
  phone VARCHAR(50),
  notes TEXT,
  is_favorite BOOLEAN DEFAULT FALSE,
  last_contacted_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (mailbox_id) REFERENCES mailboxes(id) ON DELETE CASCADE,
  UNIQUE KEY unique_mailbox_email (mailbox_id, email_address),
  INDEX idx_mailbox_id (mailbox_id),
  INDEX idx_email_address (email_address)
);

-- 邮件过滤规则表
CREATE TABLE email_filters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mailbox_id UUID NOT NULL,
  name VARCHAR(255) NOT NULL,
  conditions JSON NOT NULL, -- 过滤条件
  actions JSON NOT NULL, -- 执行动作
  is_active BOOLEAN DEFAULT TRUE,
  priority INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (mailbox_id) REFERENCES mailboxes(id) ON DELETE CASCADE,
  INDEX idx_mailbox_id (mailbox_id)
);

-- 邮箱设置表
CREATE TABLE mailbox_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mailbox_id UUID NOT NULL,
  signature_html TEXT,
  signature_text TEXT,
  auto_reply_enabled BOOLEAN DEFAULT FALSE,
  auto_reply_subject VARCHAR(255),
  auto_reply_message TEXT,
  auto_reply_start_date DATE,
  auto_reply_end_date DATE,
  forward_enabled BOOLEAN DEFAULT FALSE,
  forward_address VARCHAR(255),
  keep_copy BOOLEAN DEFAULT TRUE,
  language VARCHAR(10) DEFAULT 'zh-CN',
  timezone VARCHAR(50) DEFAULT 'Asia/Shanghai',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (mailbox_id) REFERENCES mailboxes(id) ON DELETE CASCADE,
  UNIQUE KEY unique_mailbox_settings (mailbox_id)
);

-- 邮件发送队列表
CREATE TABLE email_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mailbox_id UUID NOT NULL,
  from_address VARCHAR(255) NOT NULL,
  to_addresses JSON NOT NULL,
  cc_addresses JSON,
  bcc_addresses JSON,
  subject VARCHAR(500),
  body_html TEXT,
  body_text TEXT,
  attachments JSON, -- 附件信息
  priority INTEGER DEFAULT 5, -- 1-10, 1最高优先级
  status VARCHAR(20) DEFAULT 'pending', -- pending, sending, sent, failed
  attempts INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 3,
  error_message TEXT,
  scheduled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (mailbox_id) REFERENCES mailboxes(id) ON DELETE CASCADE,
  INDEX idx_mailbox_id (mailbox_id),
  INDEX idx_status (status),
  INDEX idx_scheduled_at (scheduled_at)
);

-- 邮件统计表
CREATE TABLE email_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mailbox_id UUID NOT NULL,
  date DATE NOT NULL,
  emails_received INTEGER DEFAULT 0,
  emails_sent INTEGER DEFAULT 0,
  spam_blocked INTEGER DEFAULT 0,
  storage_used_mb INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (mailbox_id) REFERENCES mailboxes(id) ON DELETE CASCADE,
  UNIQUE KEY unique_mailbox_date (mailbox_id, date),
  INDEX idx_mailbox_id (mailbox_id),
  INDEX idx_date (date)
);

-- 创建触发器用于更新updated_at字段
CREATE TRIGGER update_domains_updated_at
  BEFORE UPDATE ON domains
  FOR EACH ROW
  SET NEW.updated_at = CURRENT_TIMESTAMP;

CREATE TRIGGER update_mailboxes_updated_at
  BEFORE UPDATE ON mailboxes
  FOR EACH ROW
  SET NEW.updated_at = CURRENT_TIMESTAMP;

CREATE TRIGGER update_emails_updated_at
  BEFORE UPDATE ON emails
  FOR EACH ROW
  SET NEW.updated_at = CURRENT_TIMESTAMP;

CREATE TRIGGER update_contacts_updated_at
  BEFORE UPDATE ON contacts
  FOR EACH ROW
  SET NEW.updated_at = CURRENT_TIMESTAMP;

CREATE TRIGGER update_email_filters_updated_at
  BEFORE UPDATE ON email_filters
  FOR EACH ROW
  SET NEW.updated_at = CURRENT_TIMESTAMP;

CREATE TRIGGER update_mailbox_settings_updated_at
  BEFORE UPDATE ON mailbox_settings
  FOR EACH ROW
  SET NEW.updated_at = CURRENT_TIMESTAMP;

CREATE TRIGGER update_email_queue_updated_at
  BEFORE UPDATE ON email_queue
  FOR EACH ROW
  SET NEW.updated_at = CURRENT_TIMESTAMP;

CREATE TRIGGER update_email_stats_updated_at
  BEFORE UPDATE ON email_stats
  FOR EACH ROW
  SET NEW.updated_at = CURRENT_TIMESTAMP;