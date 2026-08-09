import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { getNews } from '../lib/api'
import { formatDate } from '../lib/format'
import { useAsync } from '../lib/useAsync'

export default function News() {
  usePageMeta('News | APEX Network', 'Announcements, updates, and events from THE APEX network.')

  const news = useAsync(getNews, 'news-list')

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Announcements</div>
        <h1>News</h1>
        <p className="page-sub">Season launches, balance updates, events, and payout announcements.</p>
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="news-list">
            {(news.data ?? []).map((post) => (
              <Link className="news-item" to={`/news/${post.slug}`} key={post.slug}>
                <div className="announce-meta" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.5rem' }}>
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
        </Reveal>
      </section>
    </>
  )
}
