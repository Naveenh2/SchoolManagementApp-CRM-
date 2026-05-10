"use client";

import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";
import type { ContentHeaderBrandProps } from "@/types/content-header.types";

type BrandLogoProps = ContentHeaderBrandProps & {
  className?: string;
};

export function BrandLogo({
  logoHref = "/",
  schoolName = "Prepdha",
  logoUrl,
  className,
}: BrandLogoProps): React.ReactElement {
  return (
    <Link
      href={logoHref}
      className={cn(
        "flex items-center gap-2 text-foreground no-underline hover:opacity-90 transition-opacity",
        className,
      )}
      aria-label={`${schoolName} Home`}
    >
      {logoUrl ? (
        /* White-label school: show their logo thumbnail + school name */
        <>
          <img
            src={logoUrl}
            alt={schoolName}
            className="size-8 shrink-0 rounded-full object-contain hidden sm:block"
          />
          <span className="font-semibold text-base">{schoolName}</span>
        </>
      ) : schoolName === "Prepdha" ? (
        /* Prepdha platform default: show the full Prepdha logo PNG */
        <Image
          src="/prepdha-logo.png"
          width={100}
          height={30}
          alt="Prepdha"
          className="object-contain h-7 w-auto shrink-0"
        />
      ) : (
        <span className="font-semibold text-base">{schoolName}</span>
      )}
    </Link>
  );
}
