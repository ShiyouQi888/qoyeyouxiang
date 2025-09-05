'use client';

// 邮件详情组件
import React, { useState } from 'react';
import { 
  Reply, 
  ReplyAll, 
  Forward, 
  Star, 
  Archive, 
  Trash2, 
  Download,
  MoreHorizontal,
  ArrowLeft,
  Paperclip,
  Calendar,
  User,
  Clock,
  Flag,
  Eye,
  EyeOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { Email, EmailAttachment } from '@/lib/types/email';

export interface EmailDetailProps {
  email: Email;
  onBack: () => void;
  onReply: (email: Email) => void;
  onReplyAll: (email: Email) => void;
  onForward: (email: Email) => void;
  onAction: (action: string, emailId: string) => void;
  onDownloadAttachment: (attachment: EmailAttachment) => void;
  loading?: boolean;
}

export function EmailDetail({
  email,
  onBack,
  onReply,
  onReplyAll,
  onForward,
  onAction,
  onDownloadAttachment,
  loading = false
}: EmailDetailProps) {
  const [showFullHeaders, setShowFullHeaders] = useState(false);
  const [showRawContent, setShowRawContent] = useState(false);

  // 格式化时间
  const formatDateTime = (date: Date) => {
    return new Date(date).toLocaleString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'long'
    });
  };

  // 获取发件人姓名首字母
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // 获取优先级颜色
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-600';
      case 'low':
        return 'text-blue-600';
      default:
        return 'text-muted-foreground';
    }
  };

  // 获取优先级文本
  const getPriorityText = (priority: string) => {
    switch (priority) {
      case 'high':
        return '高优先级';
      case 'low':
        return '低优先级';
      default:
        return '普通优先级';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回
          </Button>
          <Separator orientation="vertical" className="h-6" />
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onReply(email)}
            >
              <Reply className="h-4 w-4 mr-2" />
              回复
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onReplyAll(email)}
            >
              <ReplyAll className="h-4 w-4 mr-2" />
              全部回复
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onForward(email)}
            >
              <Forward className="h-4 w-4 mr-2" />
              转发
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onAction('toggleStar', email.id)}
          >
            <Star 
              className={cn(
                "h-4 w-4",
                email.isStarred 
                  ? "fill-yellow-400 text-yellow-400" 
                  : "text-muted-foreground"
              )} 
            />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onAction(email.isRead ? 'markUnread' : 'markRead', email.id)}
          >
            {email.isRead ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onAction('archive', email.id)}
          >
            <Archive className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onAction('delete', email.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setShowFullHeaders(!showFullHeaders)}>
                {showFullHeaders ? '隐藏完整头部' : '显示完整头部'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowRawContent(!showRawContent)}>
                {showRawContent ? '隐藏原始内容' : '显示原始内容'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onAction('moveToFolder', email.id)}>
                移动到文件夹
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onAction('addLabel', email.id)}>
                添加标签
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onAction('reportSpam', email.id)}>
                举报垃圾邮件
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* 邮件内容 */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-6">
          {/* 邮件头部信息 */}
          <div className="mb-6">
            {/* 主题 */}
            <div className="flex items-start justify-between mb-4">
              <h1 className="text-2xl font-bold text-foreground pr-4">
                {email.subject || '(无主题)'}
              </h1>
              <div className="flex items-center gap-2 flex-shrink-0">
                {email.priority !== 'normal' && (
                  <Badge variant="outline" className={getPriorityColor(email.priority)}>
                    <Flag className="h-3 w-3 mr-1" />
                    {getPriorityText(email.priority)}
                  </Badge>
                )}
                {email.labels && email.labels.map((label) => (
                  <Badge key={label} variant="secondary">
                    {label}
                  </Badge>
                ))}
              </div>
            </div>

            {/* 发件人信息 */}
            <div className="flex items-start gap-4 mb-4">
              <Avatar className="h-12 w-12">
                <AvatarImage src={email.fromAvatar} />
                <AvatarFallback>
                  {getInitials(email.fromName || email.fromAddress)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-foreground">
                    {email.fromName || email.fromAddress}
                  </span>
                  {email.fromName && (
                    <span className="text-sm text-muted-foreground">
                      &lt;{email.fromAddress}&gt;
                    </span>
                  )}
                </div>
                <div className="text-sm text-muted-foreground space-y-1">
                  <div className="flex items-center gap-2">
                    <User className="h-3 w-3" />
                    <span>收件人: {email.toAddresses.join(', ')}</span>
                  </div>
                  {email.ccAddresses && email.ccAddresses.length > 0 && (
                    <div className="flex items-center gap-2">
                      <User className="h-3 w-3" />
                      <span>抄送: {email.ccAddresses.join(', ')}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Clock className="h-3 w-3" />
                    <span>{formatDateTime(email.receivedAt || email.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 完整头部信息 */}
            {showFullHeaders && (
              <div className="bg-muted p-4 rounded-lg mb-4">
                <h3 className="font-semibold mb-2">完整邮件头部</h3>
                <div className="text-sm font-mono space-y-1">
                  <div><strong>Message-ID:</strong> {email.messageId}</div>
                  <div><strong>From:</strong> {email.fromAddress}</div>
                  <div><strong>To:</strong> {email.toAddresses.join(', ')}</div>
                  {email.ccAddresses && email.ccAddresses.length > 0 && (
                    <div><strong>CC:</strong> {email.ccAddresses.join(', ')}</div>
                  )}
                  <div><strong>Subject:</strong> {email.subject}</div>
                  <div><strong>Date:</strong> {email.receivedAt || email.createdAt}</div>
                  {email.replyToId && (
                    <div><strong>In-Reply-To:</strong> {email.replyToId}</div>
                  )}
                </div>
              </div>
            )}

            <Separator />
          </div>

          {/* 附件 */}
          {email.hasAttachments && email.attachments && email.attachments.length > 0 && (
            <div className="mb-6">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Paperclip className="h-4 w-4" />
                附件 ({email.attachments.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {email.attachments.map((attachment, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <Paperclip className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">
                        {attachment.filename}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatFileSize(attachment.size)}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDownloadAttachment(attachment)}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <Separator className="mt-6" />
            </div>
          )}

          {/* 邮件正文 */}
          <div className="prose prose-sm max-w-none">
            {showRawContent ? (
              <pre className="bg-muted p-4 rounded-lg text-sm font-mono whitespace-pre-wrap overflow-auto">
                {email.bodyText || email.bodyHtml}
              </pre>
            ) : (
              <div className="text-foreground leading-relaxed">
                {email.bodyHtml ? (
                  <div 
                    dangerouslySetInnerHTML={{ __html: email.bodyHtml }}
                    className="prose prose-sm max-w-none"
                  />
                ) : (
                  <div className="whitespace-pre-wrap">
                    {email.bodyText || '(无内容)'}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 邮件元数据 */}
          <div className="mt-8 pt-6 border-t">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
              <div>
                <strong>邮件ID:</strong> {email.id}
              </div>
              <div>
                <strong>文件夹:</strong> {email.folder}
              </div>
              <div>
                <strong>大小:</strong> {email.size ? formatFileSize(email.size) : '未知'}
              </div>
              <div>
                <strong>状态:</strong> 
                <span className="ml-2">
                  {email.isRead ? '已读' : '未读'}
                  {email.isStarred && ' • 已星标'}
                  {email.isDraft && ' • 草稿'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 底部快速操作 */}
      <div className="border-t p-4">
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onReply(email)}
          >
            <Reply className="h-4 w-4 mr-2" />
            回复
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onReplyAll(email)}
          >
            <ReplyAll className="h-4 w-4 mr-2" />
            全部回复
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onForward(email)}
          >
            <Forward className="h-4 w-4 mr-2" />
            转发
          </Button>
        </div>
      </div>
    </div>
  );
}