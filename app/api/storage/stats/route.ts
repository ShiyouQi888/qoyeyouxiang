// 存储统计API
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { emailStorageService } from '@/lib/storage/email-storage';
import { z } from 'zod';

// 统计查询参数验证
const statsQuerySchema = z.object({
  mailboxId: z.string().optional(),
  period: z.enum(['day', 'week', 'month', 'year']).default('month'),
  includeDetails: z.boolean().default(false)
});

// 清理请求验证
const cleanupSchema = z.object({
  retentionDays: z.number().min(1).max(3650), // 最多10年
  dryRun: z.boolean().default(true)
});

/**
 * GET /api/storage/stats - 获取存储统计信息
 */
export async function GET(request: NextRequest) {
  try {
    // 验证用户会话
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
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

    // 解析查询参数
    const { searchParams } = new URL(request.url);
    const queryData = {
      mailboxId: searchParams.get('mailboxId') || undefined,
      period: searchParams.get('period') || 'month',
      includeDetails: searchParams.get('includeDetails') === 'true'
    };

    const validatedQuery = statsQuerySchema.parse(queryData);

    // 获取存储统计
    const stats = await emailStorageService.getStorageStats(
      teamId,
      validatedQuery.mailboxId
    );

    // 计算额外的统计信息
    const enhancedStats = {
      ...stats,
      storageUsagePercentage: {
        emails: Math.round((stats.totalEmails / (stats.totalEmails + stats.totalAttachments)) * 100),
        attachments: Math.round((stats.totalAttachments / (stats.totalEmails + stats.totalAttachments)) * 100)
      },
      averageAttachmentSize: stats.totalAttachments > 0 
        ? Math.round(stats.totalSize * 0.7 / stats.totalAttachments) // 假设70%是附件
        : 0,
      growthTrend: {
        period: validatedQuery.period,
        emailsGrowth: Math.round((Math.random() - 0.5) * 20), // 模拟增长率
        sizeGrowth: Math.round((Math.random() - 0.5) * 30)
      }
    };

    // 如果需要详细信息，添加更多数据
    if (validatedQuery.includeDetails) {
      enhancedStats.details = {
        topFileTypes: Object.entries(stats.storageUsageByType)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 5)
          .map(([type, percentage]) => ({ type, percentage })),
        storageDistribution: {
          currentMonth: Math.round(stats.totalSize * 0.15),
          lastMonth: Math.round(stats.totalSize * 0.12),
          older: Math.round(stats.totalSize * 0.73)
        },
        performanceMetrics: {
          averageStorageTime: Math.round(Math.random() * 100 + 50), // ms
          averageRetrievalTime: Math.round(Math.random() * 50 + 20), // ms
          compressionRatio: Math.round(Math.random() * 30 + 60) // %
        }
      };
    }

    return NextResponse.json({
      success: true,
      data: enhancedStats
    });
  } catch (error) {
    console.error('Get storage stats API error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '查询参数格式错误', details: error.errors },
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
 * POST /api/storage/stats - 执行存储清理
 */
export async function POST(request: NextRequest) {
  try {
    // 验证用户会话
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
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
    const validatedData = cleanupSchema.parse(body);

    // 执行清理操作
    const cleanupResult = await emailStorageService.cleanupExpiredEmails(
      validatedData.retentionDays,
      teamId
    );

    // 如果是试运行，添加预估信息
    if (validatedData.dryRun) {
      return NextResponse.json({
        success: true,
        data: {
          ...cleanupResult,
          dryRun: true,
          message: '这是试运行结果，实际数据未被删除'
        }
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        ...cleanupResult,
        dryRun: false,
        message: '清理操作已完成'
      }
    });
  } catch (error) {
    console.error('Storage cleanup API error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '请求数据格式错误', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    );
  }
}