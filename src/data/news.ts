import type { NewsPost } from '../types'

export const NEWS: NewsPost[] = [
  {
    slug: 'season-3-launch',
    title: 'Season 3 Launches Friday, August 21',
    tag: 'Launch',
    date: '2026-08-09',
    excerpt:
      'SOTW goes live Friday, August 21 at 20:00 CEST — $1,200 prize pool, 8-man Teams, weekly sprints.',
    body: [
      'Season 3 of THE APEX launches Friday, August 21 at 20:00 CEST. Start-of-the-world kicks off a 4-week map with a $1,200 prize pool in cash and store credit, paid through Team Top and weekly sprints.',
      'Teams are capped at 8 members. Every kill earns 4 points for your team, KoTH captures and outpost control add objective pressure, and weekly sprint payouts keep every week worth fighting for — not just the final standings.',
      'Get your roster ready in Discord and be online at SOTW. Rosters stay open — join, leave, or rebuild whenever you need.',
      'Europe-hosted, free to play, and built to reward organized teams over wallet warriors. See you on the map.',
    ],
  },
  {
    slug: 'clans-renamed-to-teams',
    title: 'Clans Renamed to Teams',
    tag: 'Update',
    date: '2026-07-30',
    excerpt:
      'All systems, commands, and GUIs now use "Teams" instead of "Clans" for a cleaner, more competitive identity.',
    body: [
      'Across the entire network, "Clans" are now "Teams". Every command, GUI, scoreboard line, and leaderboard has been renamed — /clan is now /team, Clan Top is Team Top, and so on. Old command aliases keep working, so muscle memory will not get anyone killed.',
      'This is more than cosmetics: the competitive identity of THE APEX is team-based point warfare, and the naming now matches how the game is actually played.',
      'Nothing about your existing rosters, points, or history changes. If you spot a leftover "clan" label anywhere, report it in Discord for a small reward.',
    ],
  },
  {
    slug: 'kill-payouts-removed',
    title: 'Individual Kill Payouts Removed',
    tag: 'Economy',
    date: '2026-07-26',
    excerpt:
      'To prevent stat-boosting, cash prizes now flow entirely through Team Top rankings — rewarding real map performance.',
    body: [
      'Individual kill payouts created the wrong incentive: boosting stats in safe fights instead of contesting objectives. Effective Season 3, all cash prizes flow through Team Top rankings.',
      'Kills still matter — every kill feeds your team 4 points — but the payout structure now rewards coordinated map control: KoTHs, outposts, and consistent weekly performance.',
      'The Top Kills and Top Killstreak leaderboards remain, purely for bragging rights. Top voters continue to earn monthly store credit.',
    ],
  },
  {
    slug: 'weekly-sprints',
    title: 'Weekly Sprints: $150 On The Line Every Week',
    tag: 'Event',
    date: '2026-07-22',
    excerpt:
      'Each of the four map weeks pays out $110 to the top sprint team and $40 to second — $600 of the pool is weekly.',
    body: [
      'Half of the Season 3 prize pool is decided week by week. Every Monday at 00:00 CEST the sprint counter resets; the team with the most sprint points by Sunday night takes $110, second place takes $40.',
      'Season 3 payout Mondays: Aug 31, Sep 7, Sep 14, and Sep 21 — $150 each week ($110 / $40). Soft start from SOTW Friday, August 21; the first crown lands Aug 31.',
      'Sprint points mirror map points (4 per kill, objective bonuses), but only count within the sprint window. A rough week never knocks you out of the race — there is always another sprint.',
      'Weekly winners are announced in Discord and on the website. The remaining $600 of the pool is paid on final Team Top standings at map end (Sep 21) alongside the last sprint.',
    ],
  },
]
