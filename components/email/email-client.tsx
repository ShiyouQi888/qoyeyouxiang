'use client';

// 邮件客户端主界面组件
import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { EmailSidebar } from './email-sidebar';
import { EmailList } from './email-list';
import { EmailDetail } from './email-detail';
import { EmailCompose } from './email-compose';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { cn } from '@/lib/utils';
import { Email, EmailFolder, EmailAttachment } from '@/lib/types/email';

export interface EmailClientProps {
  className?: string;
  teamId?: string;
  userId?: string;
}

// 模拟邮件数据
const mockEmails: Email[] = [
  {
    id: '1',
    messageId: '<msg1@example.com>',
    fromAddress: 'john@example.com',
    fromName: 'John Doe',
    toAddresses: ['user@company.com'],
    ccAddresses: [],
    bccAddresses: [],
    subject: '项目进度更新',
    bodyText: '您好，\n\n这是本周的项目进度更新。我们已经完成了以下任务：\n\n1. 用户界面设计\n2. 数据库架构设计\n3. API 接口开发\n\n下周计划：\n- 前端开发\n- 测试用例编写\n\n如有任何问题，请随时联系我。\n\n最好的问候，\nJohn',
    bodyHtml: '<p>您好，</p><p>这是本周的项目进度更新。我们已经完成了以下任务：</p><ul><li>用户界面设计</li><li>数据库架构设计</li><li>API 接口开发</li></ul><p>下周计划：</p><ul><li>前端开发</li><li>测试用例编写</li></ul><p>如有任何问题，请随时联系我。</p><p>最好的问候，<br>John</p>',
    isRead: false,
    isStarred: true,
    isDraft: false,
    hasAttachments: true,
    attachments: [
      {
        id: 'att1',
        filename: '项目计划.pdf',
        contentType: 'application/pdf',
        size: 1024000,
        url: '/api/attachments/att1'
      }
    ],
    folder: 'INBOX',
    labels: ['工作', '重要'],
    priority: 'high',
    createdAt: new Date('2024-01-15T10:30:00'),
    receivedAt: new Date('2024-01-15T10:30:00'),
    size: 1024000
  },
  {
    id: '2',
    messageId: '<msg2@example.com>',
    fromAddress: 'marketing@company.com',
    fromName: '市场部',
    toAddresses: ['user@company.com'],
    ccAddresses: [],
    bccAddresses: [],
    subject: '新产品发布通知',
    bodyText: '亲爱的同事，\n\n我们很高兴地宣布新产品即将发布！\n\n发布时间：2024年2月1日\n产品名称：智能邮件系统\n\n请关注后续更新。',
    bodyHtml: '<p>亲爱的同事，</p><p>我们很高兴地宣布新产品即将发布！</p><p><strong>发布时间：</strong>2024年2月1日<br><strong>产品名称：</strong>智能邮件系统</p><p>请关注后续更新。</p>',
    isRead: true,
    isStarred: false,
    isDraft: false,
    hasAttachments: false,
    attachments: [],
    folder: 'INBOX',
    labels: ['公告'],
    priority: 'normal',
    createdAt: new Date('2024-01-14T14:20:00'),
    receivedAt: new Date('2024-01-14T14:20:00'),
    size: 512000
  },
  {
    id: '3',
    messageId: '<msg3@example.com>',
    fromAddress: 'user@company.com',
    fromName: '我',
    toAddresses: ['client@external.com'],
    ccAddresses: [],
    bccAddresses: [],
    subject: '会议安排确认',
    bodyText: '您好，\n\n关于明天的会议安排，请确认以下信息：\n\n时间：明天下午2点\n地点：会议室A\n议题：项目讨论\n\n请回复确认。',
    bodyHtml: '<p>您好，</p><p>关于明天的会议安排，请确认以下信息：</p><p><strong>时间：</strong>明天下午2点<br><strong>地点：</strong>会议室A<br><strong>议题：</strong>项目讨论</p><p>请回复确认。</p>',
    isRead: true,
    isStarred: false,
    isDraft: true,
    hasAttachments: false,
    attachments: [],
    folder: 'DRAFTS',
    labels: [],
    priority: 'normal',
    createdAt: new Date('2024-01-13T16:45:00'),
    size: 256000
  }
];

// 模拟文件夹计数
const mockFolderCounts = {
  INBOX: 15,
  SENT: 8,
  DRAFTS: 3,
  STARRED: 5,
  ARCHIVE: 12,
  SPAM: 2,
  TRASH: 1,
  UNREAD: 7
};

// 模拟自定义文件夹
const mockCustomFolders = [
  { id: 'projects', name: '项目相关', count: 8 },
  { id: 'clients', name: '客户沟通', count: 12 },
  { id: 'personal', name: '个人', count: 3 }
];

