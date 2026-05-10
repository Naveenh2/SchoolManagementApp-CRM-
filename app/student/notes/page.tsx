"use client";

import { useState, useEffect } from "react";
import { 
  FileDown, 
  Loader2, 
  BookOpen, 
  ArrowLeft
} from "lucide-react";
import { 
  getRevisionNotesForPdf, 
  RevisionNotesStructure 
} from "@/features/notes/actions/get-revision-notes.action";
import { tiptapJsonToHtml } from "@/lib/notes-pdf/tiptap-to-html";
import { FilterDialog } from "@/components/student/notes/FilterDialog";
import { Button } from "@/components/ui/button";
import "katex/dist/katex.min.css";

export default function RevisionPreviewPage() {
  const [data, setData] = useState<RevisionNotesStructure | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  // Filter State
  const [selectedBookIds, setSelectedBookIds] = useState<number[]>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<number[]>([]);
  
  // Dialog Open States
  const [isBookDialogOpen, setIsBookDialogOpen] = useState(false);
  const [isTopicDialogOpen, setIsTopicDialogOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);
      const result = await getRevisionNotesForPdf();
      if (result.success) {
        setData(result.data);
      } else {
        setError(result.error);
      }
    } catch {
      setError("Failed to load revision notes.");
    } finally {
      setLoading(false);
    }
  }

  // ── Download Logic ──────────────────────────────────────────────────────────

  const isDownloading = status === "loading";

  async function handleDownload(filters?: { bookIds?: number[]; topicIds?: number[] }) {
    setStatus("loading");
    setErrorMsg("");

    try {
      const sp = new URLSearchParams();
      if (filters?.bookIds && filters.bookIds.length > 0) {
        sp.append("bookIds", filters.bookIds.join(","));
      }
      if (filters?.topicIds && filters.topicIds.length > 0) {
        sp.append("topicIds", filters.topicIds.join(","));
      }

      const queryString = sp.toString();
      const url = `/api/revision-note-pdf${queryString ? `?${queryString}` : ""}`;

      const response = await fetch(url, { method: "GET" });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(body.error ?? `Server error ${response.status}`);
      }

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download =
        response.headers
          .get("Content-Disposition")
          ?.match(/filename="([^"]+)"/)?.[1] ?? "revision-notes.pdf";
      document.body.appendChild(a);
      a.click();

      // Clean up
      a.remove();
      URL.revokeObjectURL(downloadUrl);

      setStatus("success");
      setTimeout(() => setStatus("idle"), 3000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setErrorMsg(msg);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 5000);
    }
  }

  // ── Derived State ──────────────────────────────────────────────────────────
  
  const books = data?.books || [];
  
  // Get all topics for the selected books (or all books)
  const availableTopics = selectedBookIds.length === 0 
    ? books.flatMap(b => b.topics)
    : books.filter(b => selectedBookIds.includes(b.bookId)).flatMap(b => b.topics);

  // Filtered books/topics for rendering
  // Logic: Show all books if none selected. For topics, ONLY show selected topics.
  const filteredBooks = books.filter(b => selectedBookIds.length === 0 || selectedBookIds.includes(b.bookId))
    .map(b => ({
      ...b,
      topics: b.topics.filter(t => selectedTopicIds.includes(t.topicId))
    }))
    .filter(b => b.topics.length > 0);

  const handleDownloadWithFilters = () => {
    handleDownload({
      bookIds: selectedBookIds.length > 0 ? selectedBookIds : undefined,
      topicIds: selectedTopicIds.length > 0 ? selectedTopicIds : undefined
    });
  };

  const selectedBooksLabel = selectedBookIds.length === 0 
    ? "All Books Selected" 
    : `${selectedBookIds.length} Books Selected`;

  const selectedTopicsLabel = selectedTopicIds.length === 0 
    ? "Please Select Topics" 
    : `${selectedTopicIds.length} Topics Selected`;

  /* ── Full Document Rendering ── */
  return (
    <div className="flex flex-col h-full bg-background font-inter">
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-6 border-b border-border bg-card sticky top-0 z-10 gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Revision Notes</h1>
            <p className="text-sm text-muted-foreground">Preview and export your curated study material to PDF</p>
          </div>
        </div>
        
        <div className="flex-col sm:flex-row items-end flex gap-2 w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0 no-scrollbar">
          {errorMsg && <p className="text-xs text-destructive max-w-[200px] truncate">{errorMsg}</p>}
          <Button
            onClick={handleDownloadWithFilters}
            disabled={isDownloading || loading || !!error || filteredBooks.length === 0 || selectedTopicIds.length === 0}
            className="rounded-xl font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/20"
            size="lg"
          >
            {isDownloading ? (
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
            ) : (
              <FileDown className="w-5 h-5 mr-2" />
            )}
            {isDownloading ? "Generating PDF..." : "Export to PDF"}
          </Button>
        </div>
      </div>

      {/* New Filters/Chips Bar */}
      <div className="px-6 py-4 border-b border-border/80 bg-card flex flex-col md:flex-row items-start md:items-center gap-6">
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap gap-3">
            {/* Book Selection Trigger */}
            <Button 
              variant="outline"
              onClick={() => setIsBookDialogOpen(true)}
              className="rounded-2xl border-border shadow-sm hover:border-primary/30 group h-10 px-4 flex gap-3"
            >
              <div className="w-2 h-2 rounded-full bg-primary group-hover:scale-125 transition-transform" />
              <span className="font-bold text-foreground">{selectedBooksLabel}</span>
            </Button>

            {/* Topic Selection Trigger */}
            <Button 
              variant="outline"
              onClick={() => setIsTopicDialogOpen(true)}
              className="rounded-2xl border-border shadow-sm hover:border-primary/30 group h-10 px-4 flex gap-3"
            >
              <div className="w-2 h-2 rounded-full bg-chart-5 group-hover:scale-125 transition-transform" />
              <span className="font-bold text-foreground">{selectedTopicsLabel}</span>
            </Button>
          </div>
        </div>

        <div className="hidden md:block w-px h-8 bg-border" />

        {/* Active Selection Indicators (Brief) */}
        <div className="flex items-center gap-2">
          <Button 
            variant="ghost"
            onClick={() => { setSelectedBookIds([]); setSelectedTopicIds([]); }}
            className="text-xs font-bold text-muted-foreground hover:text-destructive uppercase tracking-widest px-2"
          >
            Reset Selection
          </Button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-6 sm:p-8 md:p-10 custom-scrollbar relative">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 gap-4">
            <Loader2 className="w-10 h-10 text-primary/30 animate-spin" />
            <p className="text-sm text-muted-foreground font-medium">Preparing your booklet...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-64 gap-4 text-center">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
              <ArrowLeft className="w-8 h-8 text-destructive" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-foreground">Oops! Something went wrong</h3>
              <p className="text-sm text-muted-foreground max-w-xs mx-auto">{error}</p>
            </div>
            <Button variant="link" onClick={loadData} className="font-bold text-primary">Try refreshing</Button>
          </div>
        ) : filteredBooks.length > 0 ? (
          <div className="space-y-12 max-w-3xl mx-auto pb-10">
            {/* Cover Page */}
            <div className="bg-card rounded-4xl border border-border p-12 shadow-sm text-center animate-in slide-in-from-bottom-4 duration-500">
              {/* <span className="text-[10px] font-bold tracking-[0.2em] text-primary uppercase mb-2 block">Study Material</span> */}
              <h1 className="text-4xl font-black text-foreground leading-tight mb-4">Study Material</h1>
              <div className="w-12 h-1.5 bg-primary rounded-full mx-auto mb-8"></div>

              <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
                <div className="bg-muted rounded-2xl p-4 text-left border border-border">
                  <span className="block text-[8px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Student</span>
                  <span className="text-xs font-bold text-foreground truncate block">{data?.studentName}</span>
                </div>
                <div className="bg-muted rounded-2xl p-4 text-left border border-border">
                  <span className="block text-[8px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Date</span>
                  <span className="text-xs font-bold text-foreground block">{data?.date}</span>
                </div>
              </div>
            </div>

            {/* Book Sections */}
            {filteredBooks.map((book) => (
              <div key={book.bookId} className="space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
                <div className="bg-muted border border-border rounded-[1.25rem] p-6 shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className="text-3xl">📘</div>
                    <div>
                      <h3 className="text-xl font-bold text-foreground leading-tight">{book.bookTitle}</h3>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  {book.topics.map((topic) => (
                    <div key={topic.topicId} className="bg-card border border-border rounded-[1.25rem] p-6 shadow-sm">
                      <div className="pb-4 border-b border-border mb-4">
                        <h4 className="text-lg font-bold text-foreground tracking-tight">Chapter: {topic.chapterName}</h4>
                        <p className="text-sm text-muted-foreground font-medium mt-1">Topic: {topic.topicTitle}</p>
                      </div>

                      <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed font-inter"
                        dangerouslySetInnerHTML={{ __html: topic.pages.map(p => tiptapJsonToHtml(p.content_json)).join('') }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="text-center py-6">
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">End of Selection</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-64 gap-3 text-center bg-card rounded-3xl border border-border max-w-3xl mx-auto shadow-sm">
            <div className="text-4xl">🔍</div>
            <h3 className="text-lg font-bold text-foreground">
              {selectedTopicIds.length === 0 ? "No Topics Selected" : "No Content Matches"}
            </h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              {selectedTopicIds.length === 0 
                ? "Please select which topics you want to include in your study material."
                : "Try adjusting your filters to see more study material."}
            </p>
            {selectedTopicIds.length > 0 && (
              <Button 
                variant="link"
                onClick={() => { setSelectedBookIds([]); setSelectedTopicIds([]); }}
                className="mt-2 text-sm font-bold text-primary"
              >
                Reset All Filters
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Filter Dialogs */}
      <FilterDialog 
        isOpen={isBookDialogOpen}
        onClose={() => setIsBookDialogOpen(false)}
        title="Filter by Books"
        items={books.map(b => ({ id: b.bookId, label: b.bookTitle }))}
        selectedIds={selectedBookIds}
        onChange={(ids) => {
          setSelectedBookIds(ids);
          setSelectedTopicIds([]); // Reset topics when books change
        }}
      />

      <FilterDialog 
        isOpen={isTopicDialogOpen}
        onClose={() => setIsTopicDialogOpen(false)}
        title="Filter by Topics"
        items={availableTopics.map(t => ({ id: t.topicId, label: `${t.chapterName} - ${t.topicTitle}` }))}
        selectedIds={selectedTopicIds}
        onChange={setSelectedTopicIds}
      />

      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: var(--border); border-radius: 20px; }
        
        .prose h1         { font-size: 20px; font-weight: 700; margin: 14px 0 6px; color: var(--foreground); }
        .prose h2         { font-size: 17px; font-weight: 700; margin: 12px 0 5px; color: var(--foreground); }
        .prose h3         { font-size: 15px; font-weight: 600; margin: 10px 0 4px; color: var(--foreground); }
        .prose p { @apply text-[13px] leading-[1.6] mb-2; overflow-wrap: break-word; color: var(--muted-foreground); }
        .prose ul, .prose ol { margin: 6px 0 8px 20px; }
        .prose li { @apply text-[13px] mb-1; color: var(--muted-foreground); }
        .prose strong { @apply font-bold; color: var(--foreground); }
        .prose blockquote { border-left: 3px solid var(--primary); padding-left: 12px; color: var(--muted-foreground); margin: 8px 0; font-style: italic; }
        .prose table { width: 100%; border-collapse: collapse; margin: 16px 0; border: 1px solid var(--border); border-radius: 8px; }
        .prose th { background: var(--muted); color: var(--foreground); padding: 12px; text-align: left; font-size: 13px; font-weight: 700; border: 1px solid var(--border); border-bottom: 2px solid var(--border); }
        .prose td { border: 1px solid var(--border); padding: 12px; font-size: 13px; color: var(--foreground); }
        .prose tr:nth-child(even) td { background: var(--muted); }
        .prose img { @apply rounded-lg max-w-full h-auto my-4 border border-border; }
        .prose pre { background: var(--card); color: var(--foreground); padding: 16px; border-radius: 8px; margin: 12px 0; font-family: monospace; font-size: 13px; overflow-x: auto; border: 1px solid var(--border); }
        .prose pre code { background: transparent; padding: 0; color: inherit; border-radius: 0; }
        .prose *:not(pre) > code { background: var(--muted); color: var(--foreground); padding: 3px 6px; border-radius: 4px; font-size: 13px; font-family: monospace; font-weight: 600; border: 1px solid var(--border); }
        .prose .katex { font-size: 1.1em; }
        .prose .katex-display { margin: 16px 0; text-align: center; overflow-x: auto; }
      `}</style>
    </div>
  );
}
