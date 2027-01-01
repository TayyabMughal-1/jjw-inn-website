const allowedTags = new Set(['p', 'br', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'blockquote', 'footer', 'a', 'img', 'hr', 'div', 'section', 'article', 'span', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'sup', 'sub', 'code', 'pre']);
const allowedCssProperties = new Set(['display', 'width', 'min-width', 'max-width', 'height', 'min-height', 'max-height', 'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'color', 'background', 'background-color', 'font', 'font-family', 'font-size', 'font-style', 'font-weight', 'line-height', 'letter-spacing', 'text-align', 'text-decoration', 'text-transform', 'white-space', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-color', 'border-width', 'border-style', 'border-radius', 'box-sizing', 'box-shadow', 'gap', 'row-gap', 'column-gap', 'flex', 'flex-direction', 'flex-wrap', 'align-items', 'align-self', 'justify-content', 'grid-template-columns', 'grid-template-rows', 'object-fit', 'overflow', 'list-style', 'list-style-type']);

function safeCssDeclarations(css) {
  return css.split(';').map(declaration => {
    const split = declaration.indexOf(':');
    if (split < 1) return '';
    const property = declaration.slice(0, split).trim().toLowerCase();
    const value = declaration.slice(split + 1).trim();
    if (!allowedCssProperties.has(property) || !value || /url\s*\(|expression\s*\(|javascript:|@import|behavior\s*:|-moz-binding|[<>\\]/i.test(value)) return '';
    return `${property}:${value}`;
  }).filter(Boolean).join(';');
}

function safeStylesheet(css, scope) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import\b[^;]*;?/gi, '');
  const rules = [];
  for (const match of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const declarations = safeCssDeclarations(match[2]);
    if (!declarations) continue;
    const selectors = match[1].split(',').map(selector => selector.trim()).filter(selector => selector && !selector.startsWith('@') && !/\b(?:html|body):?/i.test(selector) && !/[\\<>]/.test(selector));
    const scoped = selectors.map(selector => selector.startsWith('.blog-content') ? `${scope} ${selector}` : `${scope} .blog-content ${selector}`);
    if (scoped.length) rules.push(`${scoped.join(',')}{${declarations}}`);
  }
  return rules.join('\n');
}

function escapeAttribute(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function normalizePastedHtml(content) {
  const source = String(content || '');
  if (!/&lt;\s*style\b/i.test(source) || !/&lt;\/\s*style\s*&gt;/i.test(source) || !/blog-content/i.test(source)) return source;
  return source
    .replace(/<\/p>\s*<p\b[^>]*>/gi, '\n')
    .replace(/<p\b[^>]*>/gi, '')
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .trim();
}

function safeAttributes(tag, raw) {
  const attributes = [];
  const source = raw.replace(/\s*\/\s*$/, '');
  const pattern = /([a-z][a-z0-9:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi;
  for (const match of source.matchAll(pattern)) {
    const key = match[1].toLowerCase();
    const value = (match[2] ?? match[3] ?? match[4] ?? '').trim();
    if (key === 'class' || key === 'id') {
      const clean = value.replace(/[^a-z0-9_\-\s]/gi, '').trim();
      if (clean) attributes.push(`${key}="${escapeAttribute(clean)}"`);
    } else if (key === 'style') {
      const clean = safeCssDeclarations(value);
      if (clean) attributes.push(`style="${escapeAttribute(clean)}"`);
    } else if (key === 'title' || key === 'alt') {
      if (tag === 'img' || key === 'title') attributes.push(`${key}="${escapeAttribute(value)}"`);
    } else if (key === 'href' && tag === 'a' && /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(value) && !value.startsWith('//')) {
      attributes.push(`href="${escapeAttribute(value)}"`);
    } else if (key === 'src' && tag === 'img' && /^(https?:\/\/|\/)/i.test(value) && !value.startsWith('//')) {
      attributes.push(`src="${escapeAttribute(value)}"`);
    } else if (['width', 'height', 'colspan', 'rowspan'].includes(key) && /^\d{1,4}$/.test(value)) {
      attributes.push(`${key}="${value}"`);
    } else if (key === 'scope' && tag === 'th' && ['row', 'col', 'rowgroup', 'colgroup'].includes(value)) {
      attributes.push(`scope="${value}"`);
    } else if (key === 'target' && tag === 'a' && value === '_blank') {
      attributes.push('target="_blank"', 'rel="noopener noreferrer"');
    }
  }
  return attributes.length ? ` ${[...new Set(attributes)].join(' ')}` : '';
}

export function safeArticleHtml(content, scope = '.articleBody') {
  if (!content) return '';
  const styles = [];
  let html = normalizePastedHtml(content).replace(/<(script|iframe|object|embed|svg|math|template|form)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  html = html.replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi, (_all, css) => {
    const clean = safeStylesheet(css, scope);
    if (clean) styles.push(`<style>${clean}</style>`);
    return '';
  });
  if (!/<\/?[a-z][^>]*>/i.test(html)) {
    html = html.split(/\n\s*\n/).map(paragraph => paragraph.trim()).filter(Boolean).map(paragraph => `<p>${escapeAttribute(paragraph)}</p>`).join('');
  }
  let h2Index = 0;
  html = html.replace(/<\s*(\/?)\s*([a-z][a-z0-9]*)\b([^>]*)>/gi, (_all, closing, rawTag, rawAttrs) => {
    const tag = rawTag.toLowerCase();
    if (!allowedTags.has(tag)) return '';
    if (closing) return ['br', 'img', 'hr'].includes(tag) ? '' : `</${tag}>`;
    const attrs = safeAttributes(tag, rawAttrs);
    if (tag === 'h2') return `<h2 id="section-${++h2Index}"${attrs.replace(/\s+id="[^"]*"/i, '')}>`;
    return ['br', 'img', 'hr'].includes(tag) ? `<${tag}${attrs}>` : `<${tag}${attrs}>`;
  });
  // Anything still open here is not a complete tag. Show it as text, so it cannot join with the page's own markup.
  html = html.replace(/<(?=[!?])/g, '&lt;').replace(/<(?=[^>]*$)/g, '&lt;');
  return `${styles.join('')}${html}`;
}
