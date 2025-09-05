// 域名管理服务
import dns from 'dns';
import { promisify } from 'util';
import { 
  Domain, 
  DomainVerificationError, 
  DomainVerificationResponse,
  CreateDomainRequest 
} from '../types/email';

// DNS 查询方法的 Promise 版本
const resolveMx = promisify(dns.resolveMx);
const resolveTxt = promisify(dns.resolveTxt);
const resolveCname = promisify(dns.resolveCname);

export interface DNSRecord {
  type: 'MX' | 'TXT' | 'CNAME' | 'A';
  name: string;
  value: string;
  priority?: number;
  ttl?: number;
}

export interface DomainValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  records: {
    mx: boolean;
    spf: boolean;
    dkim: boolean;
    dmarc: boolean;
  };
}

export class DomainService {
  private readonly MX_RECORD_VALUE = 'mail.yourdomain.com'; // 替换为实际的邮件服务器
  private readonly SPF_RECORD_VALUE = 'v=spf1 include:yourdomain.com ~all';
  private readonly DKIM_SELECTOR = 'default';
  private readonly DMARC_POLICY = 'v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com';

  /**
   * 创建新域名
   */
  async createDomain(request: CreateDomainRequest): Promise<Domain> {
    // 验证域名格式
    if (!this.isValidDomainName(request.domainName)) {
      throw new DomainVerificationError('Invalid domain name format');
    }

    // 检查域名是否已存在
    const existingDomain = await this.findDomainByName(request.domainName);
    if (existingDomain) {
      throw new DomainVerificationError('Domain already exists');
    }

    const domain: Domain = {
      id: this.generateId(),
      teamId: request.teamId,
      domainName: request.domainName,
      isVerified: false,
      verificationToken: this.generateVerificationToken(),
      mxRecordConfigured: false,
      spfRecordConfigured: false,
      dkimRecordConfigured: false,
      dmarcRecordConfigured: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 这里应该保存到数据库
    // await this.saveDomain(domain);

    return domain;
  }

  /**
   * 验证域名DNS配置
   */
  async verifyDomain(domainName: string): Promise<DomainValidationResult> {
    const result: DomainValidationResult = {
      isValid: false,
      errors: [],
      warnings: [],
      records: {
        mx: false,
        spf: false,
        dkim: false,
        dmarc: false,
      },
    };

    try {
      // 验证MX记录
      result.records.mx = await this.verifyMXRecord(domainName);
      if (!result.records.mx) {
        result.errors.push('MX record not configured correctly');
      }

      // 验证SPF记录
      result.records.spf = await this.verifySPFRecord(domainName);
      if (!result.records.spf) {
        result.warnings.push('SPF record not configured or incorrect');
      }

      // 验证DKIM记录
      result.records.dkim = await this.verifyDKIMRecord(domainName);
      if (!result.records.dkim) {
        result.warnings.push('DKIM record not configured');
      }

      // 验证DMARC记录
      result.records.dmarc = await this.verifyDMARCRecord(domainName);
      if (!result.records.dmarc) {
        result.warnings.push('DMARC record not configured');
      }

      // 域名验证通过的条件：至少MX记录配置正确
      result.isValid = result.records.mx;

    } catch (error) {
      result.errors.push(`Domain verification failed: ${error}`);
    }

    return result;
  }

  /**
   * 获取域名所需的DNS记录配置
   */
  getDNSRecords(domainName: string, verificationToken?: string): DomainVerificationResponse {
    const domain: Domain = {
      id: '',
      teamId: '',
      domainName,
      isVerified: false,
      verificationToken,
      mxRecordConfigured: false,
      spfRecordConfigured: false,
      dkimRecordConfigured: false,
      dmarcRecordConfigured: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return {
      domain,
      dnsRecords: {
        mx: [
          {
            name: domainName,
            value: this.MX_RECORD_VALUE,
            priority: 10,
          },
        ],
        spf: {
          name: domainName,
          value: this.SPF_RECORD_VALUE,
        },
        dkim: {
          name: `${this.DKIM_SELECTOR}._domainkey.${domainName}`,
          value: this.generateDKIMRecord(),
        },
        dmarc: {
          name: `_dmarc.${domainName}`,
          value: this.DMARC_POLICY,
        },
      },
    };
  }

  /**
   * 验证MX记录
   */
  private async verifyMXRecord(domainName: string): Promise<boolean> {
    try {
      const mxRecords = await resolveMx(domainName);
      return mxRecords.some(record => 
        record.exchange.includes('mail.') || 
        record.exchange === this.MX_RECORD_VALUE
      );
    } catch (error) {
      console.error(`MX record verification failed for ${domainName}:`, error);
      return false;
    }
  }

  /**
   * 验证SPF记录
   */
  private async verifySPFRecord(domainName: string): Promise<boolean> {
    try {
      const txtRecords = await resolveTxt(domainName);
      return txtRecords.some(record => 
        record.some(txt => txt.startsWith('v=spf1'))
      );
    } catch (error) {
      console.error(`SPF record verification failed for ${domainName}:`, error);
      return false;
    }
  }

  /**
   * 验证DKIM记录
   */
  private async verifyDKIMRecord(domainName: string): Promise<boolean> {
    try {
      const dkimDomain = `${this.DKIM_SELECTOR}._domainkey.${domainName}`;
      const txtRecords = await resolveTxt(dkimDomain);
      return txtRecords.some(record => 
        record.some(txt => txt.includes('v=DKIM1'))
      );
    } catch (error) {
      console.error(`DKIM record verification failed for ${domainName}:`, error);
      return false;
    }
  }

  /**
   * 验证DMARC记录
   */
  private async verifyDMARCRecord(domainName: string): Promise<boolean> {
    try {
      const dmarcDomain = `_dmarc.${domainName}`;
      const txtRecords = await resolveTxt(dmarcDomain);
      return txtRecords.some(record => 
        record.some(txt => txt.startsWith('v=DMARC1'))
      );
    } catch (error) {
      console.error(`DMARC record verification failed for ${domainName}:`, error);
      return false;
    }
  }

  /**
   * 更新域名验证状态
   */
  async updateDomainVerification(domainName: string): Promise<Domain | null> {
    const domain = await this.findDomainByName(domainName);
    if (!domain) {
      return null;
    }

    const validation = await this.verifyDomain(domainName);
    
    domain.isVerified = validation.isValid;
    domain.mxRecordConfigured = validation.records.mx;
    domain.spfRecordConfigured = validation.records.spf;
    domain.dkimRecordConfigured = validation.records.dkim;
    domain.dmarcRecordConfigured = validation.records.dmarc;
    domain.updatedAt = new Date();

    // 这里应该更新数据库
    // await this.updateDomain(domain);

    return domain;
  }

  /**
   * 获取团队的所有域名
   */
  async getTeamDomains(teamId: string): Promise<Domain[]> {
    // 这里应该从数据库查询
    // return await this.findDomainsByTeamId(teamId);
    return [];
  }

  /**
   * 删除域名
   */
  async deleteDomain(domainId: string, teamId: string): Promise<boolean> {
    const domain = await this.findDomainById(domainId);
    if (!domain || domain.teamId !== teamId) {
      return false;
    }

    // 检查是否有关联的邮箱
    const hasMailboxes = await this.domainHasMailboxes(domainId);
    if (hasMailboxes) {
      throw new DomainVerificationError('Cannot delete domain with existing mailboxes');
    }

    // 这里应该从数据库删除
    // await this.removeDomain(domainId);
    
    return true;
  }

  /**
   * 验证域名格式
   */
  private isValidDomainName(domain: string): boolean {
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\.[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9])*$/;
    return domainRegex.test(domain) && domain.length <= 253;
  }

  /**
   * 生成验证令牌
   */
  private generateVerificationToken(): string {
    return `verify_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
  }

  /**
   * 生成DKIM记录
   */
  private generateDKIMRecord(): string {
    // 这里应该生成实际的DKIM公钥
    return 'v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC...';
  }

  /**
   * 生成唯一ID
   */
  private generateId(): string {
    return `domain_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // 以下方法需要实际的数据库实现
  private async findDomainByName(domainName: string): Promise<Domain | null> {
    // 数据库查询实现
    return null;
  }

  private async findDomainById(domainId: string): Promise<Domain | null> {
    // 数据库查询实现
    return null;
  }

  private async domainHasMailboxes(domainId: string): Promise<boolean> {
    // 检查域名是否有关联邮箱
    return false;
  }

  /**
   * 批量验证多个域名
   */
  async verifyMultipleDomains(domainNames: string[]): Promise<Map<string, DomainValidationResult>> {
    const results = new Map<string, DomainValidationResult>();
    
    const promises = domainNames.map(async (domain) => {
      try {
        const result = await this.verifyDomain(domain);
        results.set(domain, result);
      } catch (error) {
        results.set(domain, {
          isValid: false,
          errors: [`Verification failed: ${error}`],
          warnings: [],
          records: { mx: false, spf: false, dkim: false, dmarc: false },
        });
      }
    });

    await Promise.all(promises);
    return results;
  }

  /**
   * 获取域名健康状态
   */
  async getDomainHealth(domainName: string): Promise<{
    status: 'healthy' | 'warning' | 'error';
    score: number;
    issues: string[];
    recommendations: string[];
  }> {
    const validation = await this.verifyDomain(domainName);
    
    let score = 0;
    const issues: string[] = [];
    const recommendations: string[] = [];

    // 计算健康分数
    if (validation.records.mx) score += 40; // MX记录最重要
    if (validation.records.spf) score += 20;
    if (validation.records.dkim) score += 20;
    if (validation.records.dmarc) score += 20;

    // 收集问题和建议
    if (!validation.records.mx) {
      issues.push('MX record not configured');
      recommendations.push('Configure MX record to enable email delivery');
    }
    if (!validation.records.spf) {
      issues.push('SPF record missing');
      recommendations.push('Add SPF record to prevent email spoofing');
    }
    if (!validation.records.dkim) {
      issues.push('DKIM record missing');
      recommendations.push('Configure DKIM to improve email authentication');
    }
    if (!validation.records.dmarc) {
      issues.push('DMARC record missing');
      recommendations.push('Add DMARC policy to protect against email abuse');
    }

    let status: 'healthy' | 'warning' | 'error';
    if (score >= 80) status = 'healthy';
    else if (score >= 40) status = 'warning';
    else status = 'error';

    return { status, score, issues, recommendations };
  }
}

// 全局域名服务实例
export const domainService = new DomainService();