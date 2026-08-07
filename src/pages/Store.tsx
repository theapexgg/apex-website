import { useEffect } from 'react'
import { STORE_URL } from '../config'

/** /store is not a page — hard-redirect to the Tebex store. */
export default function Store() {
  useEffect(() => {
    window.location.replace(STORE_URL)
  }, [])

  return (
    <main className="page" style={{ minHeight: '50vh', display: 'grid', placeItems: 'center' }}>
      <p>
        Redirecting to the store…{' '}
        <a href={STORE_URL}>store.theapex.gg</a>
      </p>
    </main>
  )
}
