// 邮件安全检查API路由
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { emailSecurityService } from '@/lib/security/email-security';
import { Email } from '@/lib/types/email';
import { z } from 'zod';

// 邮件安全检查请求验证
const emailCheckSchema = z.object({
  email: z.object({
    id: z.string().optional(),
    from: z.string().email('发件人邮箱格式无效'),
    to: z.array(z.string().email()).min(1, '收件人不能为空'),
    subject: z.string().optional(),
    body: z.string().optional(),
    headers: z.record(z.any()).optional(),
    attachments: z.array(z.object({
      filename: z.string(),
      size: z.number().optional(),
      contentType: z.string().optional(),
      content: z.any().optional()
    })).optional(),
    replyTo: z.string().email().optional(),
    priority: z.enum(['low', 'normal', 'high']).optional()
  })
});

/**
 * POST /api/security/email-check - 检查邮件安全性
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      );
    }

    // 获取当前用户的团队ID
    const teamId = session.user.teamId;
    if (!teamId) {
      return NextResponse.json(
        { error: '用户未加入任何团队' },
        { status: 400 }
      );
    }

    // 解析请求体
    const body = await request.json();
    const validatedData = emailCheckSchema.parse(body);

    // 执行安全检查
    const securityResult = await emailSecurityService.checkEmailSecurity(validatedData.email);

    return NextResponse.json({
      success: true,
      data: {
        email: {
          id: validatedData.email.id,
          from: validatedData.email.from,
          subject: validatedData.email.subject
        },
        security: securityResult
      },
      message: '邮件安全检查完成'
    });
  } catch (error) {
    console.error('Email security check failed:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: '请求数据无效',
          details: error.errors
        },
        { status: 400 }
      );
    }

    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '邮件安全检查失败' },
      { status: 500 }
    );
  }
}