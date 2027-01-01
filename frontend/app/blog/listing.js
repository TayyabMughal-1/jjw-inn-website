'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import styles from './blog.module.css';
import { formatDate } from './data';

const filters = [
  ['all', 'All Posts'],
  ['neighborhood', 'Neighborhood'],
  ['dining', 'Dining & Cafes'],
  ['inn', 'Inside the Inn'],
  ['day-trips', 'Day Trips']
];

function categoryKey(value) {
  const key = String(value || '').toLowerCase();
  if (key.includes('dining') || key.includes('cafe')) return 'dining';
  if (key.includes('inn') || key.includes('interior')) return 'inn';
  if (key.includes('trip') || key.includes('coast')) return 'day-trips';
  return 'neighborhood';
}

function ArticleCard({ post }) {
  return <Link href={`/blog/${post.slug}`} className={styles.card}>
    <div className={styles.cardImage}><img src={post.cover_image} alt={post.cover_alt || post.title} loading="lazy" /></div>
    <div className={styles.cardBody}>
      <div className={styles.cardCopy}><div className={styles.cardEyebrow}><span className={styles.category}>{post.category}</span><time dateTime={post.published_at}>{formatDate(post.published_at)}</time></div><h2>{post.title}</h2><p>{post.excerpt}</p></div>
    </div>
  </Link>;
}

export default function BlogListing({ posts }) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 12;
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('category');
    if (requested) {
      const key = categoryKey(requested);
      setCategory(filters.some(([value]) => value === key) ? key : 'all');
    }
    const requestedSearch = params.get('search') || params.get('q');
    if (requestedSearch) setQuery(requestedSearch);
  }, []);
  const matching = useMemo(() => posts.filter(post => {
    const matchesCategory = category === 'all' || categoryKey(post.category) === category;
    const needle = query.trim().toLowerCase();
    const matchesText = !needle || `${post.title} ${post.excerpt} ${post.category}`.toLowerCase().includes(needle);
    return matchesCategory && matchesText;
  }), [posts, category, query]);
  const visiblePosts = matching.slice(0, page * pageSize);
  const setFilter = value => { setCategory(value); setPage(1); };
  const setSearch = value => { setQuery(value); setPage(1); };

  return <main>
    <section className={styles.introSection}>
      <div className={styles.intro}>
        <div className={styles.eyebrow}><span className={styles.materialIcon} aria-hidden="true">auto_stories</span> Insights &amp; Articles</div>
        <h1>Stories from Charleston &amp; the JJW Inn</h1>
        <p>Neighborhood guides, Lowcountry dining recommendations, and notes on life at 149 Line Street.</p>
      </div>
    </section>

    <section className={styles.filterSection} aria-label="Filter blog articles">
      <div className={styles.filterRow}>
        <div className={styles.filterPills} role="group" aria-label="Filter articles by category">
          {filters.map(([value, label]) => <button key={value} type="button" className={category === value ? styles.filterActive : styles.filterButton} aria-pressed={category === value} onClick={() => setFilter(value)}>{label}</button>)}
        </div>
        <label className={styles.searchBox}><span className={styles.materialIcon} aria-hidden="true">search</span><span className={styles.srOnly}>Search articles</span><input type="search" value={query} onChange={event => setSearch(event.target.value)} placeholder="Search articles..." /></label>
      </div>
    </section>

    <section className={styles.resultsSection} aria-label="Blog posts">
      {visiblePosts.length ? <div className={styles.grid}>{visiblePosts.map(post => <ArticleCard key={post.slug} post={post} />)}</div> : <div className={styles.empty}>{posts.length ? "No stories match that search. Try another phrase or category." : "New stories are on the way. Please check back soon."}</div>}
      {visiblePosts.length < matching.length && <div className={styles.loadMoreWrap}><button type="button" className={styles.loadMore} onClick={() => setPage(value => value + 1)}>Load more articles <span className={styles.materialIcon} aria-hidden="true">expand_more</span></button><span className={styles.loadMoreCount}>Showing {visiblePosts.length} of {matching.length}</span></div>}
    </section>
  </main>;
}
