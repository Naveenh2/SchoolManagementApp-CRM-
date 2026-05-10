"use client";

import { cn } from "@/lib/utils";
import type { ContentHeaderProps } from "@/types/content-header.types";
import { BrandLogo } from "./BrandLogo";
import { HeaderPrimaryActions } from "./HeaderPrimaryActions";
import { HeaderSearch } from "./HeaderSearch";
import { HeaderSecondaryContent } from "./HeaderSecondaryContent";
import { HeaderUserMenu } from "./HeaderUserMenu";

export type { ContentHeaderProps } from "@/types/content-header.types";

export function ContentHeader({
  xp = 0,
  progressPercent,
  contentXp,
  breadcrumbs = [],
  title,
  needsAttention = false,
  progressValue,
  isFavorite = false,
  onBack,
  onSearch,
  onFavoriteToggle,
  onRefresh,
  userInitials = "U",
  logoHref = "/",
  className,
  schoolName = "Prepdha",
  logoUrl,
}: ContentHeaderProps): React.ReactElement {
  return (
    <header
      className={cn("sticky top-0 z-40 bg-background border-b border-grey-300", className)}
      data-testid="content-header"
    >
      <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLogo logoHref={logoHref} schoolName={schoolName} logoUrl={logoUrl} />

        <HeaderSearch onSearch={onSearch} />

        <div className="flex items-center gap-2 sm:gap-3">
          <HeaderPrimaryActions
            xp={xp}
            progressPercent={progressPercent}
            onRefresh={onRefresh}
          />
          <HeaderUserMenu userInitials={userInitials} />
        </div>
      </div>

      <HeaderSecondaryContent
        breadcrumbs={breadcrumbs}
        title={title}
        needsAttention={needsAttention}
        progressValue={progressValue}
        contentXp={contentXp}
        isFavorite={isFavorite}
        onBack={onBack}
        onFavoriteToggle={onFavoriteToggle}
      />
    </header>
  );
}
