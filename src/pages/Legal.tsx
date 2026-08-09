import { usePageMeta } from '../components/Seo'
import { DISCORD_URL } from '../config'

const TERMS = {
  title: 'Terms of Service',
  eyebrow: 'Legal',
  sections: [
    {
      h: '1. The Service',
      p: 'THE APEX ("the network") is a Minecraft multiplayer server reachable at play.theapex.gg and this website. By connecting or purchasing you accept these terms and the network rules. We are not affiliated with Mojang or Microsoft.',
    },
    {
      h: '2. Purchases',
      p: 'Store purchases are digital goods delivered to a Minecraft account, not physical products. All purchases are final; refunds are handled case-by-case via Discord ticket within 7 days of purchase. Initiating a chargeback without contacting support suspends the associated account until resolved.',
    },
    {
      h: '3. Virtual Items & Prizes',
      p: 'Ranks, cosmetics, keys, store credit, and prize payouts have no cash value outside the network except where a cash prize is explicitly stated. Prize eligibility requires compliance with the network rules; accounts punished for cheating or boosting during a map forfeit prize eligibility.',
    },
    {
      h: '4. Conduct & Termination',
      p: 'We may suspend or permanently ban accounts that break the rules, exploit bugs, or harm the service or its players. Bans do not entitle refunds of prior purchases.',
    },
    {
      h: '5. Changes',
      p: 'Rules, prices, prize structures, and these terms can change between seasons. Material changes are announced on the website and Discord.',
    },
  ],
}

const PRIVACY = {
  title: 'Privacy Policy',
  eyebrow: 'Legal',
  sections: [
    {
      h: '1. What We Store',
      p: 'Gameplay data tied to your Minecraft UUID and username: stats (kills, deaths, streaks, votes, playtime), team membership, punishment history, and connection metadata (IP address) used for security and ban enforcement.',
    },
    {
      h: '2. What We Show Publicly',
      p: 'Leaderboards and player profiles display your username, skin, team, and gameplay statistics. We never publicly display IP addresses, punishment details, purchase history, or balances.',
    },
    {
      h: '3. Third Parties',
      p: 'Payments are processed by our store provider (e.g. Tebex) — we never see full payment details. Skin images are served by public avatar services from your public Minecraft profile. Discord linking stores only your Discord ID against your Minecraft UUID, with your consent, to deliver rewards.',
    },
    {
      h: '4. Retention & Removal',
      p: 'Stats reset with seasons; punishment and security records are retained while relevant. To request data removal beyond automatic resets, open a ticket on Discord — verified requests are honored where they do not compromise ban enforcement.',
    },
  ],
}

export default function Legal({ kind }: { kind: 'terms' | 'privacy' }) {
  const doc = kind === 'terms' ? TERMS : PRIVACY
  usePageMeta(`${doc.title} | APEX Network`)

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">{doc.eyebrow}</div>
        <h1>{doc.title}</h1>
        <p className="page-sub">Last updated August 2026. Questions? Ask in the Discord.</p>
      </div>

      <section className="block">
        <div className="section-inner">
          <div className="legal-body">
            {doc.sections.map((s) => (
              <div key={s.h}>
                <h2>{s.h}</h2>
                <p>{s.p}</p>
              </div>
            ))}
            <h2>Contact</h2>
            <p>
              All legal and support contact runs through the{' '}
              <a href={DISCORD_URL} target="_blank" rel="noreferrer" style={{ color: 'var(--gold-bright)' }}>
                official Discord
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
