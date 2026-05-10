/**
 * Models often emit math in square brackets (e.g. `[ y = mx + b ]`) or `( x )` for variables.
 * remark-math / KaTeX expect `$...$` and `$$...$$`. This helper converts common patterns
 * while preserving numeric citations like `[1]`, `[12]`.
 */

function citeToken(i: number): string {
  return `__MD_MATH_CITE_${i}__`;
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

/** Skip wrapping very short English-looking tokens in parens */
function isParenVariable(inner: string): boolean {
  const t = inner.trim();
  if (!/^[a-zA-Z]{1,4}$/.test(t)) return false;
  if (/^(and|or|the|a|an|to|of|in|on|at|is|it|as|if|we|be)$/i.test(t)) return false;
  return true;
}

/**
 * Prepare assistant markdown so KaTeX can render equations.
 */
export function normalizeMarkdownMathForKatex(markdown: string): string {
  if (!markdown) return markdown;

  // Spaces before closing $ break remark-math (e.g. `$y = mx + b $`).
  let s0 = markdown.replace(/\$([^$\n]+?)\s+\$/g, (_, inner: string) => `$${inner.trim()}$`);
  s0 = s0.replace(/\$\$\s*([\s\S]+?)\s*\$\$/g, (_, inner: string) => `$$${inner.trim()}$$`);

  const cites: string[] = [];
  let s = s0.replace(/\[(\d+)\]/g, (full) => {
    const idx = cites.length;
    cites.push(full);
    return citeToken(idx);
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

  // ( m ), ( b ), ( x ) style variables — letters only, not (1) list markers
  s = s.replace(/\(\s*([a-zA-Z]{1,4})\s*\)/g, (full, inner: string) => {
    if (inner.includes("\\")) return full;
    if (!isParenVariable(inner)) return full;
    return `$${inner.trim()}$`;
  });

  cites.forEach((c, i) => {
    s = s.split(citeToken(i)).join(c);
  });

  return s;
}
