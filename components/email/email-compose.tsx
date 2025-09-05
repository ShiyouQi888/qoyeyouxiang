'use client';

// 邮件撰写组件
import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Paperclip, 
  X, 
  Bold, 
  Italic, 
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  Link,
  Image,
  Save,
  Trash2,
  Minimize2,
  Maximize2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Email, EmailPriority, EmailAttachment } from '@/lib/types/email';

export interface EmailComposeProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (emailData: Partial<Email>) => Promise<void>;
  onSaveDraft: (emailData: Partial<Email>) => Promise<void>;
  replyTo?: Email;
  forwardEmail?: Email;
  defaultTo?: string;
  defaultSubject?: string;
  defaultBody?: string;
  fromAddresses?: string[];
}

export function EmailCompose({
  isOpen,
  onClose,
  onSend,
  onSaveDraft,
  replyTo,
  forwardEmail,
  defaultTo = '',
  defaultSubject = '',
  defaultBody = '',
  fromAddresses = []
}: EmailComposeProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  
  // 表单状态
  const [fromAddress, setFromAddress] = useState(fromAddresses[0] || '');
  const [toAddresses, setToAddresses] = useState(defaultTo);
  const [ccAddresses, setCcAddresses] = useState('');
  const [bccAddresses, setBccAddresses] = useState('');
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState(defaultBody);
  const [priority, setPriority] = useState<EmailPriority>('normal');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  // 初始化回复或转发内容
  useEffect(() => {
    if (replyTo) {
      setToAddresses(replyTo.fromAddress);
      setSubject(replyTo.subject.startsWith('Re: ') ? replyTo.subject : `Re: ${replyTo.subject}`);
      setBody(`\n\n--- 原始邮件 ---\n发件人: ${replyTo.fromName || replyTo.fromAddress}\n时间: ${new Date(replyTo.createdAt).toLocaleString('zh-CN')}\n主题: ${replyTo.subject}\n\n${replyTo.bodyText || ''}`);
    } else if (forwardEmail) {
      setSubject(forwardEmail.subject.startsWith('Fwd: ') ? forwardEmail.subject : `Fwd: ${forwardEmail.subject}`);
      setBody(`\n\n--- 转发邮件 ---\n发件人: ${forwardEmail.fromName || forwardEmail.fromAddress}\n收件人: ${forwardEmail.toAddresses.join(', ')}\n时间: ${new Date(forwardEmail.createdAt).toLocaleString('zh-CN')}\n主题: ${forwardEmail.subject}\n\n${forwardEmail.bodyText || ''}`);
    }
  }, [replyTo, forwardEmail]);

  // 处理文件上传
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setAttachments(prev => [...prev, ...files]);
  };

  // 移除附件
  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // 发送邮件
  const handleSend = async () => {
    if (!toAddresses.trim() || !subject.trim()) {
      alert('请填写收件人和主题');
      return;
    }

    setIsSending(true);
    try {
      const emailData: Partial<Email> = {
        fromAddress,
        toAddresses: toAddresses.split(',').map(addr => addr.trim()).filter(Boolean),
        ccAddresses: ccAddresses ? ccAddresses.split(',').map(addr => addr.trim()).filter(Boolean) : [],
        bccAddresses: bccAddresses ? bccAddresses.split(',').map(addr => addr.trim()).filter(Boolean) : [],
        subject,
        bodyText: body,
        bodyHtml: body.replace(/\n/g, '<br>'),
        priority,
        hasAttachments: attachments.length > 0,
        replyToId: replyTo?.id,
        forwardFromId: forwardEmail?.id
      };

      await onSend(emailData);
      onClose();
      resetForm();
    } catch (error) {
      console.error('发送邮件失败:', error);
      alert('发送邮件失败，请重试');
    } finally {
      setIsSending(false);
    }
  };

  // 保存草稿
  const handleSaveDraft = async () => {
    setIsSavingDraft(true);
    try {
      const emailData: Partial<Email> = {
        fromAddress,
        toAddresses: toAddresses.split(',').map(addr => addr.trim()).filter(Boolean),
        ccAddresses: ccAddresses ? ccAddresses.split(',').map(addr => addr.trim()).filter(Boolean) : [],
        bccAddresses: bccAddresses ? bccAddresses.split(',').map(addr => addr.trim()).filter(Boolean) : [],
        subject,
        bodyText: body,
        bodyHtml: body.replace(/\n/g, '<br>'),
        priority,
        hasAttachments: attachments.length > 0,
        isDraft: true
      };

      await onSaveDraft(emailData);
    } catch (error) {
      console.error('保存草稿失败:', error);
      alert('保存草稿失败，请重试');
    } finally {
      setIsSavingDraft(false);
    }
  };

  // 重置表单
  const resetForm = () => {
    setFromAddress(fromAddresses[0] || '');
    setToAddresses('');
    setCcAddresses('');
    setBccAddresses('');
    setSubject('');
    setBody('');
    setPriority('normal');
    setAttachments([]);
    setShowCc(false);
    setShowBcc(false);
  };

  // 关闭对话框
  const handleClose = () => {
    if (toAddresses || subject || body || attachments.length > 0) {
      if (confirm('确定要关闭吗？未保存的内容将丢失。')) {
        onClose();
        resetForm();
      }
    } else {
      onClose();
      resetForm();
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent 
        className={cn(
          "max-w-4xl max-h-[90vh] p-0",
          isMaximized && "max-w-[95vw] max-h-[95vh]",
          isMinimized && "max-w-md max-h-16"
        )}
      >
        {/* 标题栏 */}
        <DialogHeader className="flex flex-row items-center justify-between p-4 border-b">
          <DialogTitle className="text-lg font-semibold">
            {replyTo ? '回复邮件' : forwardEmail ? '转发邮件' : '撰写邮件'}
          </DialogTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMinimized(!isMinimized)}
            >
              <Minimize2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMaximized(!isMaximized)}
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        {!isMinimized && (
          <div className="flex flex-col h-full">
            {/* 邮件头部信息 */}
            <div className="p-4 space-y-4 border-b">
              {/* 发件人 */}
              {fromAddresses.length > 1 && (
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="from" className="text-right font-medium">
                    发件人
                  </Label>
                  <div className="col-span-3">
                    <Select value={fromAddress} onValueChange={setFromAddress}>
                      <SelectTrigger>
                        <SelectValue placeholder="选择发件人" />
                      </SelectTrigger>
                      <SelectContent>
                        {fromAddresses.map((address) => (
                          <SelectItem key={address} value={address}>
                            {address}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* 收件人 */}
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="to" className="text-right font-medium">
                  收件人
                </Label>
                <div className="col-span-3 flex items-center gap-2">
                  <Input
                    id="to"
                    value={toAddresses}
                    onChange={(e) => setToAddresses(e.target.value)}
                    placeholder="输入收件人邮箱地址，多个地址用逗号分隔"
                    className="flex-1"
                  />
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowCc(!showCc)}
                      className={cn(showCc && "bg-muted")}
                    >
                      抄送
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowBcc(!showBcc)}
                      className={cn(showBcc && "bg-muted")}
                    >
                      密送
                    </Button>
                  </div>
                </div>
              </div>

              {/* 抄送 */}
              {showCc && (
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="cc" className="text-right font-medium">
                    抄送
                  </Label>
                  <div className="col-span-3">
                    <Input
                      id="cc"
                      value={ccAddresses}
                      onChange={(e) => setCcAddresses(e.target.value)}
                      placeholder="输入抄送邮箱地址，多个地址用逗号分隔"
                    />
                  </div>
                </div>
              )}

              {/* 密送 */}
              {showBcc && (
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="bcc" className="text-right font-medium">
                    密送
                  </Label>
                  <div className="col-span-3">
                    <Input
                      id="bcc"
                      value={bccAddresses}
                      onChange={(e) => setBccAddresses(e.target.value)}
                      placeholder="输入密送邮箱地址，多个地址用逗号分隔"
                    />
                  </div>
                </div>
              )}

              {/* 主题和优先级 */}
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="subject" className="text-right font-medium">
                  主题
                </Label>
                <div className="col-span-2">
                  <Input
                    id="subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="输入邮件主题"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="priority" className="text-sm font-medium">
                    优先级
                  </Label>
                  <Select value={priority} onValueChange={(value: EmailPriority) => setPriority(value)}>
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">低</SelectItem>
                      <SelectItem value="normal">普通</SelectItem>
                      <SelectItem value="high">高</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* 邮件正文 */}
            <div className="flex-1 p-4">
              <Textarea
                ref={bodyRef}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="输入邮件内容..."
                className="min-h-[300px] resize-none"
              />
            </div>

            {/* 附件 */}
            {attachments.length > 0 && (
              <div className="p-4 border-t">
                <Label className="text-sm font-medium mb-2 block">附件</Label>
                <div className="flex flex-wrap gap-2">
                  {attachments.map((file, index) => (
                    <div key={index} className="flex items-center gap-2 bg-muted p-2 rounded">
                      <Paperclip className="h-4 w-4" />
                      <span className="text-sm">{file.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({formatFileSize(file.size)})
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeAttachment(index)}
                        className="h-6 w-6 p-0"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 底部工具栏 */}
            <div className="flex items-center justify-between p-4 border-t">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip className="h-4 w-4 mr-2" />
                  添加附件
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSaveDraft}
                  disabled={isSavingDraft}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {isSavingDraft ? '保存中...' : '保存草稿'}
                </Button>
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={handleClose}
                >
                  取消
                </Button>
                <Button
                  onClick={handleSend}
                  disabled={isSending || !toAddresses.trim() || !subject.trim()}
                >
                  <Send className="h-4 w-4 mr-2" />
                  {isSending ? '发送中...' : '发送'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}