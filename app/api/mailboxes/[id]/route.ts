// 邮箱详情管理API路由
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { mailboxService } from '@/lib/mailbox/mailbox-service';
import { UpdateMailboxRequest } from '@/lib/types/email';
import { z } from 'zod';

// 更新邮箱请求验证
const updateMailboxSchema = z.object({
  displayName: z.string().min(1, '显示名称不能为空').optional(),
  quotaMb: z.number().min(1).max(10240).optional(), // 1MB - 10GB
  isActive: z.boolean().optional(),
  settings: z.object({
    signature: z.string().optional(),
    autoReply: z.boolean().optional(),
    autoReplyMessage: z.string().optional(),
    forwardTo: z.string().email().optional(),
    keepCopy: z.boolean().optional()
  }).optional()
});

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

/**
 * GET /api/mailboxes/[id] - 获取邮箱详情
 */
export async function GET(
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

    // 获取邮箱详情
    const mailbox = await mailboxService.getMailboxById(mailboxId);
    if (!mailbox) {
      return NextResponse.json(
        { error: '邮箱不存在' },
        { status: 404 }
      );
    }

    // 检查权限 - 只能访问自己团队的邮箱
    const teamId = (session.user as any).teamId;
    if (mailbox.teamId !== teamId) {
      return NextResponse.json(
        { error: '无权访问此邮箱' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: mailbox
    });
  } catch (error) {
    console.error('Get mailbox failed:', error);
    return NextResponse.json(
      { error: '获取邮箱详情失败' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/mailboxes/[id] - 更新邮箱
 */
export async function PUT(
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

    // 检查权限
    const teamId = (session.user as any).teamId;
    if (existingMailbox.teamId !== teamId) {
      return NextResponse.json(
        { error: '无权修改此邮箱' },
        { status: 403 }
      );
    }

    // 解析请求体
    const body = await request.json();
    const validatedData = updateMailboxSchema.parse(body);

    // 更新邮箱
    const updateRequest: UpdateMailboxRequest = {
      ...validatedData
    };

    const updatedMailbox = await mailboxService.updateMailbox(mailboxId, updateRequest);

    return NextResponse.json({
      success: true,
      data: updatedMailbox,
      message: '邮箱更新成功'
    });
  } catch (error) {
    console.error('Update mailbox failed:', error);
    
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
      { error: '更新邮箱失败' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/mailboxes/[id] - 删除邮箱
 */
export async function DELETE(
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

    // 检查权限
    const teamId = (session.user as any).teamId;
    if (existingMailbox.teamId !== teamId) {
      return NextResponse.json(
        { error: '无权删除此邮箱' },
        { status: 403 }
      );
    }

    // 删除邮箱
    await mailboxService.deleteMailbox(mailboxId);

    return NextResponse.json({
      success: true,
      message: '邮箱删除成功'
    });
  } catch (error) {
    console.error('Delete mailbox failed:', error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '删除邮箱失败' },
      { status: 500 }
    );
  }
}