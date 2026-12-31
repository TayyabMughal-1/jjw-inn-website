import { safeArticleHtml } from './sanitizeArticleHtml';

const author = { name: 'Seantell Dorsey', image: '/blog-assets/author_seantell.jpg' };

const fallbackPosts = [
  {
    id: 'slow-morning',
    slug: 'slow-morning-cannonborough-elliotborough',
    title: 'A Slow Morning in Cannonborough-Elliotborough: Our Favorite Local Rituals',
    excerpt: 'From warm biscuits on Spring Street to quiet afternoon walks beneath the live oaks, here is how to spend an unhurried day in our corner of downtown Charleston.',
    category: 'Neighborhood',
    cover_image: '/blog-assets/featured_charleston_porch.jpg',
    cover_alt: 'Blue clapboard porch of The Jonathan Jasper Wright Inn in morning light',
    author,
    published_at: '2026-12-18',
    read_minutes: 7,
    featured_read_minutes: 6,
    featured: true,
    content: `<p>When guests step onto the porch at 149 Line Street just after sunrise, Cannonborough-Elliotborough is at its most welcoming. Delivery bicycles hum softly down Spring Street, bakers are pulling trays of sea-salt biscuits from the oven, and the morning light catches the pastel shutters along every block.</p>
<h2>Morning Coffee on Spring Street</h2><p>Unlike the busier stretches of lower King Street, our neighborhood moves at the pace of its front porches. You do not need a rigid itinerary here—just comfortable walking shoes and an appetite for local craft. Start by turning right onto Line Street toward Saint Philip, where independent roasters and neighborhood bakeries open their doors by seven.</p><h3>Where the Locals Sit</h3><p>Order an iced oat latte or a single-origin pour-over and take a seat on a shaded courtyard bench. Many of the shop owners live a few blocks away and are always glad to point you toward a new gallery opening or the freshest catch on that evening’s raw bar menu.</p><blockquote><p>“The best mornings in Charleston aren’t scheduled—they happen between a warm pastry on Spring Street and an unhurried hour reading on your own private porch.”</p><footer>— Seantell Dorsey, Host at The JJW Inn</footer></blockquote>
<h2>Quiet Alleys &amp; Historic Porches</h2><p>After breakfast, wander south through the residential blocks between Cannon and Morris Streets. Here, nineteenth-century Charleston single houses stand behind wrought-iron gates, their piazzas angled to catch the Atlantic breeze.</p><figure><img src="/blog-assets/article_courtyard_coffee.jpg" alt="Stoneware coffee cup and local guidebook on a shaded Charleston piazza table"><figcaption>A quiet mid-morning pause on the piazza before walking down to King Street.</figcaption></figure>
<h2>Three Stops Within Five Minutes</h2><ul><li><strong>Independent bookshops on King Street:</strong> Browse regional Southern history, coastal cookbooks, and architectural monographs five minutes from our front door.</li><li><strong>Afternoon oysters and raw bars:</strong> Settle into a sunny patio around four o’clock for local Lowcountry clams and chilled crisp white wine.</li><li><strong>Sunset at Waterfront Park:</strong> Catch the harbor breeze along the pier before returning uptown for dinner.</li></ul>
<h2>Returning to 149 Line Street</h2><p>However far you wander across the peninsula, the best part of the day is coming back to a quiet, private entrance—pouring a cup of tea, kicking off your shoes on restored hardwood floors, and letting the evening settle in.</p>`
  },
  {
    id: 'king-street-walk', slug: 'five-minutes-to-king-street',
    title: 'Five Minutes to King Street: A Walking Route Through Upper Downtown',
    excerpt: 'Skip the parking garages and follow our quiet side-street route past independent bookshops and shaded courtyards.',
    category: 'Neighborhood', cover_image: '/blog-assets/blog_king_street.jpg', cover_alt: 'Morning sunlight along historic King Street in Charleston', author,
    published_at: '2026-12-12', read_minutes: 5
  },
  {
    id: 'coffee-pastries', slug: 'best-morning-coffee-pastries-near-line-street',
    title: 'Where to Find the Best Morning Coffee and Pastries Near Line Street',
    excerpt: 'Four neighborhood bakeries and espresso bars within a ten-minute stroll of the inn, plus what to order at each.',
    category: 'Dining & Cafes', cover_image: '/blog-assets/blog_dining.jpg', cover_alt: 'Lowcountry breakfast spread with biscuits and iced coffee', author,
    published_at: '2026-12-05', read_minutes: 4
  },
  {
    id: 'restoring-line-street', slug: 'restoring-149-line-street',
    title: 'Restoring 149 Line Street: Preserving Original Pine Floors & Porches',
    excerpt: 'A closer look at the care, craft, and Charleston history behind our restored inn.',
    category: 'Inside the Inn', cover_image: '/blog-assets/blog_suite_interior.jpg', cover_alt: 'Restored Cannonborough Suite bedroom with iron bed and hardwood floors', author,
    published_at: '2026-11-28', read_minutes: 6
  },
  {
    id: 'waterfront-park', slug: 'golden-hour-waterfront-park-rainbow-row',
    title: 'Golden Hour Along Waterfront Park and Rainbow Row',
    excerpt: 'A gentle downtown walk with harbor views, historic homes, and a few favorite places to pause.',
    category: 'Day Trips', cover_image: '/blog-assets/blog_waterfront.jpg', cover_alt: 'Golden-hour view along Charleston Waterfront Park', author,
    published_at: '2026-11-19', read_minutes: 5
  },
  {
    id: 'single-house', slug: 'charleston-single-house-piazza-tradition',
    title: 'Understanding the Charleston Single House and Piazza Tradition',
    excerpt: 'Learn why Charleston homes turn sideways to the street and how their piazzas welcome the breeze.',
    category: 'Neighborhood', cover_image: '/blog-assets/blog_architecture.jpg', cover_alt: 'Historic Charleston single house with a shaded piazza', author,
    published_at: '2026-11-12', read_minutes: 6
  },
  {
    id: 'island-day-trip', slug: 'sullivans-island-vs-folly-beach',
    title: 'Fifteen Minutes to the Coast: Sullivan’s Island vs. Folly Beach',
    excerpt: 'How to choose the right barrier island for your afternoon, from quiet lighthouse dunes to lively surf piers.',
    category: 'Day Trips', cover_image: '/blog-assets/blog_beach.jpg', cover_alt: 'A quiet coastal day trip from Charleston', author,
    published_at: '2026-10-29', read_minutes: 5
  },
  {
    id: 'quiet-courtyards', slug: 'quiet-courtyards-cannonborough',
    title: 'A Quiet Courtyard Guide to Cannonborough-Elliotborough',
    excerpt: 'Find the tucked-away courtyards, shaded corners, and small gardens that make a downtown walk feel unhurried.',
    category: 'Neighborhood', cover_image: '/img/piazza.jpg', cover_alt: 'A private Charleston piazza with leafy shade', author,
    published_at: '2026-10-22', read_minutes: 5
  },
  {
    id: 'lowcountry-supper', slug: 'lowcountry-supper-near-the-inn',
    title: 'Where We Send Friends for a Lowcountry Supper',
    excerpt: 'A few welcoming places for local seafood, seasonal sides, and an easy evening close to the inn.',
    category: 'Dining & Cafes', cover_image: '/img/table-setting.jpg', cover_alt: 'A table set for a Lowcountry supper', author,
    published_at: '2026-10-15', read_minutes: 6
  },
  {
    id: 'inn-restoration', slug: 'the-details-behind-our-restoration',
    title: 'The Small Restoration Details Guests Notice First',
    excerpt: 'Original floors, thoughtful lighting, and the familiar comforts that bring an old Charleston home back to life.',
    category: 'Inside the Inn', cover_image: '/blog-assets/blog_suite_interior.jpg', cover_alt: 'Restored details in the Cannonborough Suite', author,
    published_at: '2026-10-08', read_minutes: 5
  },
  {
    id: 'harbor-evening', slug: 'an-evening-at-charleston-harbor',
    title: 'An Easy Evening Walk Along Charleston Harbor',
    excerpt: 'A relaxed route to catch the last light, watch the boats, and make it back downtown for dinner.',
    category: 'Day Trips', cover_image: '/blog-assets/blog_waterfront.jpg', cover_alt: 'Evening light along a Charleston street', author,
    published_at: '2026-10-01', read_minutes: 4
  },
  {
    id: 'king-street-shops', slug: 'independent-shops-on-king-street',
    title: 'Independent Shops to Visit on King Street',
    excerpt: 'A short list of locally loved shops for books, homewares, and a thoughtful Charleston souvenir.',
    category: 'Neighborhood', cover_image: '/blog-assets/blog_king_street.jpg', cover_alt: 'A historic storefront near King Street', author,
    published_at: '2026-09-24', read_minutes: 5
  },
  {
    id: 'brunch-near-line', slug: 'brunch-near-line-street',
    title: 'A Slow Brunch Near Line Street',
    excerpt: 'Where to linger over coffee and a good breakfast before setting out to explore downtown.',
    category: 'Dining & Cafes', cover_image: '/img/ell-dining.jpg', cover_alt: 'A sunny breakfast table in Charleston', author,
    published_at: '2026-09-17', read_minutes: 4
  },
  {
    id: 'piazza-design', slug: 'why-charleston-homes-have-piazzas',
    title: 'Why Charleston Homes Have Piazzas',
    excerpt: 'The history and everyday usefulness of the deep porches that shape life in the Lowcountry.',
    category: 'Inside the Inn', cover_image: '/blog-assets/blog_architecture.jpg', cover_alt: 'A traditional Charleston piazza', author,
    published_at: '2026-09-10', read_minutes: 6
  },
  {
    id: 'folly-day', slug: 'a-simple-day-at-folly-beach',
    title: 'A Simple Day at Folly Beach',
    excerpt: 'What to bring, where to pause, and how to fit a beach afternoon into a Charleston stay.',
    category: 'Day Trips', cover_image: '/blog-assets/blog_beach.jpg', cover_alt: 'A Charleston day trip guide', author,
    published_at: '2026-09-03', read_minutes: 5
  },
  {
    id: 'rainy-day-charleston', slug: 'rainy-day-charleston-guide',
    title: 'A Rainy Day Guide to Downtown Charleston',
    excerpt: 'Cozy coffee, galleries, and covered porches for a change of plans when the weather turns.',
    category: 'Neighborhood', cover_image: '/img/snacks.jpg', cover_alt: 'A cozy welcome at the inn', author,
    published_at: '2026-08-27', read_minutes: 5
  },
  {
    id: 'welcome-details', slug: 'a-warm-welcome-at-the-jjw-inn',
    title: 'A Warm Welcome at the JJW Inn',
    excerpt: 'The little touches we prepare before each arrival, from fresh coffee to a comfortable place to settle in.',
    category: 'Inside the Inn', cover_image: '/img/can-coffee.jpg', cover_alt: 'Coffee ready for a guest at the inn', author,
    published_at: '2026-08-20', read_minutes: 4
  },
  {
    id: 'market-morning', slug: 'charleston-market-morning',
    title: 'Make a Morning of the Charleston City Market',
    excerpt: 'A practical route for browsing local makers and finding a few favorite stops along the way.',
    category: 'Day Trips', cover_image: '/blog-assets/blog_waterfront.jpg', cover_alt: 'Historic architecture in downtown Charleston', author,
    published_at: '2026-08-13', read_minutes: 5
  },
  {
    id: 'first-time-charleston', slug: 'first-time-charleston-weekend',
    title: 'Your First Charleston Weekend: A Gentle Itinerary',
    excerpt: 'A flexible two-day plan that makes room for the waterfront, neighborhood cafes, and a restful stay.',
    category: 'Neighborhood', cover_image: '/img/window-box.jpg', cover_alt: 'A flower-filled Charleston window box', author,
    published_at: '2026-08-06', read_minutes: 7
  }
];

