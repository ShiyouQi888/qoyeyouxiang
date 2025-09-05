'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Settings,
  User,
  Mail,
  Shield,
  Bell,
  Palette,
  Globe,
  Key,
  Archive,
  Trash2,
  Forward,
  Reply,
  Save,
  RefreshCw,
  Eye,
  EyeOff,
  Plus,
  X,
  Check,
  AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';

// 邮箱设置类型
interface MailboxSettings {
  // 基本设置
  displayName: string;
  signature: string;
  replyToAddress: string;
  
  // 自动回复
  autoReply: {
    enabled: boolean;
    subject: string;
    message: string;
    startDate?: string;
    endDate?: string;
  };
  
  // 邮件转发
  forwarding: {
    enabled: boolean;
    forwardTo: string[];
    keepCopy: boolean;
  };
  
  // 过滤规则
  filters: Array<{
    id: string;
    name: string;
    conditions: Array<{
      field: 'from' | 'to' | 'subject' | 'body';
      operator: 'contains' | 'equals' | 'startsWith' | 'endsWith';
      value: string;
    }>;
    actions: Array<{
      type: 'move' | 'label' | 'delete' | 'markRead' | 'star';
      value?: string;
    }>;
    enabled: boolean;
  }>;
  
  // 通知设置
  notifications: {
    emailNotifications: boolean;
    desktopNotifications: boolean;
    soundNotifications: boolean;
    notifyOnImportant: boolean;
  };
  
  // 安全设置
  security: {
    twoFactorAuth: boolean;
    loginAlerts: boolean;
    suspiciousActivityAlerts: boolean;
  };
  
  // 界面设置
  interface: {
    theme: 'light' | 'dark' | 'auto';
    language: string;
    timezone: string;
    emailsPerPage: number;
    showPreview: boolean;
  };
}

interface MailboxSettingsProps {
  mailboxId: string;
  onSettingsChange?: (settings: MailboxSettings) => void;
}

