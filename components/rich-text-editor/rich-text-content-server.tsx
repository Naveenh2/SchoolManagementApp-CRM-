import Link from "next/link";
import { Pencil } from "lucide-react";

import "katex/dist/katex.min.css";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DeletePageDialog } from "./DeletePageDialog";
import { richTextJsonToHtml } from "@/lib/rich-text/server-render";

export type RichTextContentServerProps = {
  content: unknown;
  pageId: number;
  pageOrder?: number;
  className?: string;
  /** Called after successful page delete; use to refresh or navigate */
  onDeleteSuccess?: () => void;
};

/**
 * Server Component: Renders TipTap JSON as HTML using generateHTML.
 * Use when you have content on the server and don't need highlights.
 * For highlight-enabled views, use RichTextContent (client) instead.
 */
export function RichTextContentServer({
  pageId,
  pageOrder,
  content,
  className,
  onDeleteSuccess,
}: RichTextContentServerProps) {
  const html = richTextJsonToHtml(content);

  return (
    <div className={cn("relative", className)}>
      <div className="rounded-3xl border-2 border-b-6 border-border bg-card/50 px-4 py-3 transition-colors">
        <div className="flex flex-row justify-between">
          <Badge
            variant="outline"
            className="rounded-2xl border-0 bg-primary px-3 py-1 text-primary-foreground mb-4"
          >
            <span className="mr-2 size-1.5 shrink-0 rounded-full bg-primary-foreground" />
            Part {pageOrder}
          </Badge>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="gap-1.5 font-medium" asChild>
              <Link href={`/editor?pageId=${pageId}`}>
                <Pencil className="size-4" />
              </Link>
            </Button>
            <DeletePageDialog pageId={pageId} onDeleteSuccess={onDeleteSuccess} />
          </div>
        </div>
        <div
          className="prose prose-slate max-w-none focus:outline-none rounded-md border-0 bg-transparent py-0 px-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_img]:rounded-md [&_img]:border [&_img]:border-border"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </div>
  );
}