// 模拟标签
const mockLabels = [
  { id: 'work', name: '工作', color: '#3b82f6', count: 15 },
  { id: 'important', name: '重要', color: '#ef4444', count: 5 },
  { id: 'personal', name: '个人', color: '#10b981', count: 3 },
  { id: 'follow-up', name: '待跟进', color: '#f59e0b', count: 7 }
];

export function EmailClient({ className, teamId, userId }: EmailClientProps) {
  // 状态管理
  const [currentFolder, setCurrentFolder] = useState<EmailFolder>('INBOX');
  const [emails, setEmails] = useState<Email[]>(mockEmails);
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeMode, setComposeMode] = useState<'new' | 'reply' | 'replyAll' | 'forward'>('new');
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'list' | 'detail'>('list');

  // 过滤当前文件夹的邮件
  const filteredEmails = emails.filter(email => {
    switch (currentFolder) {
      case 'STARRED':
        return email.isStarred;
      case 'DRAFTS':
        return email.isDraft;
      default:
        return email.folder === currentFolder;
    }
  });

  // 处理文件夹切换
  const handleFolderChange = useCallback((folder: EmailFolder) => {
    setCurrentFolder(folder);
    setSelectedEmails([]);
    setSelectedEmail(null);
    setView('list');
  }, []);

  // 处理邮件选择
  const handleEmailSelect = useCallback((emailId: string) => {
    setSelectedEmails(prev => 
      prev.includes(emailId) 
        ? prev.filter(id => id !== emailId)
        : [...prev, emailId]
    );
  }, []);

  // 处理邮件点击
  const handleEmailClick = useCallback((email: Email) => {
    setSelectedEmail(email);
    setView('detail');
    
    // 标记为已读
    if (!email.isRead) {
      setEmails(prev => prev.map(e => 
        e.id === email.id ? { ...e, isRead: true } : e
      ));
    }
  }, []);

  // 处理批量操作
  const handleBulkAction = useCallback(async (action: string, emailIds: string[]) => {
    try {
      setLoading(true);
      
      switch (action) {
        case 'markRead':
          setEmails(prev => prev.map(email => 
            emailIds.includes(email.id) ? { ...email, isRead: true } : email
          ));
          toast.success(`已标记 ${emailIds.length} 封邮件为已读`);
          break;
          
        case 'markUnread':
          setEmails(prev => prev.map(email => 
            emailIds.includes(email.id) ? { ...email, isRead: false } : email
          ));
          toast.success(`已标记 ${emailIds.length} 封邮件为未读`);
          break;
          
        case 'toggleStar':
          setEmails(prev => prev.map(email => 
            emailIds.includes(email.id) ? { ...email, isStarred: !email.isStarred } : email
          ));
          toast.success('已更新星标状态');
          break;
          
        case 'archive':
          setEmails(prev => prev.map(email => 
            emailIds.includes(email.id) ? { ...email, folder: 'ARCHIVE' } : email
          ));
          toast.success(`已归档 ${emailIds.length} 封邮件`);
          break;
          
        case 'delete':
          setEmails(prev => prev.map(email => 
            emailIds.includes(email.id) ? { ...email, folder: 'TRASH' } : email
          ));
          toast.success(`已删除 ${emailIds.length} 封邮件`);
          break;
          
        default:
          console.log('Unknown action:', action);
      }
      
      setSelectedEmails([]);
    } catch (error) {
      console.error('Bulk action failed:', error);
      toast.error('操作失败，请重试');
    } finally {
      setLoading(false);
    }
  }, []);

  // 处理撰写邮件
  const handleCompose = useCallback(() => {
    setComposeMode('new');
    setIsComposeOpen(true);
  }, []);

  // 处理回复
  const handleReply = useCallback((email: Email) => {
    setSelectedEmail(email);
    setComposeMode('reply');
    setIsComposeOpen(true);
  }, []);

  // 处理全部回复
  const handleReplyAll = useCallback((email: Email) => {
    setSelectedEmail(email);
    setComposeMode('replyAll');
    setIsComposeOpen(true);
  }, []);

  // 处理转发
  const handleForward = useCallback((email: Email) => {
    setSelectedEmail(email);
    setComposeMode('forward');
    setIsComposeOpen(true);
  }, []);

  // 处理发送邮件
  const handleSendEmail = useCallback(async (emailData: Partial<Email>) => {
    try {
      // 模拟发送邮件
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newEmail: Email = {
        id: Date.now().toString(),
        messageId: `<${Date.now()}@company.com>`,
        fromAddress: emailData.fromAddress || 'user@company.com',
        fromName: '我',
        toAddresses: emailData.toAddresses || [],
        ccAddresses: emailData.ccAddresses || [],
        bccAddresses: emailData.bccAddresses || [],
        subject: emailData.subject || '',
        bodyText: emailData.bodyText || '',
        bodyHtml: emailData.bodyHtml || '',
        isRead: true,
        isStarred: false,
        isDraft: false,
        hasAttachments: emailData.hasAttachments || false,
        attachments: [],
        folder: 'SENT',
        labels: [],
        priority: emailData.priority || 'normal',
        createdAt: new Date(),
        size: emailData.bodyText?.length || 0,
        replyToId: emailData.replyToId,
        forwardFromId: emailData.forwardFromId
      };
      
      setEmails(prev => [newEmail, ...prev]);
      toast.success('邮件发送成功');
    } catch (error) {
      console.error('Send email failed:', error);
      throw error;
    }
  }, []);

  // 处理保存草稿
  const handleSaveDraft = useCallback(async (emailData: Partial<Email>) => {
    try {
      // 模拟保存草稿
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const draftEmail: Email = {
        id: Date.now().toString(),
        messageId: `<draft-${Date.now()}@company.com>`,
        fromAddress: emailData.fromAddress || 'user@company.com',
        fromName: '我',
        toAddresses: emailData.toAddresses || [],
        ccAddresses: emailData.ccAddresses || [],
        bccAddresses: emailData.bccAddresses || [],
        subject: emailData.subject || '',
        bodyText: emailData.bodyText || '',
        bodyHtml: emailData.bodyHtml || '',
        isRead: true,
        isStarred: false,
        isDraft: true,
        hasAttachments: emailData.hasAttachments || false,
        attachments: [],
        folder: 'DRAFTS',
        labels: [],
        priority: emailData.priority || 'normal',
        createdAt: new Date(),
        size: emailData.bodyText?.length || 0
      };
      
      setEmails(prev => [draftEmail, ...prev]);
      toast.success('草稿保存成功');
    } catch (error) {
      console.error('Save draft failed:', error);
      throw error;
    }
  }, []);

  // 处理下载附件
  const handleDownloadAttachment = useCallback((attachment: EmailAttachment) => {
    // 模拟下载附件
    const link = document.createElement('a');
    link.href = attachment.url;
    link.download = attachment.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`正在下载 ${attachment.filename}`);
  }, []);

  // 处理搜索
  const handleSearch = useCallback((query: string) => {
    // 这里可以实现搜索逻辑
    console.log('Search query:', query);
    toast.info(`搜索: ${query}`);
  }, []);

  // 处理设置
  const handleSettings = useCallback(() => {
    // 这里可以打开设置页面
    console.log('Open settings');
    toast.info('打开邮箱设置');
  }, []);

  return (
    <div className={cn("h-full flex flex-col bg-background", className)}>
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        {/* 侧边栏 */}
        <ResizablePanel defaultSize={20} minSize={15} maxSize={30}>
          <EmailSidebar
            currentFolder={currentFolder}
            onFolderChange={handleFolderChange}
            onCompose={handleCompose}
            folderCounts={mockFolderCounts}
            customFolders={mockCustomFolders}
            labels={mockLabels}
            onSearch={handleSearch}
            onSettings={handleSettings}
          />
        </ResizablePanel>
        
        <ResizableHandle withHandle />
        
        {/* 邮件列表 */}
        <ResizablePanel defaultSize={view === 'detail' ? 35 : 80} minSize={30}>
          <EmailList
            emails={filteredEmails}
            selectedEmails={selectedEmails}
            onEmailSelect={handleEmailSelect}
            onEmailClick={handleEmailClick}
            onBulkAction={handleBulkAction}
            loading={loading}
            folder={currentFolder}
          />
        </ResizablePanel>
        
        {/* 邮件详情 */}
        {view === 'detail' && selectedEmail && (
          <>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={45} minSize={30}>
              <EmailDetail
                email={selectedEmail}
                onBack={() => setView('list')}
                onReply={handleReply}
                onReplyAll={handleReplyAll}
                onForward={handleForward}
                onAction={handleBulkAction}
                onDownloadAttachment={handleDownloadAttachment}
              />
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>
      
      {/* 撰写邮件对话框 */}
      <EmailCompose
        isOpen={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
        onSend={handleSendEmail}
        onSaveDraft={handleSaveDraft}
        replyTo={composeMode === 'reply' || composeMode === 'replyAll' ? selectedEmail : undefined}
        forwardEmail={composeMode === 'forward' ? selectedEmail : undefined}
        fromAddresses={['user@company.com', 'admin@company.com']}
      />
    </div>
  );
}