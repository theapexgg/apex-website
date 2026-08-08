const labels: Record<string, string> = {
  wins: 'Wins',
  ffa_kills: 'FFA Kills',
  ffa_wins: 'FFA Wins',
  tdm_kills: 'TDM Kills',
  tdm_wins: 'TDM Wins',
  sumo_wins: 'Sumo Wins',
  parkour_wins: 'Parkour Wins',
  fish_caught: 'Fish Caught',
  oitc_wins: 'OITC Wins',
  lms_wins: 'LMS Wins',
  spleef_wins: 'Spleef Wins',
  blockparty_wins: 'Block Party Wins',
}

export function playerStatLabel(key: string): string {
  const known = labels[key]
  if (known) return known
  return key
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}
