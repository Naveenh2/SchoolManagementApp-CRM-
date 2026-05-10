import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { getRequiredRoleForPath, isPublicPath } from "@/lib/auth";

// Pages a "2FA pending" superadmin session is allowed to visit
const TOTP_ALLOWED_PATHS = ["/verify-2fa", "/logout", "/change-password"];

export default auth((req) => {
  const pathname = req.nextUrl.pathname;

  // ✅ Handle CORS preflight for mobile/web cross-origin requests
  if (req.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, x-client-key, Accept",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  // Always allow public paths and NextAuth internals
  if (isPublicPath(pathname)) {
    const res = NextResponse.next();
    res.headers.set("Access-Control-Allow-Origin", "*");
    return res;
  }

  // ✅ Allow API routes with valid Bearer tokens (mobile auth)
  if (pathname.startsWith("/api/")) {
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      // Let the route handler verify the JWT token
      const res = NextResponse.next();
      res.headers.set("Access-Control-Allow-Origin", "*");
      return res;
    }
  }

  const token = req.auth?.user;

  // Unauthenticated — redirect to login
  if (!token?.role) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { 
          status: 401,
          headers: { "Access-Control-Allow-Origin": "*" }
        }
      );
    }
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Must-change-password gate (runs before 2FA gate)
  if (token.mustChangePassword) {
    return NextResponse.redirect(new URL("/change-password", req.nextUrl.origin));
  }

  // ── Superadmin 2FA gate ──────────────────────────────────────────
  // If the session is partially authenticated (password ok, TOTP pending),
  // only allow the user to reach /verify-2fa and /logout.
  if ((token as { twoFactorPending?: boolean }).twoFactorPending === true) {
    const allowed = TOTP_ALLOWED_PATHS.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`)
    );
    if (!allowed) {
      return NextResponse.redirect(new URL("/verify-2fa", req.nextUrl.origin));
    }
    const res = NextResponse.next();
    res.headers.set("Access-Control-Allow-Origin", "*");
    return res;
  }

  // ── Role-based route protection ──────────────────────────────────
  const allowedRoles = getRequiredRoleForPath(pathname);
  if (allowedRoles !== null && !allowedRoles.includes(token.role)) {
    return NextResponse.redirect(new URL("/unauthorized", req.nextUrl.origin));
  }

  const res = NextResponse.next();
  res.headers.set("Access-Control-Allow-Origin", "*");
  return res;
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};