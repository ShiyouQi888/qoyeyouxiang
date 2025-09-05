// 邮箱统计API路由
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { mailboxService } from '@/lib/mailbox/mailbox-service';
import { z } from 'zod';

// 查询参数验证
const querySchema = z.object({
  mailboxId: z.string().optional(),
  period: z.enum(['day', 'week', 'month', 'year']).optional().default('month')
});

/**
 * GET /api/mailboxes/stats - 获取邮箱统计信息
 */
export async function GET(request: NextRequest) {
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

    // 解析查询参数
    const { searchParams } = new URL(request.url);
    const queryParams = Object.fromEntries(searchParams.entries());
    
    const validatedQuery = querySchema.parse(queryParams);

    let stats;
    
    if (validatedQuery.mailboxId) {
      // 获取特定邮箱的统计信息
      const mailbox = await mailboxService.getMailboxById(validatedQuery.mailboxId);
      if (!mailbox) {
        return NextResponse.json(
          { error: '邮箱不存在' },
          { status: 404 }
        );
      }

      // 检查权限
      if (mailbox.teamId !== teamId) {
        return NextResponse.json(
          { error: '无权访问此邮箱统计信息' },
          { status: 403 }
        );
      }

      stats = await mailboxService.getMailboxStats(validatedQuery.mailboxId, validatedQuery.period);
    } else {
      // 获取团队所有邮箱的统计信息
      stats = await mailboxService.getTeamMailboxStats(teamId, validatedQuery.period);
    }

    return NextResponse.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get mailbox stats failed:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: '请求参数无效',
          details: error.errors
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '获取统计信息失败' },
      { status: 500 }
    );
  }
}