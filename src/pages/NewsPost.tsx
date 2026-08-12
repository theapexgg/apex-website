import { Link, useParams } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { DISCORD_URL, SITE_URL } from '../config'
import { getNews, getNewsPost } from '../lib/api'
import { formatDate } from '../lib/format'
import { useAsync } from '../lib/useAsync'

function ArticleSkeleton() {
  return (
    <div className="article-skeleton" aria-hidden="true">
      <div className="skeleton-bar" style={{ width: 100, height: 14 }} />
      <div className="skeleton-bar" style={{ width: '75%', height: 36, marginTop: 20 }} />
      <div className="skeleton-bar" style={{ width: '90%', height: 16, marginTop: 18 }} />
      <div className="article article--frame" style={{ marginTop: 28 }}>
        <div className="skeleton-bar" style={{ width: '100%', height: 14 }} />
        <div className="skeleton-bar" style={{ width: '95%', height: 14, marginTop: 12 }} />
        <div className="skeleton-bar" style={{ width: '88%', height: 14, marginTop: 12 }} />
        <div className="skeleton-bar" style={{ width: '70%', height: 14, marginTop: 12 }} />
      </div>
    </div>
  )
}

export default function NewsPostPage() {
  const { slug = '' } = useParams()
  const post = useAsync(() => getNewsPost(slug), `news-${slug}`)
  const allNews = useAsync(getNews, 'news-list')
  const missing = !post.loading && !post.data

  const related =
    allNews.data
      ?.filter((p) => p.slug !== slug)
      .slice(0, 2) ?? []

  usePageMeta(
    post.data ? `${post.data.title} | APEX Network` : missing ? 'Not Found | APEX Network' : 'News | APEX Network',
    post.data?.excerpt,
    missing
      ? { robots: 'noindex, follow' }
      : post.data
        ? {
            jsonLd: {
              '@context': 'https://schema.org',
              '@type': 'NewsArticle',
              headline: post.data.title,
              description: post.data.excerpt,
              datePublished: post.data.date,
              dateModified: post.data.date,
              mainEntityOfPage: `${SITE_URL}/news/${post.data.slug}`,
              image: [`${SITE_URL}/icon-512.png`],
              author: {
                '@type': 'Organization',
                name: 'APEX Network',
                url: SITE_URL,
              },
              publisher: {
                '@type': 'Organization',
                name: 'APEX Network',
                logo: {
                  '@type': 'ImageObject',
                  url: `${SITE_URL}/logo.png`,
                },
              },
            },
          }
        : undefined,
  )

  if (missing) {
    return (
      <div className="notfound">
        <div className="code">404</div>
        <p>That announcement does not exist.</p>
        <Link className="btn btn-gold" to="/news">
          Back To News
        </Link>
      </div>
    )
  }

  return (
    <>
      <div className="page-hero page-hero--article">
        <Link className="view-all article-back" to="/news">
          &larr; All News
        </Link>

        {post.loading && <ArticleSkeleton />}

        {post.data && (
          <>
            <div className="article-meta">
              <span className={`announce-tag tag-${post.data.tag.toLowerCase()}`}>{post.data.tag}</span>
              <span className="announce-date">{formatDate(post.data.date)}</span>
            </div>
            <h1>{post.data.title}</h1>
            <p className="article-deck">{post.data.excerpt}</p>
          </>
        )}
      </div>

      {post.data && (
        <section className="block">
          <div className="section-inner article-layout">
            <Reveal>
              <div className="article article--frame">
                {post.data.body.map((para, i) => (
                  <p key={`${post.data!.slug}-${i}`}>{para}</p>
                ))}
              </div>
            </Reveal>

            <Reveal>
              <div className="article-cta">
                <div>
                  <div className="article-cta-label">Get ready</div>
                  <p className="article-cta-copy">Rosters, schedules, and SOTW callouts live in Discord.</p>
                </div>
                <div className="article-cta-actions">
                  <a className="btn btn-gold" href={DISCORD_URL} target="_blank" rel="noreferrer">
                    Join Discord
                  </a>
                  <Link className="btn btn-ghost" to="/news">
                    All News
                  </Link>
                </div>
              </div>
            </Reveal>

            {related.length > 0 && (
              <Reveal>
                <div className="news-related">
                  <div className="section-head">
                    <div>
                      <div className="section-eyebrow">Keep reading</div>
                      <div className="section-title">Related</div>
                    </div>
                  </div>
                  <div className="news-related-grid">
                    {related.map((item) => (
                      <Link className="announce-card" to={`/news/${item.slug}`} key={item.slug}>
                        <div className="announce-meta">
                          <span className={`announce-tag tag-${item.tag.toLowerCase()}`}>{item.tag}</span>
                          <span className="announce-date">{formatDate(item.date)}</span>
                        </div>
                        <div className="announce-title">{item.title}</div>
                        <div className="announce-body">{item.excerpt}</div>
                      </Link>
                    ))}
                  </div>
                </div>
              </Reveal>
            )}
          </div>
        </section>
      )}
    </>
  )
}
