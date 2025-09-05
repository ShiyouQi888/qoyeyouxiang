// 邮箱设置API
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

// 邮箱设置验证模式
const mailboxSettingsSchema = z.object({
  // 基本设置
  displayName: z.string().min(1, '显示名称不能为空'),
  signature: z.string().optional(),
  replyToAddress: z.string().email('回复地址格式不正确').optional(),
  
  // 自动回复
  autoReply: z.object({
    enabled: z.boolean(),
    subject: z.string().optional(),
    message: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional()
  }),
  
  // 邮件转发
  forwarding: z.object({
    enabled: z.boolean(),
    forwardTo: z.array(z.string().email()),
    keepCopy: z.boolean()
  }),
  
  // 过滤规则
  filters: z.array(z.object({
    id: z.string(),
    name: z.string(),
    conditions: z.array(z.object({
      field: z.enum(['from', 'to', 'subject', 'body']),
      operator: z.enum(['contains', 'equals', 'startsWith', 'endsWith']),
      value: z.string()
    })),
    actions: z.array(z.object({
      type: z.enum(['move', 'label', 'delete', 'markRead', 'star']),
      value: z.string().optional()
    })),
    enabled: z.boolean()
  })),
  
  // 通知设置
  notifications: z.object({
    emailNotifications: z.boolean(),
    desktopNotifications: z.boolean(),
    soundNotifications: z.boolean(),
    notifyOnImportant: z.boolean()
  }),
  
  // 安全设置
  security: z.object({
    twoFactorAuth: z.boolean(),
    loginAlerts: z.boolean(),
    suspiciousActivityAlerts: z.boolean()
  }),
  
  // 界面设置
  interface: z.object({
    theme: z.enum(['light', 'dark', 'auto']),
    language: z.string(),
    timezone: z.string(),
    emailsPerPage: z.number().min(10).max(100),
    showPreview: z.boolean()
  })
});

/**
 * GET /api/mailboxes/[id]/settings - 获取邮箱设置
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const resolvedParams = await params;
    
    // 验证用户会话
    const session = await getServerSession(authOptions);
    if (!session?.user || !(session.user as any).id) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      );
    }

    // 获取团队ID
    const teamId = request.headers.get('x-team-id');
    if (!teamId) {
      return NextResponse.json(
        { error: '缺少团队ID' },
        { status: 400 }
      );
    }

    // 这里应该从数据库获取邮箱设置
    // 暂时返回默认设置
    const defaultSettings = {
      displayName: '用户邮箱',
      signature: '',
      replyToAddress: '',
      autoReply: {
        enabled: false,
        subject: '',
        message: '',
        startDate: '',
        endDate: ''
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
        theme: 'light' as const,
        language: 'zh-CN',
        timezone: 'Asia/Shanghai',
        emailsPerPage: 25,
        showPreview: true
      }
    };

    return NextResponse.json({
      success: true,
      data: defaultSettings
    });
  } catch (error) {
    console.error('Get mailbox settings API error:', error);
    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/mailboxes/[id]/settings - 更新邮箱设置
 */
export async function PUT(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const resolvedParams = await params;
    
    // 验证用户会话
    const session = await getServerSession(authOptions);
    if (!session?.user || !(session.user as any).id) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      );
    }

    // 获取团队ID
    const teamId = request.headers.get('x-team-id');
    if (!teamId) {
      return NextResponse.json(
        { error: '缺少团队ID' },
        { status: 400 }
      );
    }

    // 解析请求体
    const body = await request.json();
    const validatedSettings = mailboxSettingsSchema.parse(body);

    // 这里应该验证邮箱是否存在且用户有权限
    // 简化处理，直接返回成功

    // 验证转发邮箱地址
    if (validatedSettings.forwarding.enabled && validatedSettings.forwarding.forwardTo.length === 0) {
      return NextResponse.json(
        { error: '启用转发时必须设置至少一个转发地址' },
        { status: 400 }
      );
    }

    // 验证自动回复设置
    if (validatedSettings.autoReply.enabled) {
      if (!validatedSettings.autoReply.subject || !validatedSettings.autoReply.message) {
        return NextResponse.json(
          { error: '启用自动回复时必须设置主题和内容' },
          { status: 400 }
        );
      }

      // 验证日期范围
      if (validatedSettings.autoReply.startDate && validatedSettings.autoReply.endDate) {
        const startDate = new Date(validatedSettings.autoReply.startDate);
        const endDate = new Date(validatedSettings.autoReply.endDate);
        
        if (startDate >= endDate) {
          return NextResponse.json(
            { error: '结束日期必须晚于开始日期' },
            { status: 400 }
          );
        }
      }
    }

    // 验证过滤规则
    for (const filter of validatedSettings.filters) {
      if (filter.conditions.length === 0) {
        return NextResponse.json(
          { error: `过滤规则 "${filter.name}" 必须设置至少一个条件` },
          { status: 400 }
        );
      }
      
      if (filter.actions.length === 0) {
        return NextResponse.json(
          { error: `过滤规则 "${filter.name}" 必须设置至少一个动作` },
          { status: 400 }
        );
      }
    }

    // 这里应该保存设置到数据库
    // 模拟保存过程
    console.log('Saving mailbox settings:', {
      mailboxId: params.id,
      teamId,
      settings: validatedSettings
    });

    // 如果启用了双因素认证，可能需要额外的验证步骤
    if (validatedSettings.security.twoFactorAuth) {
      // 这里可以触发双因素认证设置流程
      console.log('Two-factor authentication enabled for mailbox:', params.id);
    }

    return NextResponse.json({
      success: true,
      message: '邮箱设置更新成功',
      data: validatedSettings
    });
  } catch (error) {
    console.error('Update mailbox settings API error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: '设置数据格式错误', 
          details: error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/mailboxes/[id]/settings - 重置邮箱设置
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const resolvedParams = await params;
    
    // 验证用户会话
    const session = await getServerSession(authOptions);
    if (!session?.user || !(session.user as any).id) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      );
    }

    // 获取团队ID
    const teamId = request.headers.get('x-team-id');
    if (!teamId) {
      return NextResponse.json(
        { error: '缺少团队ID' },
        { status: 400 }
      );
    }

    // 解析请求体
    const body = await request.json();
    const { action } = body;

    if (action === 'reset') {
      // 重置为默认设置
      console.log('Resetting mailbox settings for:', resolvedParams.id);
      
      return NextResponse.json({
        success: true,
        message: '邮箱设置已重置为默认值'
      });
    } else if (action === 'export') {
      // 导出设置
      const settings = {
        // 这里应该从数据库获取当前设置
        exportedAt: new Date().toISOString(),
        mailboxId: params.id,
        settings: {} // 实际设置数据
      };
      
      return NextResponse.json({
        success: true,
        data: settings
      });
    } else if (action === 'import') {
      // 导入设置
      const { settings } = body;
      
      if (!settings) {
        return NextResponse.json(
          { error: '缺少设置数据' },
          { status: 400 }
        );
      }
      
      // 验证导入的设置
      const validatedSettings = mailboxSettingsSchema.parse(settings);
      
      console.log('Importing mailbox settings for:', params.id);
      
      return NextResponse.json({
        success: true,
        message: '邮箱设置导入成功',
        data: validatedSettings
      });
    }

    return NextResponse.json(
      { error: '不支持的操作' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Mailbox settings action API error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '设置数据格式错误', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    );
  }
}