// Turns the text of an article into a web page. Used by the blog (worker/blog.js) and by the preview in the dashboard.
// Every character is made safe first, so an article can hold text, links and photos, never code.
//   ## Title   ### Smaller title   - list   1. list   > quote   | table |   ![description](/photos/…) and, on the next line, *its caption*   **bold**   *italic*   [text](link)
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const slug = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '-').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
export const IMAGE = /^\/(photos\/[a-f0-9]{20}\.(webp|jpg|png)|covers\/[a-z0-9-]+\.jpg)$/;
const LINK = /^(https:\/\/[^\s"<>]+|\/[^\s"<>\/][^\s"<>]*|\/|#[\w-]+)$/;
// French typography: a space that never breaks before : ; ? ! and inside quotes
export const tidy = (s, lang) => lang === 'fr' ? String(s ?? '').replace(/ ([?!;:%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (mm|MAD|cm|h|ans)\b/g, '$1\u00a0$2') : String(s ?? '');

const inline = s => esc(s)
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text, url) => { const u = url.replace(/&amp;/g, '&'); return LINK.test(u) ? `<a href="${url}"${u.startsWith('https:') ? ' target="_blank" rel="noopener"' : ''}>${text}</a>` : text; })
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');

export function article(text, lang = 'fr') {
  const lines = tidy(String(text ?? '').replace(/\r/g, ''), lang).split('\n'), out = [], toc = [], ids = new Set();
  const take = test => { const a = []; while (i < lines.length && test.test(lines[i])) a.push(lines[i++]); return a; };
  let i = 0;
  while (i < lines.length) {
    const l = lines[i].trim(); let m;
    if (!l) { i++; continue; }
    if ((m = /^(#{2,3})\s+(.+)/.exec(l))) {
      const plain = m[2].replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*+/g, ''), base = slug(plain) || 'partie'; let id = base, n = 2; while (ids.has(id)) id = `${base}-${n++}`; ids.add(id);
      if (m[1].length === 2) toc.push([id, plain]);
      out.push(`<h${m[1].length} id="${id}">${inline(m[2])}</h${m[1].length}>`); i++;
    } else if ((m = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(l))) {
      const c = /^\s*\*([^*\s].*)\*\s*$/.exec(lines[++i] || ''); if (c) i++; // a line in italics right under a photo is its caption
      if (IMAGE.test(m[2])) out.push(`<figure><img src="${m[2]}" alt="${esc(m[1])}" loading="lazy" decoding="async">${c ? `<figcaption>${inline(c[1])}</figcaption>` : ''}</figure>`);
    }
    else if (/^[-*]\s+/.test(l)) out.push(`<ul>${take(/^\s*[-*]\s+/).map(x => `<li>${inline(x.replace(/^\s*[-*]\s+/, ''))}</li>`).join('')}</ul>`);
    else if (/^\d+\.\s+/.test(l)) out.push(`<ol>${take(/^\s*\d+\.\s+/).map(x => `<li>${inline(x.replace(/^\s*\d+\.\s+/, ''))}</li>`).join('')}</ol>`);
    else if (/^>/.test(l)) out.push(`<blockquote><p>${take(/^\s*>/).map(x => inline(x.replace(/^\s*>\s?/, ''))).join('<br>')}</p></blockquote>`);
    else if (/^\|.*\|$/.test(l)) {
      const rows = take(/^\s*\|.*\|\s*$/).filter(x => !/^[\s|:\u00a0-]+$/.test(x)).map(x => x.trim().slice(1, -1).split('|').map(c => inline(c.trim())));
      if (rows.length) out.push(`<div class="table"><table><thead><tr>${rows[0].map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map((c, k) => k ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else { const p = [l]; i++; while (i < lines.length && lines[i].trim() && !/^\s*(#{2,3}\s|[-*]\s|\d+\.\s|>|\||!\[)/.test(lines[i])) p.push(lines[i++].trim()); out.push(`<p>${inline(p.join(' '))}</p>`); }
  }
  const words = String(text ?? '').split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;
  return { html: out.join('\n'), toc, words, minutes: Math.max(1, Math.round(words / 220)) };
}
