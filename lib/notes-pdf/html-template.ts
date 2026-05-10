import type { RevisionNotesStructure } from "@/features/notes/actions/get-revision-notes.action";
import { tiptapJsonToHtml } from "./tiptap-to-html";

// ─────────────────────────────────────────────────────────────────────────────
// BUILD REVISION PDF HTML
// Layout:
//   Book Header Card  →  clean rounded card with 📘 icon + book title + topic
//   Chapter Cards      →  full-width cards with chapter name, topic, and notes
//   Page break         →  before each new book section
// ─────────────────────────────────────────────────────────────────────────────

export function buildRevisionPdfHtml(data: RevisionNotesStructure, baseUrl?: string): string {
  const { studentName, date, books } = data;

  // Render books and topics
  const booksHtml = books.map((book, bookIndex) => {
    const bookTitle = esc(book.bookTitle);
    const firstTopicTitle = esc(book.topics[0]?.topicTitle ?? "");
    
    const chaptersHtml = book.topics.map(topic => {
      const notesHtml = topic.pages
        .map(p => tiptapJsonToHtml(p.content_json))
        .join("");

      return `
        <div class="chapter-card">
          <div class="chapter-title">Chapter: ${esc(topic.chapterName)}</div>
          <div class="chapter-topic">Topic: ${esc(topic.topicTitle)}</div>
          <div class="notes-section">
            <div class="notes-title">Notes</div>
            <div class="notes-content">${notesHtml || '<p class="empty-note">No notes available.</p>'}</div>
          </div>
        </div>`;
    }).join("");

    // Since we have a cover page, every book starts on a new page.
    return `
      <div class="book-section page-break-before">
        <div class="book-header">
          <div class="book-title">📘 ${bookTitle}</div>
          <div class="book-topic">Topic: ${firstTopicTitle}</div>
        </div>
        ${chaptersHtml}
      </div>`;
  }).join("");

  const coverPage = books.length > 0 ? `
    <div class="cover-page">
      <div class="cover-content">
        <h1 class="cover-title">Revision Notes</h1>
        <div class="cover-details">
          <div>Student: ${esc(studentName)}</div>
          <div>Date: ${esc(date)}</div>
        </div>
      </div>
    </div>
  ` : "";

  const emptyState = books.length === 0 ? `
    <div class="empty-state">
      <p class="empty-icon">🎉</p>
      <p class="empty-title">You're all caught up!</p>
      <p class="empty-sub">No pending revision topics found.</p>
    </div>` : "";

  /* ── Full Document ───────────────────────────────────────────────────────── */
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Revision Notes – ${esc(studentName)}</title>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Nunito:ital,wght@0,200..1000;1,200..1000&display=swap" rel="stylesheet">

  <!-- KaTeX for math rendering -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css">

  ${baseUrl ? `<base href="${baseUrl}">` : ""}

  <style>
    /* ── Reset ─────────────────────────────────────────────────────────── */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    /* ── Base ──────────────────────────────────────────────────────────── */
    html, body {
      font-family: 'Nunito', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
      font-size: 13px;
      color: #111827;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* ── Page Container ─────────────────────────────────────────────────
       Full width, max 760px, centred, 40px padding on all sides.
    ──────────────────────────────────────────────────────────────────── */
    .pdf-container {
      width: 100%;
      max-width: 760px;
      margin: 0 auto;
      padding: 0 40px; /* Vertical space is now handled by @page margins */
    }

    /* ── Book Section ───────────────────────────────────────────────────
       Wraps one book header + all its chapter cards.
       Spacing: Header → first chapter = 32px, not achieved via section gap
       but by the margin-top on .chapter-card (24px each), with the header
       itself carrying a bottom-margin of 32px.
    ──────────────────────────────────────────────────────────────────── */
    .book-section {
      /* Top-level book sections are separated by page breaks, so no extra
         margin needed between them. Margin between books is handled by the
         page-break-before on subsequent book-headers. */
    }

    /* ── Page Break ─────────────────────────────────────────────────── */
    .page-break-before {
      page-break-before: always;
      break-before: page;
    }

    /* ── Cover Page ───────────────────────────────────────────────────── */
    .cover-page {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 80vh;
      text-align: center;
      page-break-after: always;
      break-after: page;
    }
    .cover-title {
      font-size: 42px;
      font-weight: 900;
      color: #111827;
      margin-bottom: 24px;
      letter-spacing: -0.02em;
    }
    .cover-details {
      font-size: 28px;
      color: #475569;
      line-height: 1.5;
    }

    /* ── Book Header Card ───────────────────────────────────────────────
       Border: 1px solid #E5E7EB | Radius: 10px | Padding: 18px 22px
       Background: #F8FAFC
       Spacing below (before chapters): 32px
    ──────────────────────────────────────────────────────────────────── */
    .book-header {
      border: 1px solid #E5E7EB;
      border-radius: 10px;
      padding: 18px 22px;
      background: #F8FAFC;
      margin-bottom: 32px;
    }

    /* Book Title: 22px, 700 */
    .book-title {
      font-size: 22px;
      font-weight: 700;
      color: #111827;
    }

    /* Book Topic/sub-title: 14px, #475569 */
    .book-topic {
      margin-top: 6px;
      font-size: 14px;
      color: #475569;
    }

    /* ── Chapter Card ───────────────────────────────────────────────────
       Border: 1px solid #E5E7EB | Radius: 10px | Padding: 20px
       Background: white
       Spacing between chapters: 24px
    ──────────────────────────────────────────────────────────────────── */
    .chapter-card {
      border: 1px solid #E5E7EB;
      border-radius: 10px;
      padding: 20px;
      margin-top: 24px;
      background: #ffffff;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    /* Chapter Title: 16px, 600 */
    .chapter-title {
      font-size: 16px;
      font-weight: 600;
      color: #111827;
      break-after: avoid; /* Don't leave the title alone at the bottom */
    }

    /* Chapter Topic: 13px, #475569 */
    .chapter-topic {
      font-size: 13px;
      color: #475569;
      margin-top: 4px;
      break-after: avoid; /* Keep topic with the notes section */
    }

    /* ── Notes Section ──────────────────────────────────────────────── */
    .notes-section {
      margin-top: 14px;
    }

    /* Notes label: 13px, 600 */
    .notes-title {
      font-size: 13px;
      font-weight: 600;
      color: #374151;
      margin-bottom: 6px;
    }

    /* Notes body: 13px, line-height 1.6 */
    .notes-content {
      font-size: 13px;
      font-weight: 400;
      color: #374151;
      line-height: 1.6;
    }

    /* ── TipTap HTML elements rendered inside notes ─────────────────── */
    /* ── TipTap HTML elements rendered inside notes ─────────────────── */
    .notes-content p          { margin-bottom: 8px; }
    .notes-content h1         { font-size: 20px; font-weight: 700; margin: 14px 0 6px; color: #111827; }
    .notes-content h2         { font-size: 17px; font-weight: 700; margin: 12px 0 5px; color: #111827; }
    .notes-content h3         { font-size: 15px; font-weight: 600; margin: 10px 0 4px; color: #1f2937; }
    .notes-content h4         { font-size: 14px; font-weight: 600; margin: 8px 0 4px; color: #374151; }
    .notes-content strong     { font-weight: 700; color: #111827; }
    .notes-content em         { font-style: italic; }
    .notes-content u          { text-decoration: underline; }
    .notes-content s          { text-decoration: line-through; }
    .notes-content blockquote { border-left: 3px solid #2563eb; padding-left: 12px; color: #64748b; margin: 8px 0; }
    .notes-content mark       { background: #fef08a; color: #111827; padding: 0 2px; border-radius: 2px; }
    .notes-content sup        { vertical-align: super; font-size: 0.75em; }
    .notes-content sub        { vertical-align: sub; font-size: 0.75em; }
    .notes-content a          { color: #2563eb; text-decoration: underline; }

    /* ── Professional CSS Implementation ────────────────────────────── */

    /* Tables */
    .notes-content table {
      width: 100% !important;
      border-collapse: collapse;
      margin: 16px 0;
      font-size: 14px;
      table-layout: fixed;
      border: 1px solid #e2e8f0;
    }
    .notes-content th,
    .notes-content td {
      border: 1px solid #e2e8f0;
      padding: 12px;
      text-align: left;
    }
    .notes-content th {
      background-color: #f8fafc;
      font-weight: 700;
      color: #334155;
      border-bottom: 2px solid #cbd5e1;
    }
    .notes-content tr:nth-child(even) td {
      background-color: #f8fafc;
    }

    /* Code Blocks */
    .notes-content pre {
      background: #0f172a;
      color: #e5e7eb;
      padding: 16px;
      border-radius: 8px;
      overflow-x: auto;
      font-size: 13px;
      line-height: 1.6;
      margin: 12px 0;
    }
    .notes-content pre code {
      background: transparent;
      padding: 0;
      color: inherit;
      font-family: inherit;
    }

    /* Inline Code */
    .notes-content code {
      background: #f1f5f9;
      color: #111827;
      padding: 3px 6px;
      border-radius: 4px;
      font-size: 13px;
      font-family: monospace;
      font-weight: 600;
      border: 1px solid #e2e8f0;
    }

    /* Math / KaTeX Styling */
    .notes-content .katex {
      font-size: 1.1em;
    }
    .notes-content .katex-display {
      margin: 16px 0;
      text-align: center;
      overflow-x: auto;
    }

    /* Lists */
    .notes-content ul,
    .notes-content ol {
      padding-left: 20px;
      margin: 10px 0;
    }
    .notes-content li {
      margin-bottom: 6px;
    }

    /* Images */
    .notes-content img {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
      margin: 12px 0;
    }

    .empty-note {
      color: #94a3b8;
      font-style: italic;
    }

    /* ── Empty State ─────────────────────────────────────────────────── */
    .empty-state {
      min-height: 60vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 80px 48px;
      text-align: center;
    }

    .empty-icon   { font-size: 48px; }
    .empty-title  { font-size: 22px; font-weight: 700; color: #111827; }
    .empty-sub    { font-size: 14px; color: #94a3b8; }

    /* ── Print ───────────────────────────────────────────────────────── */
    @page { 
      size: A4 portrait; 
      margin: 10mm 0 14mm 0; 
    }

    @media print {
      .book-header,
      .chapter-card {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
  </style>
</head>
<body>

  <div class="pdf-container">
    ${emptyState}
    ${coverPage}
    ${booksHtml}
  </div>

</body>
</html>`;
}

/* ── HTML escape ─────────────────────────────────────────────────────────────── */
function esc(str: unknown): string {
  if (!str || typeof str !== "string") return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
