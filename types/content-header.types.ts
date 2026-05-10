/**
 * Interface Segregation: ContentHeader props split by concern.
 * Clients can pass only the props they need.
 */

export type ContentHeaderBrandProps = {
  logoHref?: string;
  schoolName?: string;
  logoUrl?: string | null;
};

export type ContentHeaderSearchProps = {
  onSearch?: (query: string) => void;
};

export type ContentHeaderUserProps = {
  userInitials?: string;
};

export type ContentHeaderContentProps = {
  breadcrumbs?: string[];
  title?: string;
  needsAttention?: boolean;
  progressValue?: number;
  contentXp?: number;
  isFavorite?: boolean;
  onBack?: () => void;
  onFavoriteToggle?: () => void;
};

export type ContentHeaderPrimaryProps = {
  xp?: number;
  progressPercent?: number;
  onRefresh?: () => void;
};

export type ContentHeaderProps = ContentHeaderBrandProps &
  ContentHeaderSearchProps &
  ContentHeaderUserProps &
  ContentHeaderContentProps &
  ContentHeaderPrimaryProps & {
    className?: string;
  };