export function MailboxSettings({ mailboxId, onSettingsChange }: MailboxSettingsProps) {
  const [settings, setSettings] = useState<MailboxSettings>({
    displayName: '',
    signature: '',
    replyToAddress: '',
    autoReply: {
      enabled: false,
      subject: '',
      message: ''
    },
    forwarding: {
      enabled: false,
      forwardTo: [],
      keepCopy: true
    },
    filters: [],
    notifications: {
      emailNotifications: true,
      desktopNotifications: true,
      soundNotifications: false,
      notifyOnImportant: true
    },
    security: {
      twoFactorAuth: false,
      loginAlerts: true,
      suspiciousActivityAlerts: true
    },
    interface: {
      theme: 'light',
      language: 'zh-CN',
      timezone: 'Asia/Shanghai',
      emailsPerPage: 25,
      showPreview: true
    }
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newForwardEmail, setNewForwardEmail] = useState('');
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);
  const [editingFilter, setEditingFilter] = useState<any>(null);

  // 加载设置
  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/mailboxes/${mailboxId}/settings`, {
        headers: {
          'x-team-id': 'current-team-id'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSettings(data.data || settings);
      }
    } catch (error) {
      console.error('Load settings error:', error);
      toast.error('加载设置失败');
    } finally {
      setLoading(false);
    }
  }, [mailboxId, settings]);

  // 保存设置
  const saveSettings = async () => {
    try {
      setSaving(true);
      const response = await fetch(`/api/mailboxes/${mailboxId}/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-team-id': 'current-team-id'
        },
        body: JSON.stringify(settings)
      });

      if (response.ok) {
        toast.success('设置保存成功');
        onSettingsChange?.(settings);
      } else {
        throw new Error('保存失败');
      }
    } catch (error) {
      console.error('Save settings error:', error);
      toast.error('保存设置失败');
    } finally {
      setSaving(false);
    }
  };

  // 更新设置
  const updateSettings = (path: string, value: any) => {
    setSettings(prev => {
      const newSettings = { ...prev };
      const keys = path.split('.');
      let current: any = newSettings;
      
      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
      return newSettings;
    });
  };

  // 添加转发邮箱
  const addForwardEmail = () => {
    if (newForwardEmail && !settings.forwarding.forwardTo.includes(newForwardEmail)) {
      updateSettings('forwarding.forwardTo', [...settings.forwarding.forwardTo, newForwardEmail]);
      setNewForwardEmail('');
    }
  };

  // 删除转发邮箱
  const removeForwardEmail = (email: string) => {
    updateSettings('forwarding.forwardTo', settings.forwarding.forwardTo.filter(e => e !== email));
  };

  // 添加/编辑过滤规则
  const saveFilter = (filter: any) => {
    if (editingFilter) {
      // 编辑现有过滤规则
      const updatedFilters = settings.filters.map(f => 
        f.id === editingFilter.id ? { ...filter, id: editingFilter.id } : f
      );
      updateSettings('filters', updatedFilters);
    } else {
      // 添加新过滤规则
      const newFilter = {
        ...filter,
        id: Date.now().toString()
      };
      updateSettings('filters', [...settings.filters, newFilter]);
    }
    setFilterDialogOpen(false);
    setEditingFilter(null);
  };

  // 删除过滤规则
  const deleteFilter = (filterId: string) => {
    updateSettings('filters', settings.filters.filter(f => f.id !== filterId));
  };

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin" />
        <span className="ml-2">加载设置中...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">邮箱设置</h2>
          <p className="text-gray-500">配置您的邮箱个性化设置</p>
        </div>
        <Button onClick={saveSettings} disabled={saving}>
          {saving ? (
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          保存设置
        </Button>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="general">常规</TabsTrigger>
              <TabsTrigger value="signature">签名</TabsTrigger>
              <TabsTrigger value="auto-reply">自动回复</TabsTrigger>
              <TabsTrigger value="forwarding">转发</TabsTrigger>
              <TabsTrigger value="filters">过滤规则</TabsTrigger>
              <TabsTrigger value="advanced">高级</TabsTrigger>
        </TabsList>

        {/* 常规设置 */}
        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2" />
                基本信息
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="displayName">显示名称</Label>
                <Input
                  id="displayName"
                  value={settings.displayName}
                  onChange={(e) => updateSettings('displayName', e.target.value)}
                  placeholder="您的显示名称"
                />
              </div>
              <div>
                <Label htmlFor="replyTo">回复地址</Label>
                <Input
                  id="replyTo"
                  type="email"
                  value={settings.replyToAddress}
                  onChange={(e) => updateSettings('replyToAddress', e.target.value)}
                  placeholder="reply@example.com"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Bell className="h-5 w-5 mr-2" />
                通知设置
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>邮件通知</Label>
                  <p className="text-sm text-gray-500">接收新邮件的邮件通知</p>
                </div>
                <Switch
                  checked={settings.notifications.emailNotifications}
                  onCheckedChange={(checked) => updateSettings('notifications.emailNotifications', checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>桌面通知</Label>
                  <p className="text-sm text-gray-500">显示桌面弹窗通知</p>
                </div>
                <Switch
                  checked={settings.notifications.desktopNotifications}
                  onCheckedChange={(checked) => updateSettings('notifications.desktopNotifications', checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>声音通知</Label>
                  <p className="text-sm text-gray-500">播放通知声音</p>
                </div>
                <Switch
                  checked={settings.notifications.soundNotifications}
                  onCheckedChange={(checked) => updateSettings('notifications.soundNotifications', checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>重要邮件通知</Label>
                  <p className="text-sm text-gray-500">仅通知重要邮件</p>
                </div>
                <Switch
                  checked={settings.notifications.notifyOnImportant}
                  onCheckedChange={(checked) => updateSettings('notifications.notifyOnImportant', checked)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Palette className="h-5 w-5 mr-2" />
                界面设置
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>主题</Label>
                <Select
                  value={settings.interface.theme}
                  onValueChange={(value) => updateSettings('interface.theme', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">浅色</SelectItem>
                    <SelectItem value="dark">深色</SelectItem>
                    <SelectItem value="auto">跟随系统</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>语言</Label>
                <Select
                  value={settings.interface.language}
                  onValueChange={(value) => updateSettings('interface.language', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="zh-CN">简体中文</SelectItem>
                    <SelectItem value="en-US">English</SelectItem>
                    <SelectItem value="ja-JP">日本語</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>时区</Label>
                <Select
                  value={settings.interface.timezone}
                  onValueChange={(value) => updateSettings('interface.timezone', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Asia/Shanghai">北京时间 (UTC+8)</SelectItem>
                    <SelectItem value="America/New_York">纽约时间 (UTC-5)</SelectItem>
                    <SelectItem value="Europe/London">伦敦时间 (UTC+0)</SelectItem>
                    <SelectItem value="Asia/Tokyo">东京时间 (UTC+9)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="emailsPerPage">每页邮件数</Label>
                <Input
                  id="emailsPerPage"
                  type="number"
                  min="10"
                  max="100"
                  value={settings.interface.emailsPerPage}
                  onChange={(e) => updateSettings('interface.emailsPerPage', parseInt(e.target.value) || 25)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>显示邮件预览</Label>
                  <p className="text-sm text-gray-500">在邮件列表中显示内容预览</p>
                </div>
                <Switch
                  checked={settings.interface.showPreview}
                  onCheckedChange={(checked) => updateSettings('interface.showPreview', checked)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 签名设置 */}
        <TabsContent value="signature" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Mail className="h-5 w-5 mr-2" />
                邮件签名
              </CardTitle>
              <CardDescription>
                设置您的邮件签名，将自动添加到发送的邮件末尾
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="signature">签名内容</Label>
                <Textarea
                  id="signature"
                  value={settings.signature}
                  onChange={(e) => updateSettings('signature', e.target.value)}
                  placeholder="请输入您的邮件签名..."
                  rows={6}
                  className="mt-2"
                />
                <p className="text-sm text-gray-500 mt-2">
                  支持HTML格式，可以包含链接、图片等
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 自动回复 */}
        <TabsContent value="auto-reply" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Reply className="h-5 w-5 mr-2" />
                自动回复
              </CardTitle>
              <CardDescription>
                设置自动回复消息，适用于休假或忙碌时期
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>启用自动回复</Label>
                  <p className="text-sm text-gray-500">自动回复收到的邮件</p>
                </div>
                <Switch
                  checked={settings.autoReply.enabled}
                  onCheckedChange={(checked) => updateSettings('autoReply.enabled', checked)}
                />
              </div>
              
              {settings.autoReply.enabled && (
                <>
                  <div>
                    <Label htmlFor="autoReplySubject">回复主题</Label>
                    <Input
                      id="autoReplySubject"
                      value={settings.autoReply.subject}
                      onChange={(e) => updateSettings('autoReply.subject', e.target.value)}
                      placeholder="自动回复: 我暂时无法回复您的邮件"
                    />
                  </div>
                  <div>
                    <Label htmlFor="autoReplyMessage">回复内容</Label>
                    <Textarea
                      id="autoReplyMessage"
                      value={settings.autoReply.message}
                      onChange={(e) => updateSettings('autoReply.message', e.target.value)}
                      placeholder="感谢您的邮件，我目前不在办公室..."
                      rows={4}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="startDate">开始日期</Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={settings.autoReply.startDate || ''}
                        onChange={(e) => updateSettings('autoReply.startDate', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="endDate">结束日期</Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={settings.autoReply.endDate || ''}
                        onChange={(e) => updateSettings('autoReply.endDate', e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 邮件转发 */}
        <TabsContent value="forwarding" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Forward className="h-5 w-5 mr-2" />
                邮件转发
              </CardTitle>
              <CardDescription>
                将收到的邮件自动转发到其他邮箱
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>启用邮件转发</Label>
                  <p className="text-sm text-gray-500">自动转发收到的邮件</p>
                </div>
                <Switch
                  checked={settings.forwarding.enabled}
                  onCheckedChange={(checked) => updateSettings('forwarding.enabled', checked)}
                />
              </div>
              
              {settings.forwarding.enabled && (
                <>
                  <div>
                    <Label>转发地址</Label>
                    <div className="space-y-2 mt-2">
                      {settings.forwarding.forwardTo.map((email, index) => (
                        <div key={index} className="flex items-center justify-between p-2 border rounded">
                          <span className="text-sm">{email}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeForwardEmail(email)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      <div className="flex space-x-2">
                        <Input
                          type="email"
                          value={newForwardEmail}
                          onChange={(e) => setNewForwardEmail(e.target.value)}
                          placeholder="添加转发邮箱地址"
                          onKeyPress={(e) => e.key === 'Enter' && addForwardEmail()}
                        />
                        <Button onClick={addForwardEmail} size="sm">
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>保留副本</Label>
                      <p className="text-sm text-gray-500">在本邮箱保留邮件副本</p>
                    </div>
                    <Switch
                      checked={settings.forwarding.keepCopy}
                      onCheckedChange={(checked) => updateSettings('forwarding.keepCopy', checked)}
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 过滤规则 */}
        <TabsContent value="filters" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <Archive className="h-5 w-5 mr-2" />
                  过滤规则
                </div>
                <Button onClick={() => setFilterDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  添加规则
                </Button>
              </CardTitle>
              <CardDescription>
                创建规则自动处理收到的邮件
              </CardDescription>
            </CardHeader>
            <CardContent>
              {settings.filters.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Archive className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>暂无过滤规则</p>
                  <p className="text-sm">点击上方按钮创建您的第一个规则</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {settings.filters.map((filter) => (
                    <div key={filter.id} className="flex items-center justify-between p-3 border rounded">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium">{filter.name}</span>
                          <Badge variant={filter.enabled ? 'default' : 'secondary'}>
                            {filter.enabled ? '启用' : '禁用'}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          {filter.conditions.length} 个条件，{filter.actions.length} 个动作
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingFilter(filter);
                            setFilterDialogOpen(true);
                          }}
                        >
                          编辑
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteFilter(filter.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 高级设置 */}
        <TabsContent value="advanced" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="h-5 w-5 mr-2" />
                安全设置
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>双因素认证</Label>
                  <p className="text-sm text-gray-500">增强账户安全性</p>
                </div>
                <Switch
                  checked={settings.security.twoFactorAuth}
                  onCheckedChange={(checked) => updateSettings('security.twoFactorAuth', checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>登录提醒</Label>
                  <p className="text-sm text-gray-500">新设备登录时发送提醒</p>
                </div>
                <Switch
                  checked={settings.security.loginAlerts}
                  onCheckedChange={(checked) => updateSettings('security.loginAlerts', checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>可疑活动提醒</Label>
                  <p className="text-sm text-gray-500">检测到异常活动时发送提醒</p>
                </div>
                <Switch
                  checked={settings.security.suspiciousActivityAlerts}
                  onCheckedChange={(checked) => updateSettings('security.suspiciousActivityAlerts', checked)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 过滤规则对话框 */}
      <Dialog open={filterDialogOpen} onOpenChange={setFilterDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingFilter ? '编辑过滤规则' : '创建过滤规则'}
            </DialogTitle>
            <DialogDescription>
              设置条件和动作来自动处理邮件
            </DialogDescription>
          </DialogHeader>
          {/* 这里应该有一个复杂的过滤规则编辑器 */}
          <div className="space-y-4">
            <div>
              <Label>规则名称</Label>
              <Input placeholder="输入规则名称" />
            </div>
            <div>
              <Label>条件</Label>
              <p className="text-sm text-gray-500">当邮件满足以下条件时...</p>
              {/* 条件编辑器 */}
            </div>
            <div>
              <Label>动作</Label>
              <p className="text-sm text-gray-500">执行以下动作...</p>
              {/* 动作编辑器 */}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFilterDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={() => saveFilter({})}>
              保存规则
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}