// 邮箱组件导出
export { MailboxManagement } from './mailbox-management';
export { MailboxSettings } from './mailbox-settings';

// 类型导出
export type {
  Mailbox,
  MailboxUser,
  MailboxStats,
  MailboxFormData,
  MailboxFilters
} from './mailbox-management';

export type {
  MailboxSettingsData,
  AutoReplySettings,
  ForwardingSettings,
  FilterRule,
  NotificationSettings,
  SecuritySettings,
  InterfaceSettings
} from './mailbox-settings';