export function countdownState(start: number, end: number, now: number) {
  const seconds = Math.ceil(Math.max(0, end - now) / 1000);
  const progress = now >= end ? 100 : Math.floor(Math.max(0, (now - start) / (end - start)) * 100);
  return {
    phase: now >= end ? 'complete' : now < start ? 'upcoming' : 'active',
    progress,
    units: [
      { label: 'Days', value: Math.floor(seconds / 86_400) },
      { label: 'Hours', value: Math.floor(seconds / 3600) % 24 },
      { label: 'Minutes', value: Math.floor(seconds / 60) % 60 },
      { label: 'Seconds', value: seconds % 60 },
    ],
  } as const;
}
