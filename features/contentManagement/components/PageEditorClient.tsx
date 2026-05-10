"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, FileText, Eye, Layout } from "lucide-react";
import Link from "next/link";
import { hashTextSync } from "@/lib/hash";

import VersioningRichTextEditor from "@/components/rich-text-editor/VersioningRichTextEditor";
import type { VersionEntry } from "./VersionHistoryPanel";
import { VersionHistoryPanel } from "./VersionHistoryPanel";
import { PublishButton } from "./PublishButton";

export type PageEditorClientPage = {
  id: number;
  topic_id: number;
  page_order: number | null;
  content_json: JSONContent;
  content_html: string | null;
  content_text: string | null;
  content_hash: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  topic: {
    id: number;
    title: string;
    book: {
      id: number;
      title: string;
    };
  };
};

function computeJsonHash(content: JSONContent): string {
  return hashTextSync(JSON.stringify(content));
}

export default function PageEditorClient({
  page,
  history,
  userId,
}: {
  page: PageEditorClientPage;
  history: VersionEntry[];
  userId: number;
}) {
  const [editedJson, setEditedJson] = useState<JSONContent>(page.content_json);
  const [editedText, setEditedText] = useState<string>(page.content_text ?? "");
  const [editedHtml, setEditedHtml] = useState<string>(page.content_html ?? "");
  const [baselineHash, setBaselineHash] = useState<string | null>(
    page.content_hash ?? computeJsonHash(page.content_json),
  );
  const [activeVersionNumber, setActiveVersionNumber] = useState<number | null>(null);

  const loadingVersionRef = useRef(false);

  const isDirty = useMemo(() => {
    const jsonHash = computeJsonHash(editedJson);
    return baselineHash ? jsonHash !== baselineHash : true;
  }, [editedJson, baselineHash]);

  const handleSelectVersion = useCallback(
    (entry: VersionEntry) => {
      loadingVersionRef.current = true;
      setEditedJson(entry.content_json);
      setEditedText(entry.content_text ?? "");
      setEditedHtml(entry.content_html ?? "");
      const newHash = computeJsonHash(entry.content_json);
      setBaselineHash(newHash);
      setActiveVersionNumber(entry.version_number);
    },
    [],
  );

  const handleEditorChange = useCallback(
    (payload: { json: JSONContent; html: string; text: string }) => {
      if (loadingVersionRef.current) {
        // The first `onUpdate` after selecting a version is triggered by TipTap's `setContent`.
        // Sync our local state from TipTap's payload so the editor + React state match.
        const syncedJsonHash = computeJsonHash(payload.json);
        setBaselineHash(syncedJsonHash);
        loadingVersionRef.current = false;
        setEditedJson(payload.json);
        setEditedHtml(payload.html);
        setEditedText(payload.text);
        return;
      }

      const currentBaseline = baselineHash ?? computeJsonHash(page.content_json);
      const nextHash = computeJsonHash(payload.json);
      if (nextHash !== currentBaseline) {
        setActiveVersionNumber(null);
      }

      setEditedJson(payload.json);
      setEditedHtml(payload.html);
      setEditedText(payload.text);
    },
    [baselineHash, page.content_json],
  );

  const getContent = useCallback(() => {
    const cleanJson = JSON.parse(JSON.stringify(editedJson));
    return {
      json: cleanJson,
      text: editedText,
      html: editedHtml || undefined,
    };
  }, [editedJson, editedHtml, editedText]);

  return (
    <div className="space-y-6 p-6">
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Link href="/superadmin/contentManagement">
              <Button variant="ghost" size="sm" className="gap-1.5">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
            </Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <h1 className="text-xl font-semibold tracking-tight">
                Page {page.page_order ?? page.id}
              </h1>
              <Badge variant={page.is_published ? "default" : "secondary"}>
                {page.is_published ? "Published" : "Draft"}
              </Badge>
            </div>
          </div>
          <p className="text-sm text-muted-foreground ml-[72px]">
            {page.topic.book.title} → {page.topic.title}
          </p>
        </div>

        <PublishButton pageId={page.id} userId={userId} getContent={getContent} isDirty={isDirty} />
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="overflow-hidden border-2 shadow-sm" id="content-editor">
            <CardHeader className="bg-muted/30 pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Layout className="h-4 w-4" />
                  Editor
                </CardTitle>
                <div className="text-xs text-muted-foreground">
                  Changes are saved to history on Publish
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="p-6 bg-background min-h-[500px]">
                <VersioningRichTextEditor
                  key={activeVersionNumber ?? `editor-${page.id}`}
                  initialContent={editedJson}
                  onchange={handleEditorChange}
                  pageId={page.id}
                />
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="preview" className="w-full">
            <TabsList className="grid w-full max-w-[400px] grid-cols-2">
              <TabsTrigger value="preview" className="gap-2">
                <Eye className="h-4 w-4" />
                Live Preview
              </TabsTrigger>
              <TabsTrigger value="json" className="gap-2">
                <FileText className="h-4 w-4" />
                Changes(JSON)
              </TabsTrigger>
            </TabsList>
            <TabsContent value="preview" className="mt-4">
              <Card>
                <CardContent className="p-8">
                  <pre className="text-xs font-mono bg-muted p-4 rounded-md overflow-auto">
                    {JSON.stringify(editedJson, null, 2)}
                  </pre>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="json" className="mt-4">
              <Card>
                <CardContent className="p-4">
                  <pre className="text-xs font-mono bg-muted p-4 rounded-md overflow-auto max-h-[300px]">
                    {JSON.stringify(page.content_json, null, 2)}
                  </pre>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <aside className="sticky top-6 h-fit">
          <VersionHistoryPanel
            history={history}
            onSelectVersion={handleSelectVersion}
            activeVersionNumber={activeVersionNumber}
          />
        </aside>
      </div>

      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span>Page ID: {page.id}</span>
        <Separator orientation="vertical" className="h-3" />
        <span suppressHydrationWarning>
          Created: {new Date(page.created_at).toLocaleDateString("en-IN")}
        </span>
        <Separator orientation="vertical" className="h-3" />
        <span suppressHydrationWarning>
          Updated: {new Date(page.updated_at).toLocaleDateString("en-IN")}
        </span>
      </div>
    </div>
  );
}

