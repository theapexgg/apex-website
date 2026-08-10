import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { DISCORD_URL, SEASON } from '../config'

interface RuleSection {
  id: string
  title: string
  rules: Array<{ head: string; body: string }>
  warn?: string
}

const SECTIONS: RuleSection[] = [
  {
    id: 'cheating',
    title: '1. Cheating',
    rules: [
      {
        head: 'No hacks.',
        body: 'Any client, mod, or external tool that gives a combat, movement, or info advantage (killaura, reach, velocity, xray, freecam, etc.) is a permanent ban.',
      },
      {
        head: 'Allowed mods.',
        body: 'Performance (Sodium, Optifine), cosmetics, brightness, and default Lunar / Badlion settings are fine. If it helps you fight or see things you shouldn\'t, it\'s not allowed.',
      },
      {
        head: 'No macros or scripts.',
        body: 'Autoclickers, aim assists, and scripted movement count as cheating.',
      },
      {
        head: 'No ban evasion.',
        body: 'Alts of banned players are banned on sight. Evading adds time to the original ban.',
      },
    ],
    warn: 'Permanent ban on the account and known alts. Points earned while a cheater was on your roster can be wiped.',
  },
  {
    id: 'teaming',
    title: '2. Teams',
    rules: [
      {
        head: `Max ${SEASON.teamSize} per team.`,
        body: 'Rosters are hard-capped. Kicking / re-inviting to run more than that in a fight is boosting.',
      },
      {
        head: 'No cross-teaming.',
        body: 'Two teams fighting together in PvP, KoTH, or outposts get both punished. Brief truces to reset a fight are fine — stacking together is not.',
      },
      {
        head: 'No boosting.',
        body: 'Feeding kills with alts, arranged deaths, or trading kills to farm points voids those points and can kick the team off payouts.',
      },
      {
        head: 'Clean names.',
        body: 'Offensive or impersonating team names / tags get force-renamed. Repeat = punish.',
      },
    ],
    warn: `Team Top payouts require a clean roster. Members banned for cheating or boosting during the map can knock the team out of prize eligibility.`,
  },
  {
    id: 'combat',
    title: '3. Combat',
    rules: [
      {
        head: 'Combat tag is 15 seconds.',
        body: 'Logging out while tagged kills you. Same for disconnects.',
      },
      {
        head: 'Bow boosting is allowed.',
        body: 'Self-boosting with a bow is a legitimate movement tech this map.',
      },
      {
        head: 'No glitching.',
        body: 'Don\'t abuse blocks, hitboxes, or map geometry to hit people who can\'t hit you, or to get into places you shouldn\'t be.',
      },
      {
        head: 'Spawn is safe.',
        body: 'Don\'t sit on the safe-zone edge to cheese fights. Repeated spawn hugging can get you punished.',
      },
    ],
  },
  {
    id: 'chat',
    title: '4. Chat',
    rules: [
      {
        head: 'Trash talk is fine. Hate isn\'t.',
        body: 'Racism, homophobia, threats, doxxing, and targeted harassment get you muted or banned — in-game and on Discord.',
      },
      {
        head: 'No advertising.',
        body: 'Other server IPs, Discords, or anything pulling players off Apex. Streaming Apex is fine.',
      },
      {
        head: 'In-game scams are on you.',
        body: 'Bad trades and deals are part of the game. IRL money scams, account trading, and phishing are bans.',
      },
      {
        head: 'Public chat is English.',
        body: 'Use team / private chat for other languages so staff can moderate.',
      },
    ],
  },
  {
    id: 'economy',
    title: '5. Economy',
    rules: [
      {
        head: 'No IRL trading.',
        body: 'Buying or selling items, accounts, teams, or services for real money outside the official store is a permanent ban.',
      },
      {
        head: 'Report exploits.',
        body: 'Dupes and economy bugs go to Discord. Using one before reporting wipes the gains and gets you punished.',
      },
      {
        head: 'Store issues = Discord ticket.',
        body: 'Don\'t chargeback. Chargebacks ban the account until it\'s sorted.',
      },
    ],
  },
  {
    id: 'appeals',
    title: '6. Punishments & Appeals',
    rules: [
      {
        head: 'Punishments are logged.',
        body: 'Mutes, kicks, and bans have a reason and can be reviewed by senior staff.',
      },
      {
        head: 'Appeal in Discord.',
        body: 'Open a ticket within 7 days. Include your IGN and what happened. Video helps.',
      },
      {
        head: 'Reviewed appeals are final.',
        body: 'Once senior staff closes it, stop arguing. Harassing staff about closed cases is punishable.',
      },
    ],
  },
]

export default function Rules() {
  usePageMeta(
    'Rules | APEX Network',
    'Server rules for THE APEX — cheating, teams, combat, chat, economy, and appeals.',
  )

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Rules</div>
        <h1>Network Rules</h1>
        <p className="page-sub">
          Break them and you get punished. Not knowing a rule isn't an excuse — ask in Discord if
          you're unsure.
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
                      <b>Punishment:</b> {s.warn}
                    </div>
                  )}
                </div>
              ))}
              <div className="fairplay">
                Report players or ask about a grey area in{' '}
                <a href={DISCORD_URL} target="_blank" rel="noreferrer" style={{ color: 'var(--gold-bright)' }}>
                  Discord
                </a>
                . Video evidence preferred.
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
