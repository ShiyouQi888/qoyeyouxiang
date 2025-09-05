// 邮件安全服务
import { Email } from '@/lib/types/email';

// 安全检查结果
export interface SecurityCheckResult {
  isSpam: boolean;
  isMalicious: boolean;
  isPhishing: boolean;
  hasVirus: boolean;
  riskScore: number; // 0-100，100为最高风险
  reasons: string[];
  actions: SecurityAction[];
}

// 安全动作
export interface SecurityAction {
  type: 'block' | 'quarantine' | 'flag' | 'allow';
  reason: string;
  confidence: number; // 0-1
}

// 垃圾邮件检查规则
interface SpamRule {
  name: string;
  pattern: RegExp | string;
  score: number;
  field: 'subject' | 'body' | 'sender' | 'headers';
}

// 恶意链接检查结果
interface LinkCheckResult {
  url: string;
  isMalicious: boolean;
  category: string;
  confidence: number;
}

// 附件安全检查结果
interface AttachmentCheckResult {
  filename: string;
  isSafe: boolean;
  fileType: string;
  reason: string;
}

export class EmailSecurityService {
  private spamRules: SpamRule[] = [
    // 主题行垃圾邮件规则
    {
      name: 'urgent_action',
      pattern: /urgent|immediate|action required|act now/i,
      score: 30,
      field: 'subject'
    },
    {
      name: 'money_offer',
      pattern: /free money|cash prize|lottery|winner|million dollars/i,
      score: 50,
      field: 'subject'
    },
    {
      name: 'suspicious_chars',
      pattern: /[!]{3,}|[?]{3,}|[$]{2,}/,
      score: 20,
      field: 'subject'
    },
    
    // 邮件内容垃圾邮件规则
    {
      name: 'phishing_keywords',
      pattern: /verify your account|suspended|click here|update payment|confirm identity/i,
      score: 40,
      field: 'body'
    },
    {
      name: 'excessive_caps',
      pattern: /[A-Z]{10,}/,
      score: 25,
      field: 'body'
    },
    {
      name: 'suspicious_links',
      pattern: /bit\.ly|tinyurl|t\.co|goo\.gl/i,
      score: 15,
      field: 'body'
    },
    
    // 发件人规则
    {
      name: 'suspicious_sender',
      pattern: /noreply@|no-reply@|donotreply@/i,
      score: 10,
      field: 'sender'
    }
  ];

  private maliciousFileTypes = [
    '.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs', '.js',
    '.jar', '.app', '.deb', '.pkg', '.dmg', '.msi', '.run'
  ];

  private suspiciousFileTypes = [
    '.zip', '.rar', '.7z', '.tar', '.gz', '.docm', '.xlsm', '.pptm'
  ];

  private knownMaliciousDomains = [
    'malicious-site.com',
    'phishing-example.net',
    'spam-domain.org'
    // 在实际应用中，这里应该是从威胁情报源获取的域名列表
  ];

  /**
   * 执行邮件安全检查
   */
  async checkEmailSecurity(email: Email): Promise<SecurityCheckResult> {
    const results: SecurityCheckResult = {
      isSpam: false,
      isMalicious: false,
      isPhishing: false,
      hasVirus: false,
      riskScore: 0,
      reasons: [],
      actions: []
    };

    // 垃圾邮件检查
    const spamCheck = await this.checkSpam(email);
    results.isSpam = spamCheck.isSpam;
    results.riskScore += spamCheck.score;
    results.reasons.push(...spamCheck.reasons);

    // 钓鱼邮件检查
    const phishingCheck = await this.checkPhishing(email);
    results.isPhishing = phishingCheck.isPhishing;
    results.riskScore += phishingCheck.score;
    results.reasons.push(...phishingCheck.reasons);

    // 恶意链接检查
    const linkCheck = await this.checkMaliciousLinks(email);
    results.isMalicious = linkCheck.isMalicious;
    results.riskScore += linkCheck.score;
    results.reasons.push(...linkCheck.reasons);

    // 附件安全检查
    if (email.attachments && email.attachments.length > 0) {
      const attachmentCheck = await this.checkAttachments(email.attachments);
      results.hasVirus = attachmentCheck.hasVirus;
      results.riskScore += attachmentCheck.score;
      results.reasons.push(...attachmentCheck.reasons);
    }

    // 确定安全动作
    results.actions = this.determineSecurityActions(results);

    return results;
  }

