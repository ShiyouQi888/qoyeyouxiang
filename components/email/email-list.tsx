'use client';

// 邮件列表组件
import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Star, 
  Archive, 
  Trash2, 
  MoreHorizontal,
  Clock,
  Paperclip,
  CheckSquare,
  Square
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { Email, EmailFolder } from '@/lib/types/email';

export interface EmailListProps {
  emails: Email[];
  selectedEmails: string[];
  onEmailSelect: (emailId: string) => void;
  onEmailClick: (email: Email) => void;
  onBulkAction: (action: string, emailIds: string[]) => void;
  loading?: boolean;
  folder?: EmailFolder;
}

export function EmailList({
  emails,
  selectedEmails,
  onEmailSelect,
  onEmailClick,
  onBulkAction,
  loading = false,
  folder = 'INBOX'
}: EmailListProps) {
  const [selectAll, setSelectAll] = useState(false);

  // 处理全选/取消全选
  const handleSelectAll = () => {
    if (selectAll) {
      // 取消全选
      emails.forEach(email => {
        if (selectedEmails.includes(email.id)) {
          onEmailSelect(email.id);
        }
      });
    } else {
      // 全选
      emails.forEach(email => {
        if (!selectedEmails.includes(email.id)) {
          onEmailSelect(email.id);
        }
      });
    }
    setSelectAll(!selectAll);
  };

  // 更新全选状态
  useEffect(() => {
    const allSelected = emails.length > 0 && emails.every(email => selectedEmails.includes(email.id));
    setSelectAll(allSelected);
  }, [emails, selectedEmails]);

  // 格式化时间
  const formatTime = (date: Date) => {
    const now = new Date();
    const emailDate = new Date(date);
    const diffInHours = (now.getTime() - emailDate.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return emailDate.toLocaleTimeString('zh-CN', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else if (diffInHours < 24 * 7) {
      return emailDate.toLocaleDateString('zh-CN', { 
        weekday: 'short' 
      });
    } else {
      return emailDate.toLocaleDateString('zh-CN', { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  // 截断文本
  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  // 批量操作
  const handleBulkAction = (action: string) => {
    if (selectedEmails.length > 0) {
      onBulkAction(action, selectedEmails);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (emails.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
        <Mail className="h-12 w-12 mb-4" />
        <h3 className="text-lg font-medium mb-2">没有邮件</h3>
        <p className="text-sm">
          {folder === 'INBOX' ? '收件箱中暂无邮件' : `${folder} 文件夹中暂无邮件`}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* 批量操作工具栏 */}
      {selectedEmails.length > 0 && (
        <div className="flex items-center gap-2 p-3 bg-muted/50 border-b">
          <span className="text-sm text-muted-foreground">
            已选择 {selectedEmails.length} 封邮件
          </span>
          <div className="flex items-center gap-1 ml-auto">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleBulkAction('markRead')}
            >
              标记已读
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleBulkAction('markUnread')}
            >
              标记未读
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleBulkAction('archive')}
            >
              <Archive className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleBulkAction('delete')}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* 邮件列表头部 */}
      <div className="flex items-center gap-3 p-3 border-b bg-background">
        <Checkbox
          checked={selectAll}
          onCheckedChange={handleSelectAll}
          aria-label="全选邮件"
        />
        <div className="flex-1 text-sm font-medium text-muted-foreground">
          {folder === 'INBOX' ? '收件箱' : folder}
        </div>
        <div className="text-sm text-muted-foreground">
          {emails.length} 封邮件
        </div>
      </div>

      {/* 邮件列表 */}
      <div className="flex-1 overflow-auto">
        {emails.map((email) => {
          const isSelected = selectedEmails.includes(email.id);
          const isUnread = !email.isRead;
          
          return (
            <div
              key={email.id}
              className={cn(
                "flex items-center gap-3 p-3 border-b hover:bg-muted/50 cursor-pointer transition-colors",
                isSelected && "bg-muted",
                isUnread && "bg-blue-50/50 dark:bg-blue-950/20"
              )}
              onClick={() => onEmailClick(email)}
            >
              {/* 选择框 */}
              <Checkbox
                checked={isSelected}
                onCheckedChange={() => onEmailSelect(email.id)}
                onClick={(e) => e.stopPropagation()}
                aria-label={`选择邮件: ${email.subject}`}
              />

              {/* 星标 */}
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onBulkAction('toggleStar', [email.id]);
                }}
              >
                <Star 
                  className={cn(
                    "h-4 w-4",
                    email.isStarred 
                      ? "fill-yellow-400 text-yellow-400" 
                      : "text-muted-foreground hover:text-yellow-400"
                  )} 
                />
              </Button>

              {/* 发件人 */}
              <div className="min-w-0 w-48">
                <div className={cn(
                  "text-sm truncate",
                  isUnread ? "font-semibold" : "font-normal"
                )}>
                  {email.fromName || email.fromAddress}
                </div>
              </div>

              {/* 邮件内容 */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "text-sm truncate",
                    isUnread ? "font-semibold" : "font-normal"
                  )}>
                    {email.subject || '(无主题)'}
                  </span>
                  {email.hasAttachments && (
                    <Paperclip className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  )}
                </div>
                <div className="text-xs text-muted-foreground truncate mt-1">
                  {truncateText(
                    email.bodyText || email.bodyHtml?.replace(/<[^>]*>/g, '') || '', 
                    100
                  )}
                </div>
              </div>

              {/* 标签 */}
              {email.labels && email.labels.length > 0 && (
                <div className="flex gap-1">
                  {email.labels.slice(0, 2).map((label) => (
                    <Badge key={label} variant="secondary" className="text-xs">
                      {label}
                    </Badge>
                  ))}
                  {email.labels.length > 2 && (
                    <Badge variant="secondary" className="text-xs">
                      +{email.labels.length - 2}
                    </Badge>
                  )}
                </div>
              )}

              {/* 时间 */}
              <div className="text-xs text-muted-foreground w-16 text-right flex-shrink-0">
                {formatTime(email.receivedAt || email.createdAt)}
              </div>

              {/* 更多操作 */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => onBulkAction(email.isRead ? 'markUnread' : 'markRead', [email.id])}
                  >
                    {email.isRead ? '标记为未读' : '标记为已读'}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onBulkAction('toggleStar', [email.id])}
                  >
                    {email.isStarred ? '取消星标' : '添加星标'}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onBulkAction('archive', [email.id])}
                  >
                    归档
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onBulkAction('delete', [email.id])}
                    className="text-destructive"
                  >
                    删除
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        })}
      </div>
    </div>
  );
}