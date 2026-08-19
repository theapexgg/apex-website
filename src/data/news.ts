import type { NewsPost } from '../types'

export const NEWS: NewsPost[] = [
  {
    slug: 'season-3-launch',
    title: 'Season 3 Launches Friday, August 21',
    tag: 'Launch',
    date: '2026-08-09',
    excerpt:
      'SOTW goes live Friday, August 21 at 20:00 CEST — top three teams paid every Monday, 8-man Teams, four sprint weeks.',
    body: [
      'Season 3 of THE APEX launches Friday, August 21 at 20:00 CEST. Start-of-the-world kicks off a 4-week sprint calendar: first place takes $150 cash every Monday, with store credit for second and third.',
      'Teams are capped at 8 members. Every kill earns 5 points for your team, deaths tax 5, KoTH / Hardpoint / outpost control add objective pressure, and weekly sprint payouts keep every week worth fighting for.',
      'Get your roster ready in Discord and be online at SOTW. Rosters stay open — join, leave, or rebuild whenever you need.',
      'Hosted in Europe. Free to play. See you on the map.',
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
      'To prevent stat-boosting, cash prizes now flow through weekly team sprints — rewarding real map performance.',
    body: [
      'Individual kill payouts created the wrong incentive: boosting stats in safe fights instead of contesting objectives. Effective Season 3, cash prizes flow through weekly sprint rankings.',
      'Kills still matter — every kill feeds your team 5 points — but the payout structure now rewards coordinated map control: KoTHs, Hardpoints, outposts, and consistent weekly performance.',
      'The Top Kills and Top Killstreak leaderboards remain, purely for bragging rights. Team Top tracks who owns the map. Top voters continue to earn monthly store credit.',
    ],
  },
  {
    slug: 'weekly-sprints',
    title: 'Weekly Sprints: Top Three Paid Every Monday',
    tag: 'Event',
    date: '2026-07-22',
    excerpt:
      'Every sprint week pays the podium: $150 cash to first, $100 store credit to second, $50 to third.',
    body: [
      'Every Monday at 00:00 CEST the sprint counter resets. The team with the most sprint points by Sunday night takes $150 cash, second place takes $100 store credit, and third takes $50 store credit.',
      'Across the four weeks that is $600 in cash and $600 in store credit — all of it paid weekly, none of it held back for a finale.',
      'Season 3 payout Mondays: Aug 31, Sep 7, Sep 14, and Sep 21. Soft start from SOTW Friday, August 21; the first crown lands Aug 31.',
      'After the last weekly payout the map stays up. A season reset follows shortly after.',
    ],
  },
]