  /**
   * 垃圾邮件检查
   */
  private async checkSpam(email: Email): Promise<{
    isSpam: boolean;
    score: number;
    reasons: string[];
  }> {
    let score = 0;
    const reasons: string[] = [];

    // 应用垃圾邮件规则
    for (const rule of this.spamRules) {
      let content = '';
      
      switch (rule.field) {
        case 'subject':
          content = email.subject || '';
          break;
        case 'body':
          content = email.body || '';
          break;
        case 'sender':
          content = email.from || '';
          break;
        case 'headers':
          content = JSON.stringify(email.headers || {});
          break;
      }

      if (rule.pattern instanceof RegExp) {
        if (rule.pattern.test(content)) {
          score += rule.score;
          reasons.push(`垃圾邮件规则匹配: ${rule.name}`);
        }
      } else {
        if (content.toLowerCase().includes(rule.pattern.toLowerCase())) {
          score += rule.score;
          reasons.push(`垃圾邮件规则匹配: ${rule.name}`);
        }
      }
    }

    // 检查发件人信誉
    const senderReputation = await this.checkSenderReputation(email.from || '');
    if (senderReputation.isBlacklisted) {
      score += 60;
      reasons.push('发件人在黑名单中');
    }

    // 检查SPF/DKIM/DMARC
    const authCheck = await this.checkEmailAuthentication(email);
    if (!authCheck.spfPass) {
      score += 20;
      reasons.push('SPF验证失败');
    }
    if (!authCheck.dkimPass) {
      score += 15;
      reasons.push('DKIM验证失败');
    }
    if (!authCheck.dmarcPass) {
      score += 25;
      reasons.push('DMARC验证失败');
    }

    return {
      isSpam: score >= 50,
      score,
      reasons
    };
  }

  /**
   * 钓鱼邮件检查
   */
  private async checkPhishing(email: Email): Promise<{
    isPhishing: boolean;
    score: number;
    reasons: string[];
  }> {
    let score = 0;
    const reasons: string[] = [];

    // 检查伪造的发件人
    if (await this.checkSpoofedSender(email)) {
      score += 40;
      reasons.push('疑似伪造发件人');
    }

    // 检查紧急性语言
    const urgencyPatterns = [
      /urgent.*action.*required/i,
      /account.*will.*be.*suspended/i,
      /verify.*immediately/i,
      /click.*here.*now/i
    ];

    const content = `${email.subject} ${email.body}`;
    for (const pattern of urgencyPatterns) {
      if (pattern.test(content)) {
        score += 20;
        reasons.push('包含紧急性钓鱼语言');
        break;
      }
    }

    // 检查品牌冒充
    const brandPatterns = [
      /paypal/i, /amazon/i, /microsoft/i, /google/i, /apple/i,
      /facebook/i, /twitter/i, /linkedin/i, /instagram/i
    ];

    for (const pattern of brandPatterns) {
      if (pattern.test(content) && !this.isLegitimateSource(email.from || '', pattern)) {
        score += 30;
        reasons.push('疑似品牌冒充');
        break;
      }
    }

    return {
      isPhishing: score >= 40,
      score,
      reasons
    };
  }

  /**
   * 恶意链接检查
   */
  private async checkMaliciousLinks(email: Email): Promise<{
    isMalicious: boolean;
    score: number;
    reasons: string[];
  }> {
    let score = 0;
    const reasons: string[] = [];

    // 提取邮件中的链接
    const links = this.extractLinks(email.body || '');
    
    for (const link of links) {
      const linkCheck = await this.checkSingleLink(link);
      
      if (linkCheck.isMalicious) {
        score += 50;
        reasons.push(`恶意链接检测: ${link} (${linkCheck.category})`);
      }

      // 检查短链接
      if (this.isShortUrl(link)) {
        score += 10;
        reasons.push('包含短链接');
      }

      // 检查可疑域名
      if (this.isSuspiciousDomain(link)) {
        score += 25;
        reasons.push('包含可疑域名');
      }
    }

    return {
      isMalicious: score >= 40,
      score,
      reasons
    };
  }

  /**
   * 附件安全检查
   */
  private async checkAttachments(attachments: any[]): Promise<{
    hasVirus: boolean;
    score: number;
    reasons: string[];
  }> {
    let score = 0;
    const reasons: string[] = [];
    let hasVirus = false;

    for (const attachment of attachments) {
      const filename = attachment.filename || '';
      const fileExt = this.getFileExtension(filename);

      // 检查恶意文件类型
      if (this.maliciousFileTypes.includes(fileExt)) {
        score += 60;
        hasVirus = true;
        reasons.push(`危险文件类型: ${filename}`);
      }

      // 检查可疑文件类型
      if (this.suspiciousFileTypes.includes(fileExt)) {
        score += 20;
        reasons.push(`可疑文件类型: ${filename}`);
      }

      // 检查双重扩展名
      if (this.hasDoubleExtension(filename)) {
        score += 30;
        reasons.push(`双重扩展名: ${filename}`);
      }

      // 检查文件大小异常
      if (attachment.size && attachment.size > 50 * 1024 * 1024) { // 50MB
        score += 15;
        reasons.push(`文件过大: ${filename}`);
      }

      // 模拟病毒扫描（实际应用中应集成真实的反病毒引擎）
      const virusCheck = await this.simulateVirusScan(attachment);
      if (virusCheck.hasVirus) {
        score += 80;
        hasVirus = true;
        reasons.push(`病毒检测: ${filename} - ${virusCheck.virusName}`);
      }
    }

    return {
      hasVirus,
      score,
      reasons
    };
  }

