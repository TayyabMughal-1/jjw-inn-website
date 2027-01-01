import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BlogShell } from '../chrome';
import ShareActions from '../share-actions';
import styles from '../blog.module.css';
import '../blog-blocks.css';
import { articleHeadings, fallbackAuthor, formatDate, getPublicPost, getPublicPosts, getRelatedPosts, safeArticleHtml } from '../data';

const initials = name => String(name || '').split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();

function AuthorPhoto({ author }) {
  return author.image ? <img src={author.image} alt="" /> : <span className={styles.authorInitials} aria-hidden="true">{initials(author.name)}</span>;
}

function AuthorBox({ author }) {
  const links = [['Website', author.website_url], ['Instagram', author.instagram_url], ['LinkedIn', author.linkedin_url]].filter(([, href]) => /^https?:\/\//i.test(href || ''));
  return <section className={styles.authorBox} aria-label="About the author">
    <AuthorPhoto author={author} />
    <div><small>Written by</small><h2>{author.name}</h2>{author.job_title && <b>{author.job_title}</b>}{author.bio && <p>{author.bio}</p>}
      {links.length > 0 && <div className={styles.authorLinks}>{links.map(([label, href]) => <a key={label} href={href} target="_blank" rel="noopener noreferrer">{label}</a>)}</div>}</div>
  </section>;
}

function RelatedPosts({ posts }) {
  return <div className={styles.grid}>{posts.map(item => <Link key={item.slug} href={`/blog/${item.slug}`} className={styles.card}>
    <div className={styles.cardImage}><img src={item.cover_image} alt={item.cover_alt || item.title} loading="lazy" /></div>
    <div className={styles.cardBody}><div className={styles.cardCopy}><span className={styles.category}>{item.category}</span><h2>{item.title}</h2><p>{item.excerpt}</p></div><div className={styles.postMeta}><time dateTime={item.published_at}>{formatDate(item.published_at)}</time><span>{item.read_minutes} min read</span></div></div>
  </Link>)}</div>;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getPublicPost(slug);
  if (!post) return { title: 'Blog story | JJW Inn', description: 'Stories from Charleston and the Jonathan Jasper Wright Inn.' };
  const title = post.meta_title || `${post.title} | JJW Inn Blog`;
  const description = post.meta_description || post.excerpt;
  const url = post.canonical_url || `https://www.jjwinn.com/blog/${encodeURIComponent(post.slug)}`;
  const image = post.cover_image?.startsWith('/') ? `https://www.jjwinn.com${post.cover_image}` : post.cover_image;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'article', title, description, url, images: image ? [image] : undefined, publishedTime: post.published_at }
  };
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params;
  const post = await getPublicPost(slug);
  if (!post) notFound();
  const allPosts = await getPublicPosts();
  const relatedPosts = getRelatedPosts(allPosts, post.slug);
  const headings = articleHeadings(post.content);
  const author = post.author || fallbackAuthor;

  return <BlogShell>
    <main>
      <article>
        <header className={styles.articleHeader}>
          <nav aria-label="Breadcrumb" className={styles.breadcrumbs}>
            <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/blog">Blog</Link><span aria-hidden="true">/</span><Link href={`/blog?category=${encodeURIComponent(post.category)}`}>{post.category}</Link><span aria-hidden="true">/</span><span>{post.title}</span>
          </nav>
          <div className={styles.articleIntro}>
            <span className={styles.category}>{post.category}</span>
            <h1>{post.title}</h1>
            <p>{post.excerpt}</p>
            <div className={styles.articleMeta}>
              <div className={styles.author}><AuthorPhoto author={author} /><div><b>{author.name}</b><span>{formatDate(post.published_at)} · {post.read_minutes} min read</span></div></div>
              <ShareActions title={post.title} />
            </div>
          </div>
          <div className={styles.heroImage}><img src={post.cover_image} alt={post.cover_alt || post.title} /></div>
        </header>

        <div className={styles.articleLayout}>
          <aside className={styles.articleAside}>
            {headings.length > 0 && <div className={styles.toc}><h2>On This Page</h2><nav aria-label="Table of contents">{headings.map(heading => <a key={heading.id} href={`#${heading.id}`}>{heading.title}</a>)}</nav></div>}
            <section className={styles.stayCallout}>
              <h2>Plan your Charleston stay</h2>
              <p>Two private suites at 149 Line Street, steps from Cannonborough’s best cafes.</p>
              <Link href="/accommodations" data-book="">Check availability</Link>
            </section>
          </aside>
          <div className={styles.articleBody}><div className="blog-content" dangerouslySetInnerHTML={{ __html: safeArticleHtml(post.content) }} />{(author.bio || author.job_title) && <AuthorBox author={author} />}</div>
        </div>
      </article>

      {relatedPosts.length > 0 && <section className={styles.relatedSection}>
        <h2 className={styles.relatedHeading}>More stories from the JJW Inn</h2>
        <RelatedPosts posts={relatedPosts} />
        <Link className={styles.backLink} href="/blog">← Back to all stories</Link>
      </section>}
    </main>
  </BlogShell>;
}
