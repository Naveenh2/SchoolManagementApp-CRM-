import { NextRequest, NextResponse } from "next/server";
import { loginService } from "@/features/auth/services/login.service";
import { logger } from "@/lib/logger";
import jwt from 'jsonwebtoken';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { schoolKeyword, loginId, password } = body;

    if (!schoolKeyword || !loginId || !password) {
      return NextResponse.json(
        { ok: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    const result = await loginService({
      schoolKeyword,
      loginId,
      password,
    });

    if (!result.success) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: 401 }
      );
    }

    // For mobile, we need to create a session
    // Since NextAuth is used, we can use signIn programmatically
    // But signIn is for client-side. For server-side, we can create a session manually or use JWT

    // For simplicity, return the user data and let mobile handle it
    // But to integrate with NextAuth, perhaps return a token

    // Actually, let's modify to use NextAuth session
    // But since this is API, we'll return the user data and a session token

    const safeRole = result.tokenPayload.role || 'unknown';
    logger.info(`[LOGIN API] Returning user with role: ${safeRole}`);

    const user = {
      id: result.tokenPayload.userId.toString(),
      userId: result.tokenPayload.userId,
      schoolId: result.tokenPayload.schoolId,
      role: safeRole,
      mustChangePassword: result.mustChangePassword,
      twoFactorPending: result.twoFactorPending || false,
    };

    const payload = {
      sub: String(result.tokenPayload.userId),
      userId: result.tokenPayload.userId,
      schoolId: result.tokenPayload.schoolId,
      role: safeRole,
      mustChangePassword: result.mustChangePassword,
      twoFactorPending: result.twoFactorPending || false,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 30),
    };

    const secret = process.env.AUTH_SECRET!;
    if (!secret) {
      return NextResponse.json({ ok: false, error: 'Server config error' }, { status: 500 });
    }

    const token = jwt.sign(payload, secret);

    return NextResponse.json({
      ok: true,
      user,
      token,
    });



  } catch (error) {
    logger.error({ err: error }, "Login API error");
    return NextResponse.json(
      { ok: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}