import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { getNews } from '../lib/api'
import { formatDate } from '../lib/format'
import { useAsync } from '../lib/useAsync'

function NewsSkeleton() {
  return (
    <div className="news-skeleton" aria-hidden="true">
      <div className="news-featured news-featured--skeleton">
        <div className="skeleton-bar" style={{ width: 72, height: 18 }} />
        <div className="skeleton-bar" style={{ width: '70%', height: 28, marginTop: 16 }} />
        <div className="skeleton-bar" style={{ width: '90%', height: 14, marginTop: 14 }} />
        <div className="skeleton-bar" style={{ width: '55%', height: 14, marginTop: 8 }} />
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <div className="news-item news-item--skeleton" key={i}>
          <div className="skeleton-bar" style={{ width: 64, height: 16 }} />
          <div style={{ flex: 1 }}>
            <div className="skeleton-bar" style={{ width: `${55 + ((i * 17) % 25)}%`, height: 18 }} />
            <div className="skeleton-bar" style={{ width: '85%', height: 12, marginTop: 10 }} />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function News() {
  usePageMeta('News | APEX Network', 'Announcements, updates, and events from THE APEX network.')

  const news = useAsync(getNews, 'news-list')
  const posts = news.data ?? []
  const featured = posts[0]
  const archive = posts.slice(1)

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Announcements</div>
        <h1>News</h1>
        <p className="page-sub">Season launches, balance updates, events, and payout announcements.</p>
      </div>

      <section className="block">
        <Reveal className="section-inner">
          {news.loading && <NewsSkeleton />}

          {!news.loading && featured && (
            <div className="news-hub">
              <Link className="news-featured" to={`/news/${featured.slug}`}>
                <div className="announce-meta">
                  <span className={`announce-tag tag-${featured.tag.toLowerCase()}`}>{featured.tag}</span>
                  <span className="announce-date">{formatDate(featured.date)}</span>
                </div>
                <div className="news-featured-title">{featured.title}</div>
                <p className="news-featured-excerpt">{featured.excerpt}</p>
                <span className="news-featured-cta">
                  Read announcement <span aria-hidden="true">&rarr;</span>
                </span>
              </Link>

              {archive.length > 0 && (
                <div className="news-list">
                  {archive.map((post) => (
                    <Link className="news-item" to={`/news/${post.slug}`} key={post.slug}>
                      <div className="ni-meta">
                        <span className={`announce-tag tag-${post.tag.toLowerCase()}`}>{post.tag}</span>
                        <span className="announce-date">{formatDate(post.date)}</span>
                      </div>
                      <div>
                        <div className="ni-title">{post.title}</div>
                        <div className="ni-excerpt">{post.excerpt}</div>
                      </div>
                      <span className="ni-arrow" aria-hidden="true">
                        &rarr;
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </Reveal>
      </section>
    </>
  )
}
