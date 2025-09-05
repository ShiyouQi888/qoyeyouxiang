import { NextAuthOptions } from "next-auth"
import { getServerSession } from "next-auth/next"
import CredentialsProvider from "next-auth/providers/credentials"
import { z } from "zod"

// 认证配置
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        // 这里应该验证用户凭据
        // 暂时返回一个模拟用户
        return {
          id: "1",
          email: credentials.email,
          name: "User",
        }
      }
    })
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/signin",
  },
}

// 获取服务器端会话
export function getServerAuthSession() {
  return getServerSession(authOptions)
}

// 验证用户是否已认证
export async function requireAuth() {
  const session = await getServerAuthSession()
  if (!session) {
    throw new Error("Unauthorized")
  }
  return session
}

// 验证用户权限
export async function requirePermission(permission: string) {
  const session = await requireAuth()
  // 这里应该检查用户权限
  // 暂时返回 true
  return true
}

// Zod 验证模式
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
})

export const resetPasswordSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Password must be at least 6 characters"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
})