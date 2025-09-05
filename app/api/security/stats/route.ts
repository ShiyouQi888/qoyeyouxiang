// 邮件安全统计API路由
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { emailSecurityService } from '@/lib/security/email-security';
import { z } from 'zod';

// 查询参数验证
const querySchema = z.object({
  period: z.enum(['day', 'week', 'month', 'year']).optional().default('month')
});

/**
 * GET /api/security/stats - 获取邮件安全统计信息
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

    // 获取安全统计信息
    const stats = await emailSecurityService.getSecurityStats(teamId, validatedQuery.period);

    // 计算安全指标
    const securityMetrics = {
      ...stats,
      securityRate: stats.totalEmails > 0 
        ? ((stats.totalEmails - stats.blockedEmails - stats.quarantinedEmails) / stats.totalEmails * 100).toFixed(2)
        : '100.00',
      threatDetectionRate: stats.totalEmails > 0
        ? ((stats.spamDetected + stats.phishingDetected + stats.malwareDetected + stats.virusDetected) / stats.totalEmails * 100).toFixed(2)
        : '0.00'
    };

    return NextResponse.json({
      success: true,
      data: securityMetrics
    });
  } catch (error) {
    console.error('Get security stats failed:', error);
    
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
      { error: '获取安全统计信息失败' },
      { status: 500 }
    );
  }
}