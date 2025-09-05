// 邮箱管理API路由
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { mailboxService } from '@/lib/mailbox/mailbox-service';
import { CreateMailboxRequest } from '@/lib/types/email';
import { z } from 'zod';

// 创建邮箱请求验证
const createMailboxSchema = z.object({
  email: z.string().email('邮箱地址格式无效'),
  displayName: z.string().min(1, '显示名称不能为空'),
  password: z.string().min(8, '密码至少8位').optional(),
  quotaMb: z.number().min(1).max(10240).optional(), // 1MB - 10GB
  isActive: z.boolean().optional()
});

// 查询参数验证
const querySchema = z.object({
  page: z.string().transform(Number).optional(),
  limit: z.string().transform(Number).optional(),
  search: z.string().optional(),
  isActive: z.string().transform(val => val === 'true').optional()
});

/**
 * GET /api/mailboxes - 获取团队邮箱列表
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

    // 获取邮箱列表
    const result = await mailboxService.getTeamMailboxes(teamId, {
      page: validatedQuery.page || 1,
      limit: Math.min(validatedQuery.limit || 20, 100), // 最大100条
      search: validatedQuery.search,
      isActive: validatedQuery.isActive
    });

    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get mailboxes failed:', error);
    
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
      { error: '获取邮箱列表失败' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/mailboxes - 创建新邮箱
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
    const validatedData = createMailboxSchema.parse(body);

    // 创建邮箱请求数据
    const createRequest: CreateMailboxRequest = {
      ...validatedData,
      createdBy: session.user.id
    };

    // 创建邮箱
    const mailbox = await mailboxService.createMailbox(teamId, createRequest);

    return NextResponse.json({
      success: true,
      data: mailbox,
      message: '邮箱创建成功'
    }, { status: 201 });
  } catch (error) {
    console.error('Create mailbox failed:', error);
    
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
      { error: '创建邮箱失败' },
      { status: 500 }
    );
  }
}