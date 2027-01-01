// Reads the title, description and share tags from the <head> of a page in /content.
const SITE_URL = 'https://www.jjwinn.com';
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const decode = value => value?.replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => entities[name]).trim();

function metaContent(head, attribute, name) {
  const tag = (head.match(/<meta\b[^>]*>/gi) || []).find(item => item.includes(`${attribute}="${name}"`));
  return decode(tag?.match(/\bcontent="([^"]*)"/i)?.[1]);
}

export function pageMeta(html) {
  const head = html.split(/<\/head>/i)[0];
  const title = decode(head.match(/<title>([^<]*)<\/title>/i)?.[1]);
  const description = metaContent(head, 'name', 'description');
  const canonical = head.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
  const image = metaContent(head, 'property', 'og:image');
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      siteName: 'The Jonathan Jasper Wright Inn',
      title: metaContent(head, 'property', 'og:title') || title,
      description: metaContent(head, 'property', 'og:description') || description,
      url: canonical,
      images: image ? [new URL(image, `${SITE_URL}/`).href] : undefined
    },
    twitter: { card: 'summary_large_image' }
  };
}
