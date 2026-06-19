/** True for Riot-owned news/article hosts (LoL, TFT, Valorant, 2XKO, etc.). */
export function isRiotNewsUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host === 'leagueoflegends.com' || host === 'riotgames.com') return true;
    return host.endsWith('.leagueoflegends.com') || host.endsWith('.riotgames.com');
  } catch {
    return (
      url.includes('leagueoflegends.com') ||
      url.includes('riotgames.com')
    );
  }
}

export function riotSourceLabel(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes('teamfighttactics')) return 'Teamfight Tactics';
  if (lower.includes('2xko')) return '2XKO';
  if (lower.includes('valorant')) return 'Valorant';
  if (lower.includes('leagueoflegends')) return 'League of Legends';
  return 'Riot Games';
}

export function gameTagsFromUrl(url: string): string[] {
  const lower = url.toLowerCase();
  if (lower.includes('teamfighttactics')) return ['tft'];
  if (lower.includes('2xko')) return ['2xko'];
  if (lower.includes('valorant')) return ['valorant'];
  return ['lol'];
}
