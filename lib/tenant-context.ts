import { headers } from "next/headers";
import { logger } from "@/lib/logger";
import { getSchoolByCustomDomain } from "./schoolManagement/data";

export async function getTenantFromDomain() {
  const headersList = await headers();

  const hostHeader =
    headersList.get("x-forwarded-host") ||
    headersList.get("host") ||
    "";

  // Safely extract the first domain if there are multiple forwarded hosts
  const domain = hostHeader.split(",")[0].trim().split(":")[0].toLowerCase();

  // Domains that represent the main platform
  // const platformDomains = [
  //   "localhost",
  //   "127.0.0.1",
  //   "prepdha.com",
  //   "app.prepdha.com",
  // ];

  if (!domain) {
    return null;
  }

  const school = await getSchoolByCustomDomain(domain);

  // Prevent inactive schools from resolving
  if (!school || !school.is_active) {
    return null;
  }

  return {
    id: school.id,
    keyword: school.keyword,
    name: school.name,
    logo_data_url: school.logo_data_url,
    favicon_url: school.favicon_url,
  };
}

export async function getTenantKeyword() {
  const tenant = await getTenantFromDomain();

  if (process.env.NODE_ENV !== "production") {
    logger.info({ tenant }, "Tenant resolved from domain");
  }

  return tenant?.keyword ?? null;
}