// 域名验证API路由
import { NextRequest, NextResponse } from 'next/server';
import { domainService } from '@/lib/domain/domain-service';
import { DomainVerificationError } from '@/lib/types/email';

/**
 * POST /api/domains/verify - 验证域名DNS配置
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { domainName, teamId } = body;
    
    if (!domainName) {
      return NextResponse.json(
        { error: 'Domain name is required' },
        { status: 400 }
      );
    }

    // 执行域名验证
    const validationResult = await domainService.verifyDomain(domainName);
    
    // 更新域名验证状态（如果提供了teamId）
    let updatedDomain = null;
    if (teamId) {
      updatedDomain = await domainService.updateDomainVerification(domainName);
    }
    
    return NextResponse.json({
      success: true,
      data: {
        validation: validationResult,
        domain: updatedDomain,
      },
    });
  } catch (error) {
    console.error('Domain verification failed:', error);
    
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
        error: 'Domain verification failed' 
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/domains/verify - 获取域名DNS配置信息
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const domainName = searchParams.get('domainName');
    const verificationToken = searchParams.get('verificationToken');
    
    if (!domainName) {
      return NextResponse.json(
        { error: 'Domain name is required' },
        { status: 400 }
      );
    }

    // 获取DNS记录配置
    const dnsRecords = domainService.getDNSRecords(domainName, verificationToken || undefined);
    
    return NextResponse.json({
      success: true,
      data: dnsRecords,
    });
  } catch (error) {
    console.error('Failed to get DNS records:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to get DNS records' 
      },
      { status: 500 }
    );
  }
}