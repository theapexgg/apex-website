import { Link, useParams } from 'react-router-dom'
import { usePageMeta } from '../components/Seo'
import { getNewsPost } from '../lib/api'
import { formatDate } from '../lib/format'
import { useAsync } from '../lib/useAsync'

export default function NewsPostPage() {
  const { slug = '' } = useParams()
  const post = useAsync(() => getNewsPost(slug), `news-${slug}`)

  usePageMeta(post.data ? `${post.data.title} | THE APEX` : 'News | THE APEX', post.data?.excerpt)

  if (!post.loading && !post.data) {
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
      <div className="page-hero">
        {post.data && (
          <>
            <div className="article-meta" style={{ display: 'flex', gap: '1rem', marginBottom: '1.2rem' }}>
              <span className={`announce-tag tag-${post.data.tag.toLowerCase()}`}>{post.data.tag}</span>
              <span className="announce-date">{formatDate(post.data.date)}</span>
            </div>
            <h1>{post.data.title}</h1>
          </>
        )}
      </div>

      <section className="block">
        <div className="section-inner">
          <div className="article">
            {post.data?.body.map((para) => <p key={para.slice(0, 32)}>{para}</p>)}
            <Link className="view-all" to="/news">
              &larr; All News
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