  /**
   * 确定安全动作
   */
  private determineSecurityActions(result: SecurityCheckResult): SecurityAction[] {
    const actions: SecurityAction[] = [];

    if (result.riskScore >= 80) {
      actions.push({
        type: 'block',
        reason: '高风险邮件，建议阻止',
        confidence: 0.9
      });
    } else if (result.riskScore >= 60) {
      actions.push({
        type: 'quarantine',
        reason: '中等风险邮件，建议隔离',
        confidence: 0.7
      });
    } else if (result.riskScore >= 30) {
      actions.push({
        type: 'flag',
        reason: '低风险邮件，建议标记',
        confidence: 0.5
      });
    } else {
      actions.push({
        type: 'allow',
        reason: '安全邮件，允许通过',
        confidence: 0.8
      });
    }

    return actions;
  }

  // 辅助方法
  private async checkSenderReputation(sender: string): Promise<{
    isBlacklisted: boolean;
    reputation: number;
  }> {
    // 模拟发件人信誉检查
    const domain = sender.split('@')[1];
    const isBlacklisted = this.knownMaliciousDomains.includes(domain);
    
    return {
      isBlacklisted,
      reputation: isBlacklisted ? 0 : 80
    };
  }

  private async checkEmailAuthentication(email: Email): Promise<{
    spfPass: boolean;
    dkimPass: boolean;
    dmarcPass: boolean;
  }> {
    // 模拟邮件认证检查
    // 实际应用中应该检查邮件头中的认证结果
    return {
      spfPass: Math.random() > 0.2, // 80%通过率
      dkimPass: Math.random() > 0.3, // 70%通过率
      dmarcPass: Math.random() > 0.4  // 60%通过率
    };
  }

  private async checkSpoofedSender(email: Email): Promise<boolean> {
    // 检查发件人是否被伪造
    const fromDomain = (email.from || '').split('@')[1];
    const replyToDomain = (email.replyTo || '').split('@')[1];
    
    return fromDomain !== replyToDomain && replyToDomain !== '';
  }

  private isLegitimateSource(sender: string, brandPattern: RegExp): boolean {
    // 检查是否来自合法的品牌域名
    const domain = sender.split('@')[1];
    const brandName = brandPattern.source.replace(/[^a-zA-Z]/g, '');
    
    return domain.includes(brandName);
  }

  private extractLinks(content: string): string[] {
    const urlRegex = /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/g;
    return content.match(urlRegex) || [];
  }

  private async checkSingleLink(url: string): Promise<LinkCheckResult> {
    // 模拟链接安全检查
    const domain = new URL(url).hostname;
    const isMalicious = this.knownMaliciousDomains.includes(domain);
    
    return {
      url,
      isMalicious,
      category: isMalicious ? 'malware' : 'safe',
      confidence: isMalicious ? 0.9 : 0.1
    };
  }

  private isShortUrl(url: string): boolean {
    const shortUrlDomains = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly'];
    const domain = new URL(url).hostname;
    return shortUrlDomains.some(shortDomain => domain.includes(shortDomain));
  }

  private isSuspiciousDomain(url: string): boolean {
    const domain = new URL(url).hostname;
    
    // 检查域名特征
    const suspiciousPatterns = [
      /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/, // IP地址
      /[a-z]{20,}/, // 过长的随机字符串
      /\d{5,}/, // 过多数字
      /-{2,}/, // 多个连字符
    ];

    return suspiciousPatterns.some(pattern => pattern.test(domain));
  }

  private getFileExtension(filename: string): string {
    return filename.toLowerCase().substring(filename.lastIndexOf('.'));
  }

  private hasDoubleExtension(filename: string): boolean {
    const parts = filename.toLowerCase().split('.');
    return parts.length > 2;
  }

  private async simulateVirusScan(attachment: any): Promise<{
    hasVirus: boolean;
    virusName?: string;
  }> {
    // 模拟病毒扫描
    // 实际应用中应该集成ClamAV或其他反病毒引擎
    const hasVirus = Math.random() < 0.05; // 5%概率检测到病毒
    
    return {
      hasVirus,
      virusName: hasVirus ? 'Trojan.Generic.Suspicious' : undefined
    };
  }

  /**
   * 获取安全统计信息
   */
  async getSecurityStats(teamId: string, period: 'day' | 'week' | 'month' = 'month'): Promise<{
    totalEmails: number;
    blockedEmails: number;
    quarantinedEmails: number;
    flaggedEmails: number;
    spamDetected: number;
    phishingDetected: number;
    malwareDetected: number;
    virusDetected: number;
  }> {
    // 模拟安全统计数据
    // 实际应用中应该从数据库查询
    const totalEmails = Math.floor(Math.random() * 1000) + 500;
    const blockedEmails = Math.floor(totalEmails * 0.05);
    const quarantinedEmails = Math.floor(totalEmails * 0.03);
    const flaggedEmails = Math.floor(totalEmails * 0.08);
    
    return {
      totalEmails,
      blockedEmails,
      quarantinedEmails,
      flaggedEmails,
      spamDetected: Math.floor(totalEmails * 0.12),
      phishingDetected: Math.floor(totalEmails * 0.02),
      malwareDetected: Math.floor(totalEmails * 0.01),
      virusDetected: Math.floor(totalEmails * 0.005)
    };
  }
}

// 导出全局实例
export const emailSecurityService = new EmailSecurityService();