import type { Role } from "@prisma/client";

/**
 * Path prefixes that require a specific role. First matching prefix wins.
 * Used by middleware for role-based route protection.
 */
export const ROLE_ROUTE_PREFIXES: { prefix: string; roles: Role[] }[] = [
  { prefix: "/student", roles: ["student"] },
  { prefix: "/teacher", roles: ["teacher"] },
  { prefix: "/principal", roles: ["principal"] },
  { prefix: "/admin", roles: ["admin"] },
  // More specific than /superadmin — school CRUD is superadmin-only
  { prefix: "/superadmin/schoolManagement", roles: ["superadmin"] },
  { prefix: "/superadmin/contentAdmins", roles: ["superadmin"] },
  { prefix: "/superadmin", roles: ["superadmin", "content_admin"] },
];

/** Default path to redirect each role to (e.g. after login or from home). */
export const ROLE_DEFAULT_PATH: Record<Role, string> = {
  student: "/student",
  teacher: "/teacher",
  principal: "/principal",
  admin: "/admin",
  superadmin: "/superadmin",
  content_admin: "/superadmin",
};

/** Paths that are always allowed (no auth required). */
export const PUBLIC_PATHS = [
  "/login",
  "/unauthorized",
  "/change-password",
  "/verify-2fa",
  "/forgot-password",
] as const;

/** Auth callback and API routes - allow through; NextAuth handles its own routes. */
export const AUTH_PATH_PREFIXES = ["/auth", "/api/auth"];

export function getRequiredRoleForPath(pathname: string): Role[] | null {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  for (const { prefix, roles } of ROLE_ROUTE_PREFIXES) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) {
      return roles;
    }
  }
  return null;
}

export function isPublicPath(pathname: string): boolean {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (PUBLIC_PATHS.some((p) => normalized === p || normalized.startsWith(`${p}/`))) {
    return true;
  }
  if (AUTH_PATH_PREFIXES.some((p) => normalized.startsWith(p))) {
    return true;
  }
  return false;
}
