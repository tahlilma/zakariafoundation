import sanitizeHtml from 'sanitize-html';

const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => MAP[ch]);

/** Tagged template that escapes interpolations unless they are raw() or arrays of raw. */
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(String(s ?? ''));
const out = (v) => {
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(out).join('');
  if (v === false || v === null || v === undefined) return '';
  return esc(v);
};
export function html(strings, ...vals) {
  let s = strings[0];
  for (let i = 0; i < vals.length; i++) s += out(vals[i]) + strings[i + 1];
  return new Raw(s);
}

/** Plain text with line breaks kept. */
export const lines = (text) => raw(esc(text).replace(/\n/g, '<br>'));

/** Paragraphs split on blank lines. */
export const paras = (text) => raw(String(text ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join(''));

/** Rich text written in the admin editor. */
export function richText(dirty) {
  return sanitizeHtml(String(dirty ?? ''), {
    allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'img', 'span'],
    allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt'], span: ['class'], p: ['class'], li: ['class'] },
    allowedClasses: { '*': ['ql-align-center', 'ql-align-right', 'ql-align-justify', 'ql-indent-1', 'ql-indent-2'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) },
  });
}

export const stripTags = (s) => sanitizeHtml(String(s ?? ''), { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, ' ').trim();