const apiBase = () => (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

function normalizePost(post) {
  const bundledPost = fallbackPosts.find(item => item.slug === post.slug);
  const person = typeof post.author === 'string' ? { name: post.author } : (post.author || author);
  const categoryCovers = {
    'Neighborhood': '/blog-assets/blog_king_street.jpg',
    'Dining & Cafes': '/blog-assets/blog_dining.jpg',
    'Inside the Inn': '/blog-assets/blog_suite_interior.jpg',
    'Day Trips': '/blog-assets/blog_waterfront.jpg',
    'Charleston Guides': '/blog-assets/blog_architecture.jpg'
  };
  let cover = post.cover_image || post.coverImage || bundledPost?.cover_image || categoryCovers[post.category] || '/blog-assets/featured_charleston_porch.jpg';
  if (cover.startsWith('/storage/') && apiBase()) cover = `${apiBase()}${cover}`;
  return {
    ...post,
    slug: post.slug || String(post.id || ''),
    excerpt: post.excerpt || '',
    category: post.category?.name || post.category || 'Inside the Inn',
    cover_image: cover,
    author: { name: person.name || author.name, image: person.image || person.avatar || author.image },
    published_at: post.published_at || post.created_at || new Date().toISOString(),
    read_minutes: bundledPost?.read_minutes || post.read_minutes || post.reading_time || post.reading_time_minutes || 5,
    content: post.content || post.body || ''
  };
}

function responsePosts(json) {
  const rows = Array.isArray(json) ? json : (json?.data ?? json?.posts ?? json?.items ?? []);
  return Array.isArray(rows) ? rows.map(normalizePost).filter(post => post.status !== 'draft') : [];
}

export async function getPublicPosts() {
  const base = apiBase();
  if (!base) return fallbackPosts;
  try {
    const response = await fetch(`${base}/api/v1/posts?page=1&per_page=100`, { cache: 'no-store' });
    if (!response.ok) return fallbackPosts;
    const posts = responsePosts(await response.json());
    return posts.length ? posts : [];
  } catch {
    return fallbackPosts;
  }
}

export async function getPublicPost(slug) {
  const base = apiBase();
  if (base) {
    try {
      const response = await fetch(`${base}/api/v1/posts/${encodeURIComponent(slug)}`, { cache: 'no-store' });
      if (response.ok) {
        const json = await response.json();
        const post = normalizePost(json?.data || json?.post || json);
        if (post.status !== 'draft') return post;
      }
    } catch {
      // Fall back to bundled posts while the local Laravel API is unavailable.
    }
  }
  const localPost = fallbackPosts.find(post => post.slug === slug);
  if (!localPost) return null;
  if (localPost.content) return localPost;
  return {
    ...localPost,
    content: `<p>${localPost.excerpt}</p>
<h2>Make the most of your time in Charleston</h2>
<p>${localPost.title} is one of our favorite ways to get to know the neighborhood around 149 Line Street. Take your time, look up at the porches and live oaks, and leave room for a stop that was not on the plan.</p>
<blockquote><p>Some of the best Charleston memories happen when the day has space to unfold at its own pace.</p><footer>— Seantell Dorsey, Host at The JJW Inn</footer></blockquote>
<h2>Local details worth noticing</h2>
<p>Our corner of downtown is full of independent shops, welcoming cafes, and quiet residential streets. Ask a local what is good that day, and you will often find a new place to return to on your next visit.</p>
<h2>Come back to the inn</h2>
<p>After a day exploring, return to your private entrance at the JJW Inn and settle into the comforts of your own Charleston stay.</p>`
  };
}

export function getRelatedPosts(posts, currentSlug, limit = 3) {
  return posts.filter(post => post.slug !== currentSlug).slice(0, limit);
}

export function formatDate(value) {
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(date);
}

export function articleHeadings(content) {
  if (!content) return [];
  return [...content.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((match, index) => {
    const title = match[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
    return { title, id: `section-${index + 1}` };
  });
}

export { safeArticleHtml };

export const fallbackAuthor = author;
