// 邮件详情存储API
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { emailStorageService } from '@/lib/storage/email-storage';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

/**
 * GET /api/storage/emails/[id] - 获取邮件详情
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const resolvedParams = await params;
    
    // 验证用户会话
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      );
    }

    // 获取团队ID和邮箱ID
    const teamId = request.headers.get('x-team-id');
    const { searchParams } = new URL(request.url);
    const mailboxId = searchParams.get('mailboxId');

    if (!teamId || !mailboxId) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    // 检索邮件
    const email = await emailStorageService.retrieveEmail(
      resolvedParams.id,
      teamId,
      mailboxId
    );

    if (!email) {
      return NextResponse.json(
        { error: '邮件不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: email
    });
  } catch (error) {
    console.error('Get email API error:', error);
    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/storage/emails/[id] - 删除邮件
 */
export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const resolvedParams = await params;
    
    // 验证用户会话
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      );
    }

    // 获取团队ID和邮箱ID
    const teamId = request.headers.get('x-team-id');
    const { searchParams } = new URL(request.url);
    const mailboxId = searchParams.get('mailboxId');

    if (!teamId || !mailboxId) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    // 删除邮件
    const success = await emailStorageService.deleteEmail(
      resolvedParams.id,
      teamId,
      mailboxId
    );

    if (!success) {
      return NextResponse.json(
        { error: '删除邮件失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: '邮件删除成功'
    });
  } catch (error) {
    console.error('Delete email API error:', error);
    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    );
  }
}