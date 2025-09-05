// 邮箱设置页面
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { MailboxSettings } from '@/components/mailbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { ArrowLeft, Settings } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export const metadata: Metadata = {
  title: '邮箱设置',
  description: '管理邮箱配置和个性化设置',
};

// 模拟获取邮箱信息
async function getMailboxInfo(id: string) {
  // 这里应该从数据库获取邮箱信息
  // 暂时返回模拟数据
  return {
    id,
    email: `mailbox-${id}@example.com`,
    displayName: `邮箱 ${id}`,
    status: 'active' as const,
    createdAt: new Date().toISOString()
  };
}

export default async function MailboxSettingsPage({ params }: PageProps) {
  const resolvedParams = await params;
  
  // 验证用户会话
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    notFound();
  }

  // 获取邮箱信息
  const mailbox = await getMailboxInfo(resolvedParams.id);
  if (!mailbox) {
    notFound();
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* 面包屑导航 */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/dashboard">控制台</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="/dashboard/mailboxes">邮箱管理</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href={`/dashboard/mailboxes/${resolvedParams.id}`}>
                  {mailbox.displayName}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>设置</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="flex items-center space-x-2">
            <Settings className="h-5 w-5 text-muted-foreground" />
            <h1 className="text-2xl font-bold tracking-tight">
              邮箱设置
            </h1>
          </div>
          <p className="text-muted-foreground">
            配置 {mailbox.email} 的个性化设置和功能选项
          </p>
        </div>
        
        <Button variant="outline" asChild>
          <Link href={`/dashboard/mailboxes/${resolvedParams.id}`}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回邮箱
          </Link>
        </Button>
      </div>

      {/* 邮箱信息卡片 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-sm font-medium text-primary">
                {mailbox.displayName.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <div className="font-medium">{mailbox.displayName}</div>
              <div className="text-sm text-muted-foreground">{mailbox.email}</div>
            </div>
          </CardTitle>
          <CardDescription>
            邮箱状态: 
            <span className={`ml-1 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
              mailbox.status === 'active' 
                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
            }`}>
              {mailbox.status === 'active' ? '活跃' : '非活跃'}
            </span>
          </CardDescription>
        </CardHeader>
      </Card>

      {/* 邮箱设置组件 */}
      <MailboxSettings mailboxId={resolvedParams.id} />

      {/* 帮助信息 */}
      <Card>
        <CardHeader>
          <CardTitle>帮助信息</CardTitle>
          <CardDescription>
            关于邮箱设置的常见问题和使用说明
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <h4 className="font-medium">自动回复</h4>
              <p className="text-sm text-muted-foreground">
                设置自动回复可以在您不在时自动回复邮件。支持设置时间范围和自定义消息内容。
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">邮件转发</h4>
              <p className="text-sm text-muted-foreground">
                可以将收到的邮件自动转发到其他邮箱地址，同时可以选择是否保留副本。
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">过滤规则</h4>
              <p className="text-sm text-muted-foreground">
                创建过滤规则可以自动处理符合条件的邮件，如移动到特定文件夹或添加标签。
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">安全设置</h4>
              <p className="text-sm text-muted-foreground">
                启用双因素认证和登录提醒可以提高邮箱的安全性，保护您的邮件数据。
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}