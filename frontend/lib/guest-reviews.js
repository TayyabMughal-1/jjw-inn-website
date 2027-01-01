// Puts the reviews published in the admin panel into the homepage slider.
// The reviews written in content/index.html stay in place when the API is off or has none.
const escapeHtml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const star = '<svg class="ic" aria-hidden="true"><use href="#i-star"/></svg>';

function reviewCard({ guest_name: name, label, rating, body }) {
  const stars = Math.min(5, Math.max(1, Number(rating) || 5));
  return `<figure class="card review"><span class="stars" aria-label="${stars} out of 5 stars">${star.repeat(stars)}</span><blockquote>${escapeHtml(body)}</blockquote><figcaption><span class="avatar" aria-hidden="true">${escapeHtml([...String(name)][0])}</span><span><b style="color:var(--ink)">${escapeHtml(name)}</b><br>${escapeHtml(label || 'Guest review')}</span></figcaption></figure>`;
}

export async function withGuestReviews(html) {
  const base = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
  if (!base) return html;
  try {
    const response = await fetch(`${base}/api/v1/reviews`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(5000) });
    const reviews = response.ok ? (await response.json()).data : [];
    if (!Array.isArray(reviews) || !reviews.length) return html;
    return html.replace(/(<div class="rv-slider"[^>]*>)[\s\S]*?(<div class="rv-cta">)/, (_match, open, close) => `${open}${reviews.map(reviewCard).join('')}\n    ${close}`);
  } catch {
    return html;
  }
}
