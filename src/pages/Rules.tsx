import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { DISCORD_URL } from '../config'

interface RuleSection {
  id: string
  title: string
  rules: Array<{ head: string; body: string }>
  warn?: string
}

const SECTIONS: RuleSection[] = [
  {
    id: 'cheating',
    title: '1. Cheating & Unfair Advantage',
    rules: [
      { head: 'No hacked clients or unfair mods.', body: 'Any client modification that gives a combat, movement, or information advantage (kill aura, reach, velocity, x-ray, freecam, etc.) is a permanent ban.' },
      { head: 'Allowed mods.', body: 'Performance mods (Sodium/Optifine), cosmetic mods, brightness, and vanilla-parity clients such as Lunar or Badlion default settings are fine.' },
      { head: 'No macros or scripts.', body: 'Automated clicking, aim assistance, or scripted movement of any kind counts as cheating.' },
      { head: 'Alt accounts of banned players are banned on sight.', body: 'Ban evasion adds time to the original punishment.' },
    ],
    warn: 'Punishment: permanent ban for the account and known alts. Team points earned while a cheater was on the roster can be voided.',
  },
  {
    id: 'teaming',
    title: '2. Teams & Points',
    rules: [
      { head: 'Max 8 players per team.', body: 'Rosters are locked to 8. Kicking and re-inviting to rotate more than 8 active players in a fight window is boosting.' },
      { head: 'No cross-teaming.', body: 'Two teams cooperating in fights, KoTHs, or outpost defense are both liable. Truces to briefly reset a fight are not cross-teaming; fighting together is.' },
      { head: 'No boosting or kill farming.', body: 'Feeding kills with alts, arranged deaths, or trading kills to inflate points voids the points and can disqualify the team from payouts.' },
      { head: 'Team names and tags must be clean.', body: 'Offensive or impersonating names get force-renamed; repeat offenses are punished.' },
    ],
    warn: 'Prize eligibility requires a clean roster: teams with members punished for boosting or cheating during the map can be removed from Team Top payouts.',
  },
  {
    id: 'combat',
    title: '3. Combat Conduct',
    rules: [
      { head: 'Combat tag is 15 seconds.', body: 'Logging out while combat-tagged kills your player and counts as a death. This includes disconnects — plan your fights.' },
      { head: 'Bow boosting is enabled.', body: 'Intentional self-boosting is a legitimate movement technique this season.' },
      { head: 'No glitching.', body: 'Abusing blocks, hitboxes, or map geometry to hit players who cannot hit you, or to enter unintended areas, is punishable.' },
      { head: 'Spawn rules.', body: 'Spawn is a safe zone. Abusing safe-zone edges to escape fights repeatedly (spawn hugging) may be enforced at staff discretion.' },
    ],
  },
  {
    id: 'chat',
    title: '4. Chat & Community',
    rules: [
      { head: 'Competitive trash talk is fine. Hate is not.', body: 'Racism, homophobia, threats, doxxing, or targeted harassment are punished harshly — in-game and on Discord.' },
      { head: 'No advertising.', body: 'Server IPs, Discord invites, or content that pulls players elsewhere. Sharing your own stream of Apex gameplay is welcome.' },
      { head: 'No scamming outside the game.', body: 'In-game scamming (trades, deals) is part of the game. Real-money scams, account trading, and phishing are bannable.' },
      { head: 'English or your team channel.', body: 'Public chat is English; use team or private channels for anything else so moderation stays possible.' },
    ],
  },
  {
    id: 'economy',
    title: '5. Economy & IRL Trading',
    rules: [
      { head: 'No real-money trading.', body: 'Buying or selling in-game items, accounts, teams, or services for real money (outside the official store) is a permanent ban.' },
      { head: 'Exploits must be reported.', body: 'Duplication or economy exploits must be reported in Discord. Abusing one before reporting wipes the gains and punishes the account.' },
      { head: 'Refunds & store issues.', body: 'Store problems are handled through Discord tickets, not chargebacks. Chargebacks trigger an automatic network ban until resolved.' },
    ],
  },
  {
    id: 'appeals',
    title: '6. Punishments & Appeals',
    rules: [
      { head: 'All punishments are logged.', body: 'Mutes, kicks, and bans include a reason and are reviewable by senior staff.' },
      { head: 'Appeal in Discord.', body: 'Open a ticket in the Discord within 7 days. Include your in-game name and what happened — evidence reviews are honest, both ways.' },
      { head: 'Staff decisions are final after review.', body: 'A senior-staff-reviewed appeal closes the case. Harassing staff about closed cases is itself punishable.' },
    ],
  },
]

export default function Rules() {
  usePageMeta('Rules | APEX Network', 'Competitive ruleset for THE APEX — cheating, teaming, combat conduct, chat, economy, and appeals.')

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Play Fair. Fight Hard.</div>
        <h1>Network Rules</h1>
        <p className="page-sub">
          These rules keep a $1,200 competitive map honest. Not knowing them is not a defense — if you are
          unsure whether something is allowed, ask in Discord before you do it.
        </p>
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="rules-layout">
            <nav className="rules-toc" aria-label="Rule sections">
              {SECTIONS.map((s) => (
                <a key={s.id} href={`#${s.id}`}>
                  {s.title.replace(/^\d+\.\s/, '')}
                </a>
              ))}
            </nav>
            <div>
              {SECTIONS.map((s) => (
                <div className="rule-section" id={s.id} key={s.id}>
                  <h2>{s.title}</h2>
                  <ul>
                    {s.rules.map((r) => (
                      <li key={r.head}>
                        <b>{r.head}</b> {r.body}
                      </li>
                    ))}
                  </ul>
                  {s.warn && (
                    <div className="rule-warn">
                      <b>Enforcement:</b> {s.warn}
                    </div>
                  )}
                </div>
              ))}
              <div className="fairplay">
                Questions about a specific situation, or want to report a player? Open a ticket in the{' '}
                <a href={DISCORD_URL} target="_blank" rel="noreferrer" style={{ color: 'var(--gold-bright)' }}>
                  Discord
                </a>{' '}
                with evidence (video preferred). Reports are reviewed by senior staff.
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
