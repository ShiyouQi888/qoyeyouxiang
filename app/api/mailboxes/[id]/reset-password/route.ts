// 邮箱密码重置API路由
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { mailboxService } from '@/lib/mailbox/mailbox-service';
import { z } from 'zod';

// 密码重置请求验证
const resetPasswordSchema = z.object({
  newPassword: z.string().min(8, '密码至少8位').max(128, '密码不能超过128位'),
  confirmPassword: z.string()
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: '两次输入的密码不一致',
  path: ['confirmPassword']
});

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

/**
 * POST /api/mailboxes/[id]/reset-password - 重置邮箱密码
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !(session.user as any).id) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      );
    }

    const resolvedParams = await params;
    const mailboxId = resolvedParams.id;
    if (!mailboxId) {
      return NextResponse.json(
        { error: '邮箱ID不能为空' },
        { status: 400 }
      );
    }

    // 检查邮箱是否存在
    const existingMailbox = await mailboxService.getMailboxById(mailboxId);
    if (!existingMailbox) {
      return NextResponse.json(
        { error: '邮箱不存在' },
        { status: 404 }
      );
    }

    // 检查权限 - 只能重置自己团队的邮箱密码
    const teamId = (session.user as any).teamId;
    if (existingMailbox.teamId !== teamId) {
      return NextResponse.json(
        { error: '无权重置此邮箱密码' },
        { status: 403 }
      );
    }

    // 解析请求体
    const body = await request.json();
    const validatedData = resetPasswordSchema.parse(body);

    // 重置密码
    const newPassword = await mailboxService.resetPassword(mailboxId);

    return NextResponse.json({
      success: true,
      data: { newPassword },
      message: '密码重置成功'
    });
  } catch (error) {
    console.error('Reset password failed:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: '请求数据无效',
          details: error.issues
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
      { error: '密码重置失败' },
      { status: 500 }
    );
  }
}