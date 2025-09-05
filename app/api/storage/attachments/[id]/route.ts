// 附件存储API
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
 * GET /api/storage/attachments/[id] - 下载附件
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

    // 获取必要参数
    const teamId = request.headers.get('x-team-id');
    const { searchParams } = new URL(request.url);
    const mailboxId = searchParams.get('mailboxId');
    const emailId = searchParams.get('emailId');
    const download = searchParams.get('download') === 'true';

    if (!teamId || !mailboxId || !emailId) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    // 检索附件
    const attachment = await emailStorageService.retrieveAttachment(
      resolvedParams.id,
      teamId,
      mailboxId,
      emailId
    );

    if (!attachment) {
      return NextResponse.json(
        { error: '附件不存在' },
        { status: 404 }
      );
    }

    // 如果是下载请求，返回文件流
    if (download && attachment.content) {
      const headers = new Headers();
      headers.set('Content-Type', attachment.contentType || 'application/octet-stream');
      headers.set('Content-Disposition', `attachment; filename="${attachment.filename}"`);
      headers.set('Content-Length', attachment.size?.toString() || '0');

      return new NextResponse(attachment.content, {
        status: 200,
        headers
      });
    }

    // 返回附件信息（不包含内容）
    return NextResponse.json({
      success: true,
      data: {
        id: attachment.id,
        filename: attachment.filename,
        contentType: attachment.contentType,
        size: attachment.size
      }
    });
  } catch (error) {
    console.error('Get attachment API error:', error);
    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/storage/attachments/[id] - 删除附件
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

    // 获取必要参数
    const teamId = request.headers.get('x-team-id');
    const { searchParams } = new URL(request.url);
    const mailboxId = searchParams.get('mailboxId');
    const emailId = searchParams.get('emailId');

    if (!teamId || !mailboxId || !emailId) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    // 删除附件
    const success = await emailStorageService.deleteAttachment(
      resolvedParams.id,
      teamId,
      mailboxId,
      emailId
    );

    if (!success) {
      return NextResponse.json(
        { error: '删除附件失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: '附件删除成功'
    });
  } catch (error) {
    console.error('Delete attachment API error:', error);
    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    );
  }
}