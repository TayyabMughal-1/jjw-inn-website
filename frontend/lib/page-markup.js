// Turns the source HTML in /content into markup that works at the site's routes.
export function pageMarkup(source) {
  const match = source.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  return (match ? match[1] : source)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/\b(src|href)=(['"])(img\/|assets\/)([^'"]+)\2/gi, (_, attr, quote, prefix, rest) => `${attr}=${quote}/${prefix}${rest}${quote}`)
    .replace(/href=(['"])([^'"]+?)\.html([#?][^'"]*)?\1/gi, (_, quote, name, suffix = '') => `href=${quote}${name === 'index' ? '/' : `/${name}`}${suffix}${quote}`)
    .replace(/href=(['"])index\.html([#?][^'"]*)?\1/gi, (_, quote, suffix = '') => `href=${quote}/${suffix}${quote}`);
}
