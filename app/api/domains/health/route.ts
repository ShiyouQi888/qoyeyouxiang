// 域名健康检查API路由
import { NextRequest, NextResponse } from 'next/server';
import { domainService } from '@/lib/domain/domain-service';

/**
 * GET /api/domains/health - 获取域名健康状态
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const domainName = searchParams.get('domainName');
    const teamId = searchParams.get('teamId');
    
    if (!domainName) {
      return NextResponse.json(
        { error: 'Domain name is required' },
        { status: 400 }
      );
    }

    // 获取域名健康状态
    const health = await domainService.getDomainHealth(domainName);
    
    return NextResponse.json({
      success: true,
      data: {
        domain: domainName,
        health,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Failed to get domain health:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to get domain health' 
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/domains/health - 批量检查多个域名健康状态
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { domainNames, teamId } = body;
    
    if (!domainNames || !Array.isArray(domainNames) || domainNames.length === 0) {
      return NextResponse.json(
        { error: 'Domain names array is required' },
        { status: 400 }
      );
    }

    if (domainNames.length > 10) {
      return NextResponse.json(
        { error: 'Maximum 10 domains allowed per request' },
        { status: 400 }
      );
    }

    // 批量验证域名
    const validationResults = await domainService.verifyMultipleDomains(domainNames);
    
    // 获取每个域名的健康状态
    const healthResults = new Map();
    
    for (const domainName of domainNames) {
      try {
        const health = await domainService.getDomainHealth(domainName);
        healthResults.set(domainName, {
          validation: validationResults.get(domainName),
          health,
        });
      } catch (error) {
        healthResults.set(domainName, {
          validation: validationResults.get(domainName),
          health: {
            status: 'error',
            score: 0,
            issues: [`Health check failed: ${error}`],
            recommendations: ['Check domain configuration'],
          },
        });
      }
    }
    
    // 转换Map为对象
    const results = Object.fromEntries(healthResults);
    
    return NextResponse.json({
      success: true,
      data: {
        results,
        summary: {
          total: domainNames.length,
          healthy: Object.values(results).filter((r: any) => r.health.status === 'healthy').length,
          warning: Object.values(results).filter((r: any) => r.health.status === 'warning').length,
          error: Object.values(results).filter((r: any) => r.health.status === 'error').length,
        },
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Failed to check domains health:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to check domains health' 
      },
      { status: 500 }
    );
  }
}