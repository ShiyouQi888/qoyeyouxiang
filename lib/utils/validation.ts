import { z } from 'zod'

// 邮箱验证
export const emailSchema = z.string().email('请输入有效的邮箱地址')

// 密码验证
export const passwordSchema = z.string()
  .min(8, '密码长度至少8位')
  .regex(/[a-z]/, '密码必须包含小写字母')
  .regex(/[A-Z]/, '密码必须包含大写字母')
  .regex(/\d/, '密码必须包含数字')
  .regex(/[!@#$%^&*(),.?":{}|<>]/, '密码必须包含特殊字符')

// 域名验证
export const domainSchema = z.string()
  .min(1, '域名不能为空')
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}$/, '请输入有效的域名')

// 邮箱地址验证（包含域名）
export const mailboxEmailSchema = z.string()
  .email('请输入有效的邮箱地址')
  .refine((email) => {
    const domain = email.split('@')[1]
    return domain && domain.length > 0
  }, '邮箱地址必须包含有效域名')

// 邮箱创建验证
export const createMailboxSchema = z.object({
  email: mailboxEmailSchema,
  password: passwordSchema.optional(),
  domain: domainSchema,
  quota: z.number().min(1, '邮箱容量至少1MB').max(10240, '邮箱容量不能超过10GB').optional(),
  enabled: z.boolean().optional().default(true),
})

// 邮箱更新验证
export const updateMailboxSchema = z.object({
  email: mailboxEmailSchema.optional(),
  password: passwordSchema.optional(),
  domain: domainSchema.optional(),
  quota: z.number().min(1, '邮箱容量至少1MB').max(10240, '邮箱容量不能超过10GB').optional(),
  enabled: z.boolean().optional(),
})

// 密码重置验证
export const resetPasswordSchema = z.object({
  password: passwordSchema,
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: '两次输入的密码不一致',
  path: ['confirmPassword'],
})

// 邮件发送验证
export const sendEmailSchema = z.object({
  to: z.array(emailSchema).min(1, '至少需要一个收件人'),
  cc: z.array(emailSchema).optional(),
  bcc: z.array(emailSchema).optional(),
  subject: z.string().min(1, '邮件主题不能为空').max(200, '邮件主题不能超过200字符'),
  body: z.string().min(1, '邮件内容不能为空'),
  attachments: z.array(z.object({
    filename: z.string(),
    content: z.string(),
    contentType: z.string().optional(),
  })).optional(),
})

// 邮件搜索验证
export const searchEmailSchema = z.object({
  query: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  subject: z.string().optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  hasAttachment: z.boolean().optional(),
  isRead: z.boolean().optional(),
  folder: z.string().optional(),
  limit: z.number().min(1).max(100).optional().default(20),
  offset: z.number().min(0).optional().default(0),
})

// 分页验证
export const paginationSchema = z.object({
  page: z.number().min(1).optional().default(1),
  limit: z.number().min(1).max(100).optional().default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
})

// ID验证
export const idSchema = z.string().min(1, 'ID不能为空')

// 用户注册验证
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
  name: z.string().min(1, '姓名不能为空').max(50, '姓名不能超过50字符'),
}).refine((data) => data.password === data.confirmPassword, {
  message: '两次输入的密码不一致',
  path: ['confirmPassword'],
})

// 用户登录验证
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, '密码不能为空'),
})

// 域名配置验证
export const domainConfigSchema = z.object({
  domain: domainSchema,
  smtpHost: z.string().min(1, 'SMTP服务器地址不能为空'),
  smtpPort: z.number().min(1).max(65535, '端口号必须在1-65535之间'),
  smtpSecure: z.boolean().optional().default(true),
  imapHost: z.string().min(1, 'IMAP服务器地址不能为空'),
  imapPort: z.number().min(1).max(65535, '端口号必须在1-65535之间'),
  imapSecure: z.boolean().optional().default(true),
  maxQuota: z.number().min(1, '最大容量至少1MB').max(102400, '最大容量不能超过100GB').optional(),
})

// 验证函数
export function validateEmail(email: string): boolean {
  try {
    emailSchema.parse(email)
    return true
  } catch {
    return false
  }
}

export function validatePassword(password: string): boolean {
  try {
    passwordSchema.parse(password)
    return true
  } catch {
    return false
  }
}

export function validateDomain(domain: string): boolean {
  try {
    domainSchema.parse(domain)
    return true
  } catch {
    return false
  }
}

// 获取验证错误信息
export function getValidationErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {}
  
  error.errors.forEach((err) => {
    const path = err.path.join('.')
    errors[path] = err.message
  })
  
  return errors
}

// 安全验证：检查是否为恶意输入
export function sanitizeInput(input: string): string {
  return input
    .replace(/<script[^>]*>.*?<\/script>/gi, '') // 移除script标签
    .replace(/<[^>]*>/g, '') // 移除HTML标签
    .trim()
}

// 验证文件类型
export function validateFileType(filename: string, allowedTypes: string[]): boolean {
  const extension = filename.split('.').pop()?.toLowerCase()
  return extension ? allowedTypes.includes(extension) : false
}

// 验证文件大小
export function validateFileSize(size: number, maxSize: number): boolean {
  return size <= maxSize
}