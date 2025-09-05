import { randomBytes, scrypt, timingSafeEqual } from 'crypto'
import { promisify } from 'util'

const scryptAsync = promisify(scrypt)

/**
 * 生成随机盐值
 */
export function generateSalt(): string {
  return randomBytes(32).toString('hex')
}

/**
 * 哈希密码
 */
export async function hashPassword(password: string, salt?: string): Promise<{ hash: string; salt: string }> {
  const saltToUse = salt || generateSalt()
  const derivedKey = (await scryptAsync(password, saltToUse, 64)) as Buffer
  const hash = derivedKey.toString('hex')
  
  return {
    hash,
    salt: saltToUse
  }
}

/**
 * 验证密码
 */
export async function verifyPassword(password: string, hash: string, salt: string): Promise<boolean> {
  try {
    const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer
    const hashBuffer = Buffer.from(hash, 'hex')
    
    return timingSafeEqual(derivedKey, hashBuffer)
  } catch (error) {
    return false
  }
}

/**
 * 生成随机密码
 */
export function generateRandomPassword(length: number = 12): string {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
  let password = ''
  
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * charset.length)
    password += charset[randomIndex]
  }
  
  return password
}

/**
 * 验证密码强度
 */
export function validatePasswordStrength(password: string): {
  isValid: boolean
  errors: string[]
  score: number
} {
  const errors: string[] = []
  let score = 0

  // 长度检查
  if (password.length < 8) {
    errors.push('密码长度至少8位')
  } else {
    score += 1
  }

  // 包含小写字母
  if (!/[a-z]/.test(password)) {
    errors.push('密码必须包含小写字母')
  } else {
    score += 1
  }

  // 包含大写字母
  if (!/[A-Z]/.test(password)) {
    errors.push('密码必须包含大写字母')
  } else {
    score += 1
  }

  // 包含数字
  if (!/\d/.test(password)) {
    errors.push('密码必须包含数字')
  } else {
    score += 1
  }

  // 包含特殊字符
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('密码必须包含特殊字符')
  } else {
    score += 1
  }

  return {
    isValid: errors.length === 0,
    errors,
    score
  }
}

/**
 * 生成邮箱密码（符合邮箱服务器要求）
 */
export function generateMailboxPassword(): string {
  // 生成符合大多数邮箱服务器要求的密码
  const lowercase = 'abcdefghijklmnopqrstuvwxyz'
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const numbers = '0123456789'
  const symbols = '!@#$%^&*'
  
  let password = ''
  
  // 确保包含每种类型的字符
  password += lowercase[Math.floor(Math.random() * lowercase.length)]
  password += uppercase[Math.floor(Math.random() * uppercase.length)]
  password += numbers[Math.floor(Math.random() * numbers.length)]
  password += symbols[Math.floor(Math.random() * symbols.length)]
  
  // 填充剩余长度
  const allChars = lowercase + uppercase + numbers + symbols
  for (let i = password.length; i < 12; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)]
  }
  
  // 打乱密码字符顺序
  return password.split('').sort(() => Math.random() - 0.5).join('')
}