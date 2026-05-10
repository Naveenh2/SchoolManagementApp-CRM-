"use client";

import { useRouter } from "next/navigation";

import { ContentHeader } from "@/components/ContentHeader";
import { PageViewer } from "@/components/PageViewer";
import type { TextbookPageMetadata, UserHighlight } from "@/types/rich-text.types";
import type { JSONContent } from "@tiptap/react";

type PageViewWithHeaderProps = {
  pageId: number;
  content: JSONContent;
  metadata?: TextbookPageMetadata | null;
  highlights?: UserHighlight[];
  schoolName?: string;
  logoUrl?: string | null;
  /** When provided, renders this instead of PageViewer (e.g. RichTextContentServer for SSR) */
  children?: React.ReactNode;
};

export function PageViewWithHeader({
  pageId,
  content,
  metadata,
  highlights,
  schoolName = "Prepdha",
  logoUrl,
  children,
}: PageViewWithHeaderProps) {
  const router = useRouter();

  const breadcrumbs =
    metadata?.subject && metadata?.chapter
      ? [metadata.subject, metadata.chapter]
      : metadata?.subject
        ? [metadata.subject]
        : [];

  return (
    <div className="min-h-screen">
      <ContentHeader
        xp={1240}
        progressPercent={80}
        contentXp={54}
        breadcrumbs={breadcrumbs}
        title={metadata?.title ?? undefined}
        needsAttention
        progressValue={65}
        isFavorite={false}
        onBack={() => router.back()}
        userInitials="JD"
        schoolName={schoolName}
        logoUrl={logoUrl}
      />
      <div className="mx-auto max-w-3xl p-8">
        {children ?? (
          <PageViewer
            key={pageId}
            content={content}
            highlights={highlights}
            pageId={pageId}
          />
        )}
      </div>
    </div>
  );
}
