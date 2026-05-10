import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { loginService } from "@/features/auth/services/login.service"
import { logger } from "@/lib/logger"
import type { Role } from "@prisma/client"
import { verifyTotpToken } from "@/lib/totp"

const authConfig = {
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        schoolKeyword: { label: "School Keyword", type: "text" },
        loginId: { label: "Login ID", type: "text" },
        password: { label: "Password", type: "password" },
        userId: { label: "User ID", type: "text" },
        twoFactorCode: { label: "2FA Code", type: "text" },
      },
      async authorize(credentials) {
        logger.debug({ credentials }, '[AUTH DEBUG] Credentials received')

        // 2FA mode
        if (credentials?.twoFactorCode && credentials?.userId) {
          const userId = Number(credentials.userId)
          if (isNaN(userId)) return null

          const { prisma } = await import("@/lib/prisma")
          const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
              id: true,
              school_id: true,
              role: true,
              must_change_password: true,
              is_active: true,
              totp_secret: true,
              totp_enabled: true,
              school: { select: { is_active: true } },
            },
          })

          if (
            !user ||
            !user.is_active ||
            !user.school?.is_active ||
            !user.totp_enabled ||
            !user.totp_secret
          ) {
            logger.warn(`[2FA] Verify attempt failed for userId ${userId}`)
            return null
          }

          const valid = verifyTotpToken(String(credentials.twoFactorCode), user.totp_secret)
          if (!valid) {
            logger.warn(`[2FA] Invalid TOTP code for userId ${userId}`)
            return null
          }

          logger.info(`[2FA] TOTP verified for userId ${userId}`)
          return {
            id: String(user.id),
            name: null,
            email: null,
            userId: user.id,
            schoolId: user.school_id,
            role: user.role as Role,
            mustChangePassword: user.must_change_password,
            twoFactorPending: false,
          }
        }

        // Normal login
        if (!credentials?.schoolKeyword || !credentials?.loginId || !credentials?.password) {
          return null
        }

        logger.info(`[AUTH] Login Attempt: User ${credentials.loginId} at school ${String(credentials.schoolKeyword)}`)

        const result = await loginService({
          schoolKeyword: String(credentials.schoolKeyword),
          loginId: String(credentials.loginId),
          password: String(credentials.password),
        })

        if (!result.success || !result.tokenPayload) {
          return null
        }

        const { userId, schoolId, role } = result.tokenPayload

        return {
          id: String(userId),
          name: null,
          email: null,
          userId,
          schoolId,
          role: role as Role,
          mustChangePassword: result.mustChangePassword,
          twoFactorPending: result.twoFactorPending ?? false,
        }
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }: { token: any; user: any }) {
      const REFRESH_INTERVAL_MINUTES = Number(process.env.AUTH_REFRESH_INTERVAL_MINUTES) || 15

      if (user && "userId" in user) {
        token.userId = user.userId as number
        token.schoolId = user.schoolId as number
        token.role = user.role as Role
        token.mustChangePassword = user.mustChangePassword as boolean
        token.twoFactorPending = (user.twoFactorPending as boolean) ?? false
        token.accessTokenExpires = Date.now() + REFRESH_INTERVAL_MINUTES * 60 * 1000
        return token
      }

      if (Date.now() < (token.accessTokenExpires as number)) {
        return token
      }

      if (token.twoFactorPending) {
        return token
      }

      try {
        const { prisma } = await import("@/lib/prisma")

        const dbUser = await prisma.user.findUnique({
          where: { id: token.userId as number },
          select: {
            is_active: true,
            role: true,
            must_change_password: true,
            school: {
              select: {
                is_active: true
              }
            }
          }
        })

        if (!dbUser || !dbUser.is_active || !dbUser.school || !dbUser.school.is_active) {
          logger.warn(`[AUTH] Token Refresh Failed: User ${token.userId} or their School is no longer active.`)
          return { ...token, error: "RefreshAccessTokenError" as const }
        }

        const refreshedToken = {
          ...token,
          role: dbUser.role as Role,
          mustChangePassword: dbUser.must_change_password,
          accessTokenExpires: Date.now() + REFRESH_INTERVAL_MINUTES * 60 * 1000,
        }
        
        return refreshedToken
      } catch (error) {
        logger.error(`[AUTH] Token Refresh Mechanism Exception: ${error}`)
        return { ...token, error: "RefreshAccessTokenError" as const }
      }
    },
    session({ session, token }: { session: any; token: any }) {
      if (session.user && "userId" in token) {
        session.user.id = token.sub ?? ""
        session.user.userId = token.userId as number
        session.user.schoolId = token.schoolId as number
        session.user.role = token.role as Role
        session.user.mustChangePassword = token.mustChangePassword as boolean
        session.user.twoFactorPending = (token.twoFactorPending as boolean) ?? false

        if (token.error) {
          session.error = token.error as "RefreshAccessTokenError"
        }
      }
      return session
    },
    redirect({ url, baseUrl }: { url: string; baseUrl: string }) {
      if (url.startsWith("/")) {
        return `${baseUrl}${url}`
      }
      try {
        if (new URL(url).origin === baseUrl) {
          return url
        }
      } catch (err) {
        logger.error(`[AUTH] Redirect Error: ${err}`)
      }
      return baseUrl
    },
  },
  session: {
    strategy: "jwt" as const,
    maxAge: 60 * 60 * 24 * 30,
    updateAge: 60 * 60,
  },
  trustHost: process.env.AUTH_TRUST_HOST === "true" || process.env.NODE_ENV === "production",
}

export const { handlers, signIn, signOut, auth } = NextAuth(authConfig)

