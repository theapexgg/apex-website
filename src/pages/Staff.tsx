import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { SkinImg } from '../components/SkinImg'
import { DISCORD_URL } from '../config'
import { STAFF } from '../data/staff'
import { preferredSkinId } from '../lib/skin'

export default function Staff() {
  usePageMeta('Staff | APEX Network', 'The team behind THE APEX, plus how to reach support, report players, and appeal punishments.')

  const groups = ['Management', 'Staff'] as const

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">The Team</div>
        <h1>Staff &amp; Support</h1>
        <p className="page-sub">
          Reports, punishment appeals, store issues, and team support all run through Discord
          tickets — that keeps everything logged and reviewable.
        </p>
        <div className="cta-row" style={{ justifyContent: 'flex-start', marginTop: '1.75rem', opacity: 1, animation: 'none' }}>
          <a className="btn btn-solid" href={DISCORD_URL} target="_blank" rel="noreferrer">
            Open A Ticket On Discord
          </a>
        </div>
      </div>

      {groups.map((group) => (
        <section className="block" key={group}>
          <Reveal className="section-inner">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">{group === 'Management' ? 'Network' : 'Moderation'}</div>
                <div className="section-title">{group}</div>
              </div>
            </div>
            <div className="staff-grid">
              {STAFF.filter((s) => s.group === group).map((s) => (
                <Link
                  className="staff-card"
                  key={s.name}
                  to={`/players/${encodeURIComponent(s.name)}`}
                >
                  <div className="staff-skin">
                    <SkinImg
                      id={preferredSkinId(s.uuid, s.name)}
                      kind="bust"
                      alt={`${s.name} skin`}
                      width={144}
                      height={233}
                      loading="lazy"
                    />
                  </div>
                  <div className="staff-name">{s.name}</div>
                  <div className="staff-role">{s.role}</div>
                </Link>
              ))}
            </div>
          </Reveal>
        </section>
      ))}
    </>
  )
}
