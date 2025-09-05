// 邮件存储管理API
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { emailStorageService } from '@/lib/storage/email-storage';
import { z } from 'zod';

// 存储邮件请求验证
const storeEmailSchema = z.object({
  email: z.object({
    id: z.string().optional(),
    from: z.string().email(),
    to: z.array(z.string().email()),
    cc: z.array(z.string().email()).optional(),
    bcc: z.array(z.string().email()).optional(),
    subject: z.string(),
    body: z.string(),
    bodyType: z.enum(['text', 'html']).default('html'),
    priority: z.enum(['low', 'normal', 'high']).default('normal'),
    attachments: z.array(z.object({
      filename: z.string(),
      contentType: z.string(),
      size: z.number(),
      content: z.any().optional()
    })).optional(),
    receivedAt: z.string().optional(),
    sentAt: z.string().optional()
  }),
  mailboxId: z.string()
});

// 查询邮件请求验证
const queryEmailsSchema = z.object({
  mailboxId: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  hasAttachments: z.boolean().optional(),
  minSize: z.number().optional(),
  maxSize: z.number().optional(),
  mimeTypes: z.array(z.string()).optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0)
});

/**
 * POST /api/storage/emails - 存储邮件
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
    const validatedData = storeEmailSchema.parse(body);

    // 存储邮件
    const result = await emailStorageService.storeEmail(
      validatedData.email,
      teamId,
      validatedData.mailboxId
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || '存储邮件失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        emailId: result.emailId,
        attachmentIds: result.attachmentIds,
        size: result.size,
        storagePath: result.storagePath
      }
    });
  } catch (error) {
    console.error('Store email API error:', error);
    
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

/**
 * GET /api/storage/emails - 查询邮件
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
      dateFrom: searchParams.get('dateFrom') || undefined,
      dateTo: searchParams.get('dateTo') || undefined,
      hasAttachments: searchParams.get('hasAttachments') === 'true' || undefined,
      minSize: searchParams.get('minSize') ? parseInt(searchParams.get('minSize')!) : undefined,
      maxSize: searchParams.get('maxSize') ? parseInt(searchParams.get('maxSize')!) : undefined,
      mimeTypes: searchParams.get('mimeTypes')?.split(',') || undefined,
      limit: parseInt(searchParams.get('limit') || '20'),
      offset: parseInt(searchParams.get('offset') || '0')
    };

    const validatedQuery = queryEmailsSchema.parse(queryData);

    // 查询邮件
    const result = await emailStorageService.queryEmails({
      ...validatedQuery,
      teamId
    });

    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Query emails API error:', error);
    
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