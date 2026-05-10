import { PageViewer } from "@/components/PageViewer";
import { PageViewWithHeader } from "@/components/PageViewWithHeader";
import { RichTextContentServer } from "@/components/rich-text-editor/rich-text-content-server";
import { loadDocument } from "@/features/tiptap/actions/load-document.action";
import { loadPageHighlights } from "@/features/tiptap/actions/page-highlights.action";
import { getTenantFromDomain } from "@/lib/tenant-context";

type PageViewProps = {
  searchParams: Promise<{ id?: string }>;
};

export default async function PageView({ searchParams }: PageViewProps) {
  const params = await searchParams;
  const pageIdParam = params?.id;

  if (!pageIdParam) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center p-8 text-center">
        <p className="text-muted-foreground mb-2">No page specified.</p>
        <p className="text-muted-foreground text-sm">
          Use <code className="rounded bg-slate-100 px-1.5 py-0.5">/pageview?id=pageId</code> to
          view a page.
        </p>
      </div>
    );
  }

  const pageId = parseInt(pageIdParam, 10);
  if (Number.isNaN(pageId)) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center p-8 text-center">
        <p className="text-destructive mb-2">Invalid page ID.</p>
      </div>
    );
  }

  const result = await loadDocument({ pageId });
  const tenant = await getTenantFromDomain();

  if (!result.success) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center p-8 text-center">
        <p className="text-destructive mb-2">Failed to load page</p>
        <p className="text-muted-foreground text-sm">{result.error}</p>
      </div>
    );
  }

  const highlightsResult = await loadPageHighlights({ pageId });
  const highlights =
    highlightsResult.success && highlightsResult.highlights.length > 0
      ? highlightsResult.highlights
      : undefined;

  const hasHighlights = highlights && highlights.length > 0;

  return (
    <PageViewWithHeader
      pageId={pageId}
      content={result.content}
      metadata={result.metadata}
      highlights={highlights}
      schoolName={tenant?.name || "Prepdha"}
      logoUrl={tenant?.logo_data_url ?? null}
    >
      {hasHighlights ? (
        <PageViewer
          content={result.content}
          highlights={highlights}
          pageId={pageId}
          pageOrder={result.page_order}
        />
      ) : (
        <article data-testid="page-viewer" className="prose prose-slate max-w-none">
          <RichTextContentServer
            content={result.content}
            pageId={pageId}
            pageOrder={result.page_order}
            onDeleteSuccess={undefined}
          />
        </article>
      )}
    </PageViewWithHeader>
  );
}
