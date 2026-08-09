import { Link } from 'react-router-dom'
import { usePageMeta } from '../components/Seo'

export default function NotFound() {
  usePageMeta('Not Found | APEX Network', undefined, { robots: 'noindex, follow' })

  return (
    <div className="notfound">
      <div className="code">404</div>
      <p>That page fell out of the world.</p>
      <Link className="btn btn-gold" to="/">
        Back To Spawn
      </Link>
    </div>
  )
}
