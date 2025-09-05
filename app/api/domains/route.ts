// 域名管理API路由
import { NextRequest, NextResponse } from 'next/server';
import { domainService } from '@/lib/domain/domain-service';
import { CreateDomainRequest, DomainVerificationError } from '@/lib/types/email';

/**
 * GET /api/domains - 获取团队的所有域名
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');

    if (!teamId) {
      return NextResponse.json(
        { error: 'Team ID is required' },
        { status: 400 }
      );
    }

    const domains = await domainService.getTeamDomains(teamId);
    
    return NextResponse.json({
      success: true,
      data: domains,
    });
  } catch (error) {
    console.error('Failed to get domains:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get domains' 
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/domains - 创建新域名
 */
export async function POST(request: NextRequest) {
  try {
    const body: CreateDomainRequest = await request.json();
    
    // 验证请求数据
    if (!body.domainName || !body.teamId) {
      return NextResponse.json(
        { error: 'Domain name and team ID are required' },
        { status: 400 }
      );
    }

    const domain = await domainService.createDomain(body);
    
    // 获取DNS配置信息
    const dnsRecords = domainService.getDNSRecords(domain.domainName, domain.verificationToken);
    
    return NextResponse.json({
      success: true,
      data: {
        domain,
        dnsRecords: dnsRecords.dnsRecords,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Failed to create domain:', error);
    
    if (error instanceof DomainVerificationError) {
      return NextResponse.json(
        { 
          success: false, 
          error: error.message 
        },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create domain' 
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/domains - 删除域名
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const domainId = searchParams.get('domainId');
    const teamId = searchParams.get('teamId');

    if (!domainId || !teamId) {
      return NextResponse.json(
        { error: 'Domain ID and team ID are required' },
        { status: 400 }
      );
    }

    const success = await domainService.deleteDomain(domainId, teamId);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Domain not found or access denied' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'Domain deleted successfully',
    });
  } catch (error) {
    console.error('Failed to delete domain:', error);
    
    if (error instanceof DomainVerificationError) {
      return NextResponse.json(
        { 
          success: false, 
          error: error.message 
        },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to delete domain' 
      },
      { status: 500 }
    );
  }
}