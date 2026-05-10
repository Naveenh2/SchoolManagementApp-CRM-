import { Marked } from 'marked';
import katex from 'katex';

const marked = new Marked({
  gfm: true,
  breaks: true,
});

/**
 * Port of normalizeMarkdownMathForKatex — converts bracket-style math
 * the AI sometimes emits (e.g. `[ y = mx + b ]`) into proper $ delimiters.
 * Preserves numeric citations like [1], [12].
 */
function normalizeMarkdownMath(markdown: string): string {
  if (!markdown) return markdown;

  let s0 = markdown.replace(/\$([^$\n]+?)\s+\$/g, (_, inner: string) => `$${inner.trim()}$`);
  s0 = s0.replace(/\$\$\s*([\s\S]+?)\s*\$\$/g, (_, inner: string) => `$$${inner.trim()}$$`);

  const cites: string[] = [];
  let s = s0.replace(/\[(\d+)\]/g, (full) => {
    const idx = cites.length;
    cites.push(full);
    return `__MD_MATH_CITE_${idx}__`;
  });

  // Display math: whole line is [ expression ]
  s = s.replace(/^\[\s*([^\[\]]+)\s*\]\s*$/gm, (full, inner: string) => {
    const t = inner.trim();
    if (!looksLikeMath(t)) return full;
    return `\n$$${t}$$\n`;
  });

  // Remaining [ expression ] → inline math
  s = s.replace(/\[\s*([^\[\]]+)\s*\]/g, (full, inner: string) => {
    const t = inner.trim();
    if (!looksLikeMath(t)) return full;
    return `$${t}$`;
  });

  // ( m ), ( b ), ( x ) style variables
  s = s.replace(/\(\s*([a-zA-Z]{1,4})\s*\)/g, (full, inner: string) => {
    if (inner.includes('\\')) return full;
    if (!isParenVariable(inner)) return full;
    return `$${inner.trim()}$`;
  });

  cites.forEach((c, i) => {
    s = s.split(`__MD_MATH_CITE_${i}__`).join(c);
  });

  return s;
}

function looksLikeMath(inner: string): boolean {
  const t = inner.trim();
  if (!t) return false;
  if (/^\d+$/.test(t)) return false;
  if (/^[\d,\s]+$/.test(t)) return false;
  if (/[=^\\]/.test(t)) return true;
  if (/[a-zA-Z]/.test(t) && /[\d+\-*/().^]/.test(t)) return true;
  if (/[a-zA-Z]{2,}/.test(t)) return true;
  return false;
}

function isParenVariable(inner: string): boolean {
  const t = inner.trim();
  if (!/^[a-zA-Z]{1,4}$/.test(t)) return false;
  if (/^(and|or|the|a|an|to|of|in|on|at|is|it|as|if|we|be)$/i.test(t)) return false;
  return true;
}

/** Render a LaTeX string to HTML via KaTeX. Falls back to plain text on error. */
function renderKatex(latex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return displayMode ? `<div class="math-block">${escapeHtml(latex)}</div>` : `<span class="math-inline">${escapeHtml(latex)}</span>`;
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Convert AI markdown response to HTML suitable for react-native-render-html.
 *
 * 1. Normalizes bracket-style math to $ delimiters
 * 2. Extracts math expressions and renders them with KaTeX
 * 3. Converts remaining markdown to HTML via `marked`
 * 4. Re-inserts KaTeX-rendered math
 */
export function markdownToHtml(raw: string): string {
  if (!raw) return '';

  const normalized = normalizeMarkdownMath(raw);

  // Extract math before markdown processing
  const mathBlocks: string[] = [];

  // Display math $$...$$
  let processed = normalized.replace(/\$\$([\s\S]+?)\$\$/g, (_, latex: string) => {
    const idx = mathBlocks.length;
    mathBlocks.push(renderKatex(latex.trim(), true));
    return `MATHBLOCK${idx}ENDBLOCK`;
  });

  // Inline math $...$
  processed = processed.replace(/\$([^$\n]+?)\$/g, (_, latex: string) => {
    const idx = mathBlocks.length;
    mathBlocks.push(renderKatex(latex.trim(), false));
    return `MATHBLOCK${idx}ENDBLOCK`;
  });

  // Convert markdown to HTML
  let html = marked.parse(processed) as string;

  // Re-insert KaTeX-rendered math
  mathBlocks.forEach((block, i) => {
    html = html.replace(`MATHBLOCK${i}ENDBLOCK`, block);
  });

  return html;
}
