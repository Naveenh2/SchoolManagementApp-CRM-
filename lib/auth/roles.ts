import { Role } from "@prisma/client";

/**
 * Roles that use the /superadmin dashboard and platform-wide content tools.
 * School management routes remain superadmin-only.
 */
export function isPlatformContentAdminRole(role: Role): boolean {
  return role === Role.superadmin || role === Role.content_admin;
}

export function canAccessSchoolManagement(role: Role): boolean {
  return role === Role.superadmin;
}
