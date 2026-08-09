import { usePageMeta } from '../components/Seo'
import { REALMS } from '../config'

/**
 * Isolated card-language sandbox — does not mutate the live site theme.
 * Open /lab to compare samples side-by-side.
 */
export default function Lab() {
  usePageMeta('Card Lab | APEX', 'Isolated Scope card language samples — live site unchanged.')

  return (
    <div className="lab">
      <header className="lab-head">
        <p className="lab-kicker">Design sandbox</p>
        <h1 className="lab-title">Card language samples</h1>
        <p className="lab-lede">
          Live site stays on the current cards. These rows are self-contained mocks — pick a direction
          here, then we port only that treatment.
        </p>
      </header>

      <section className="lab-row">
        <div className="lab-row-meta">
          <h2>A · Current site</h2>
          <p>What Home / News use today — gold wash + faint border.</p>
        </div>
        <div className="lab-samples">
          <article className="lab-card lab-card--current">
            <span className="lab-chip">Update</span>
            <h3>Announcement sample</h3>
            <p>Network-wide news tile using the existing muddy gold wash.</p>
          </article>
          <article className="lab-card lab-card--current lab-card--realmish">
            <span className="lab-tagline">{REALMS[0].tagline}</span>
            <h3 className="lab-realm-name">{REALMS[0].name}</h3>
            <p>{REALMS[0].description}</p>
          </article>
        </div>
      </section>

      <section className="lab-row">
        <div className="lab-row-meta">
          <h2>B · Quiet solid</h2>
          <p>Solid #161209, stronger gold border. Realm: thin copper spine. No pills / cream wash.</p>
        </div>
        <div className="lab-samples">
          <article className="lab-card lab-card--quiet">
            <span className="lab-chip">Update</span>
            <h3>Announcement sample</h3>
            <p>Cleaner ground, same Apex type — no yellow haze.</p>
          </article>
          <article className="lab-card lab-card--quiet lab-card--quiet-realm">
            <span className="lab-tagline">{REALMS[0].tagline}</span>
            <h3 className="lab-realm-name">{REALMS[0].name}</h3>
            <p>{REALMS[0].description}</p>
          </article>
        </div>
      </section>

      <section className="lab-row">
        <div className="lab-row-meta">
          <h2>C · Hairline</h2>
          <p>Solid surface + top accent only. Cream hairline for network, copper→gold for realm.</p>
        </div>
        <div className="lab-samples">
          <article className="lab-card lab-card--hairline lab-card--hairline-net">
            <span className="lab-chip">Update</span>
            <h3>Announcement sample</h3>
            <p>Accent lives on the edge, not in the fill.</p>
          </article>
          <article className="lab-card lab-card--hairline lab-card--hairline-realm">
            <span className="lab-tagline">{REALMS[1].tagline}</span>
            <h3 className="lab-realm-name">{REALMS[1].name}</h3>
            <p>{REALMS[1].description}</p>
          </article>
        </div>
      </section>

      <section className="lab-row">
        <div className="lab-row-meta">
          <h2>D · Soft fade</h2>
          <p>Store copper/cream as atmosphere gradients — no hard spine, no pills.</p>
        </div>
        <div className="lab-samples">
          <article className="lab-card lab-card--fade lab-card--fade-net">
            <span className="lab-chip">Update</span>
            <h3>Announcement sample</h3>
            <p>Barely-there cream wash on solid ground.</p>
          </article>
          <article className="lab-card lab-card--fade lab-card--fade-realm">
            <span className="lab-tagline">{REALMS[1].tagline}</span>
            <h3 className="lab-realm-name lab-realm-name--logo">{REALMS[1].name}</h3>
            <p>{REALMS[1].description}</p>
          </article>
        </div>
      </section>

      <section className="lab-row">
        <div className="lab-row-meta">
          <h2>E · Store literal</h2>
          <p>What we tried first — cream wash, thick copper spine, REALM pill. Kept here for contrast.</p>
        </div>
        <div className="lab-samples">
          <article className="lab-card lab-card--store-net">
            <span className="lab-scope lab-scope--net">Network</span>
            <h3>Announcement sample</h3>
            <p>Full store hub chrome applied to a news tile.</p>
          </article>
          <article className="lab-card lab-card--store-realm">
            <span className="lab-scope lab-scope--realm">Realm</span>
            <span className="lab-tagline">{REALMS[0].tagline}</span>
            <h3 className="lab-realm-name lab-realm-name--logo">{REALMS[0].name}</h3>
            <p>{REALMS[0].description}</p>
          </article>
        </div>
      </section>
    </div>
  )
}
