'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { toast } from '@/components/ui/use-toast';
import { 
  Plus, 
  Search, 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  Key, 
  Mail, 
  Users, 
  HardDrive,
  Activity,
  Settings,
  Eye,
  EyeOff
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Mailbox, CreateMailboxRequest, UpdateMailboxRequest, MailboxStats } from '@/lib/types/email';

interface MailboxManagementProps {
  teamId: string;
}

export function MailboxManagement({ teamId }: MailboxManagementProps) {
  const [mailboxes, setMailboxes] = useState<Mailbox[]>([]);
  const [stats, setStats] = useState<MailboxStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMailbox, setSelectedMailbox] = useState<Mailbox | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isResetPasswordDialogOpen, setIsResetPasswordDialogOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // 表单状态
  const [createForm, setCreateForm] = useState<CreateMailboxRequest>({
    email: '',
    displayName: '',
    password: '',
    quotaMb: 1024,
    isActive: true,
    createdBy: ''
  });
  
  const [editForm, setEditForm] = useState<UpdateMailboxRequest>({
    displayName: '',
    quotaMb: 1024,
    isActive: true,
    settings: {
      signature: '',
      autoReply: false,
      autoReplyMessage: '',
      forwardTo: '',
      keepCopy: true
    },
    updatedBy: ''
  });
  
  const [resetPasswordForm, setResetPasswordForm] = useState({
    newPassword: '',
    confirmPassword: ''
  });

  // 加载邮箱列表
  const loadMailboxes = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/mailboxes');
      const data = await response.json();
      
      if (data.success) {
        setMailboxes(data.data.mailboxes || []);
      } else {
        toast({
          title: '错误',
          description: data.error || '加载邮箱列表失败',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: '错误',
        description: '网络错误，请稍后重试',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // 加载统计信息
  const loadStats = async () => {
    try {
      const response = await fetch('/api/mailboxes/stats');
      const data = await response.json();
      
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Load stats failed:', error);
    }
  };

  // 创建邮箱
  const handleCreateMailbox = async () => {
    try {
      const response = await fetch('/api/mailboxes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(createForm)
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: '成功',
          description: '邮箱创建成功'
        });
        setIsCreateDialogOpen(false);
        setCreateForm({
          email: '',
          displayName: '',
          password: '',
          quotaMb: 1024,
          isActive: true,
          createdBy: ''
        });
        loadMailboxes();
        loadStats();
      } else {
        toast({
          title: '错误',
          description: data.error || '创建邮箱失败',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: '错误',
        description: '网络错误，请稍后重试',
        variant: 'destructive'
      });
    }
  };

  // 更新邮箱
  const handleUpdateMailbox = async () => {
    if (!selectedMailbox) return;
    
    try {
      const response = await fetch(`/api/mailboxes/${selectedMailbox.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(editForm)
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: '成功',
          description: '邮箱更新成功'
        });
        setIsEditDialogOpen(false);
        setSelectedMailbox(null);
        loadMailboxes();
      } else {
        toast({
          title: '错误',
          description: data.error || '更新邮箱失败',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: '错误',
        description: '网络错误，请稍后重试',
        variant: 'destructive'
      });
    }
  };

  // 删除邮箱
  const handleDeleteMailbox = async (mailbox: Mailbox) => {
    try {
      const response = await fetch(`/api/mailboxes/${mailbox.id}`, {
        method: 'DELETE'
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: '成功',
          description: '邮箱删除成功'
        });
        loadMailboxes();
        loadStats();
      } else {
        toast({
          title: '错误',
          description: data.error || '删除邮箱失败',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: '错误',
        description: '网络错误，请稍后重试',
        variant: 'destructive'
      });
    }
  };

  // 重置密码
  const handleResetPassword = async () => {
    if (!selectedMailbox) return;
    
    if (resetPasswordForm.newPassword !== resetPasswordForm.confirmPassword) {
      toast({
        title: '错误',
        description: '两次输入的密码不一致',
        variant: 'destructive'
      });
      return;
    }
    
    try {
      const response = await fetch(`/api/mailboxes/${selectedMailbox.id}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(resetPasswordForm)
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: '成功',
          description: '密码重置成功'
        });
        setIsResetPasswordDialogOpen(false);
        setSelectedMailbox(null);
        setResetPasswordForm({ newPassword: '', confirmPassword: '' });
      } else {
        toast({
          title: '错误',
          description: data.error || '密码重置失败',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: '错误',
        description: '网络错误，请稍后重试',
        variant: 'destructive'
      });
    }
  };

  // 打开编辑对话框
  const openEditDialog = (mailbox: Mailbox) => {
    setSelectedMailbox(mailbox);
    setEditForm({
      displayName: mailbox.displayName,
      quotaMb: mailbox.quotaMb,
      isActive: mailbox.isActive,
      settings: mailbox.settings || {
        signature: '',
        autoReply: false,
        autoReplyMessage: '',
        forwardTo: '',
        keepCopy: true
      },
      updatedBy: ''
    });
    setIsEditDialogOpen(true);
  };

  // 打开重置密码对话框
  const openResetPasswordDialog = (mailbox: Mailbox) => {
    setSelectedMailbox(mailbox);
    setResetPasswordForm({ newPassword: '', confirmPassword: '' });
    setIsResetPasswordDialogOpen(true);
  };

  // 过滤邮箱
  const filteredMailboxes = mailboxes.filter(mailbox =>
    mailbox.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    mailbox.displayName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // 格式化存储大小
  const formatSize = (sizeInMB: number) => {
    if (sizeInMB >= 1024) {
      return `${(sizeInMB / 1024).toFixed(1)} GB`;
    }
    return `${sizeInMB} MB`;
  };

  useEffect(() => {
    loadMailboxes();
    loadStats();
  }, []);

  return (
    <div className="space-y-6">
      {/* 统计卡片 */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总邮箱数</CardTitle>
              <Mail className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalMailboxes}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">活跃邮箱</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.activeMailboxes}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总存储使用</CardTitle>
              <HardDrive className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatSize(stats.totalStorageUsed)}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总配额</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatSize(stats.totalQuota)}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 操作栏 */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索邮箱..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 w-64"
            />
          </div>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              创建邮箱
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>创建新邮箱</DialogTitle>
              <DialogDescription>
                为团队创建一个新的邮箱账户
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="email">邮箱地址</Label>
                <Input
                  id="email"
                  type="email"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  placeholder="user@example.com"
                />
              </div>
              
              <div>
                <Label htmlFor="displayName">显示名称</Label>
                <Input
                  id="displayName"
                  value={createForm.displayName}
                  onChange={(e) => setCreateForm({ ...createForm, displayName: e.target.value })}
                  placeholder="用户姓名"
                />
              </div>
              
              <div>
                <Label htmlFor="password">密码</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    placeholder="至少8位密码"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
              
              <div>
                <Label htmlFor="quota">存储配额 (MB)</Label>
                <Input
                  id="quota"
                  type="number"
                  value={createForm.quotaMb}
                  onChange={(e) => setCreateForm({ ...createForm, quotaMb: parseInt(e.target.value) || 1024 })}
                  min="1"
                  max="10240"
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="isActive"
                  checked={createForm.isActive}
                  onCheckedChange={(checked) => setCreateForm({ ...createForm, isActive: checked })}
                />
                <Label htmlFor="isActive">启用邮箱</Label>
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                取消
              </Button>
              <Button onClick={handleCreateMailbox}>
                创建
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* 邮箱列表 */}
      <Card>
        <CardHeader>
          <CardTitle>邮箱列表</CardTitle>
          <CardDescription>
            管理团队的所有邮箱账户
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2 text-muted-foreground">加载中...</p>
            </div>
          ) : filteredMailboxes.length === 0 ? (
            <div className="text-center py-8">
              <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                {searchTerm ? '没有找到匹配的邮箱' : '还没有创建任何邮箱'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMailboxes.map((mailbox) => (
                <div key={mailbox.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-medium">{mailbox.displayName}</h3>
                        <Badge variant={mailbox.isActive ? 'default' : 'secondary'}>
                          {mailbox.isActive ? '活跃' : '禁用'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{mailbox.email}</p>
                      <p className="text-xs text-muted-foreground">
                        配额: {formatSize(mailbox.quotaMb)} | 已用: {formatSize(mailbox.storageUsed || 0)}
                      </p>
                    </div>
                  </div>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEditDialog(mailbox)}>
                        <Edit className="h-4 w-4 mr-2" />
                        编辑
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openResetPasswordDialog(mailbox)}>
                        <Key className="h-4 w-4 mr-2" />
                        重置密码
                      </DropdownMenuItem>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                            <Trash2 className="h-4 w-4 mr-2" />
                            删除
                          </DropdownMenuItem>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>确认删除</AlertDialogTitle>
                            <AlertDialogDescription>
                              确定要删除邮箱 &quot;{mailbox.email}&quot; 吗？此操作不可撤销。
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>取消</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteMailbox(mailbox)}>
                              删除
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 编辑邮箱对话框 */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>编辑邮箱</DialogTitle>
            <DialogDescription>
              修改邮箱设置和配置
            </DialogDescription>
          </DialogHeader>
          
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="basic">基本设置</TabsTrigger>
              <TabsTrigger value="advanced">高级设置</TabsTrigger>
            </TabsList>
            
            <TabsContent value="basic" className="space-y-4">
              <div>
                <Label htmlFor="editDisplayName">显示名称</Label>
                <Input
                  id="editDisplayName"
                  value={editForm.displayName}
                  onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                />
              </div>
              
              <div>
                <Label htmlFor="editQuota">存储配额 (MB)</Label>
                <Input
                  id="editQuota"
                  type="number"
                  value={editForm.quotaMb}
                  onChange={(e) => setEditForm({ ...editForm, quotaMb: parseInt(e.target.value) || 1024 })}
                  min="1"
                  max="10240"
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="editIsActive"
                  checked={editForm.isActive}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, isActive: checked })}
                />
                <Label htmlFor="editIsActive">启用邮箱</Label>
              </div>
            </TabsContent>
            
            <TabsContent value="advanced" className="space-y-4">
              <div>
                <Label htmlFor="signature">邮件签名</Label>
                <Textarea
                  id="signature"
                  value={editForm.settings?.signature || ''}
                  onChange={(e) => setEditForm({ 
                    ...editForm, 
                    settings: { ...editForm.settings, signature: e.target.value }
                  })}
                  placeholder="邮件签名内容"
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="autoReply"
                  checked={editForm.settings?.autoReply || false}
                  onCheckedChange={(checked) => setEditForm({ 
                    ...editForm, 
                    settings: { ...editForm.settings, autoReply: checked }
                  })}
                />
                <Label htmlFor="autoReply">启用自动回复</Label>
              </div>
              
              {editForm.settings?.autoReply && (
                <div>
                  <Label htmlFor="autoReplyMessage">自动回复内容</Label>
                  <Textarea
                    id="autoReplyMessage"
                    value={editForm.settings?.autoReplyMessage || ''}
                    onChange={(e) => setEditForm({ 
                      ...editForm, 
                      settings: { ...editForm.settings, autoReplyMessage: e.target.value }
                    })}
                    placeholder="自动回复邮件内容"
                  />
                </div>
              )}
              
              <div>
                <Label htmlFor="forwardTo">转发到</Label>
                <Input
                  id="forwardTo"
                  type="email"
                  value={editForm.settings?.forwardTo || ''}
                  onChange={(e) => setEditForm({ 
                    ...editForm, 
                    settings: { ...editForm.settings, forwardTo: e.target.value }
                  })}
                  placeholder="转发邮箱地址"
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="keepCopy"
                  checked={editForm.settings?.keepCopy !== false}
                  onCheckedChange={(checked) => setEditForm({ 
                    ...editForm, 
                    settings: { ...editForm.settings, keepCopy: checked }
                  })}
                />
                <Label htmlFor="keepCopy">保留副本</Label>
              </div>
            </TabsContent>
          </Tabs>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleUpdateMailbox}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 重置密码对话框 */}
      <Dialog open={isResetPasswordDialogOpen} onOpenChange={setIsResetPasswordDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>重置密码</DialogTitle>
            <DialogDescription>
              为邮箱 &quot;{selectedMailbox?.email}&quot; 设置新密码
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="newPassword">新密码</Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={resetPasswordForm.newPassword}
                  onChange={(e) => setResetPasswordForm({ ...resetPasswordForm, newPassword: e.target.value })}
                  placeholder="至少8位密码"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            
            <div>
              <Label htmlFor="confirmPassword">确认密码</Label>
              <Input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                value={resetPasswordForm.confirmPassword}
                onChange={(e) => setResetPasswordForm({ ...resetPasswordForm, confirmPassword: e.target.value })}
                placeholder="再次输入密码"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsResetPasswordDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleResetPassword}>
              重置密码
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}