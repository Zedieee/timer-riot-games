import tftSetsData from '@/lib/tft-sets.json';

export interface TftSeasonData {
  setNumber: number;
  setName: string;
  seasonTitle: string;
  startDate: string;
  endDate: string;
  seasonName: string;
}

export interface TftSetRange {
  setNumber: number;
  name: string;
  start: string;
  end: string;
}

const tftSets = (tftSetsData as TftSetRange[])
  .slice()
  .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

function validateTftSetSchedule(setRanges: TftSetRange[]): string[] {
  const issues: string[] = [];

  if (setRanges.length === 0) {
    issues.push('No hay sets configurados en lib/tft-sets.json.');
    return issues;
  }

  const seenSetNumbers = new Set<number>();

  for (const setRange of setRanges) {
    const start = new Date(setRange.start);
    const end = new Date(setRange.end);

    if (!Number.isInteger(setRange.setNumber)) {
      issues.push(`Set ${setRange.name}: setNumber debe ser entero (actual: ${setRange.setNumber}).`);
    }

    if (seenSetNumbers.has(setRange.setNumber)) {
      issues.push(`Set number duplicado detectado: ${setRange.setNumber}.`);
    }
    seenSetNumbers.add(setRange.setNumber);

    if (Number.isNaN(start.getTime())) {
      issues.push(`Set ${setRange.setNumber} (${setRange.name}): start no es una fecha valida.`);
    }

    if (Number.isNaN(end.getTime())) {
      issues.push(`Set ${setRange.setNumber} (${setRange.name}): end no es una fecha valida.`);
    }

    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end <= start) {
      issues.push(`Set ${setRange.setNumber} (${setRange.name}): end debe ser mayor que start.`);
    }
  }

  for (let i = 1; i < setRanges.length; i += 1) {
    const previous = setRanges[i - 1];
    const current = setRanges[i];

    if (current.setNumber !== previous.setNumber + 1) {
      issues.push(
        `Numeracion no consecutiva entre set ${previous.setNumber} y ${current.setNumber}.`
      );
    }

    const previousEnd = new Date(previous.end).getTime();
    const currentStart = new Date(current.start).getTime();

    if (Number.isNaN(previousEnd) || Number.isNaN(currentStart)) continue;

    if (previousEnd > currentStart) {
      issues.push(`Solapamiento detectado: set ${previous.setNumber} se cruza con set ${current.setNumber}.`);
    }

    if (previousEnd < currentStart) {
      issues.push(`Hueco detectado: set ${previous.setNumber} termina antes de que inicie set ${current.setNumber}.`);
    }
  }

  return issues;
}

const tftScheduleValidationIssues = validateTftSetSchedule(tftSets);

if (tftScheduleValidationIssues.length > 0) {
  console.warn('⚠️ Validacion de tft-sets.json con inconsistencias:');
  for (const issue of tftScheduleValidationIssues) {
    console.warn(` - ${issue}`);
  }
}

function normalizeTftSetRange(setRange: TftSetRange): TftSeasonData {
  const seasonTitle = `Teamfight Tactics - ${setRange.name}`;

  return {
    setNumber: setRange.setNumber,
    setName: setRange.name,
    seasonTitle,
    startDate: setRange.start,
    endDate: setRange.end,
    seasonName: seasonTitle,
  };
}

export function getTftSetByDate(referenceDate: Date = new Date()): TftSetRange | null {
  if (tftSets.length === 0) return null;

  const activeSet = tftSets.find((setRange) => {
    const start = new Date(setRange.start);
    const end = new Date(setRange.end);
    return referenceDate >= start && referenceDate < end;
  });

  if (activeSet) return activeSet;

  const nextSet = tftSets.find((setRange) => new Date(setRange.start) > referenceDate);
  if (nextSet) return nextSet;

  return tftSets[tftSets.length - 1];
}

export async function getTftSeasonData(): Promise<TftSeasonData> {
  const currentSet = getTftSetByDate(new Date());

  if (currentSet) {
    return normalizeTftSetRange(currentSet);
  }

  // Fallback defensivo si el JSON esta vacio o mal configurado.
  return {
    setNumber: 16,
    setName: 'Lore & Legends',
    seasonTitle: 'Teamfight Tactics - Lore & Legends',
    startDate: '2025-12-03T00:00:00.000Z',
    endDate: '2026-04-15T08:00:00.000Z',
    seasonName: 'Teamfight Tactics - Lore & Legends',
  };
}

export function updateDevTftSeasonData(startDate: string, endDate: string, seasonName: string, setNumber?: number) {
  const inferredSetNumber =
    typeof setNumber === 'number'
      ? setNumber
      : (tftSets[tftSets.length - 1]?.setNumber ?? 15) + 1;

  const nextSet: TftSetRange = {
    setNumber: inferredSetNumber,
    name: seasonName,
    start: startDate,
    end: endDate,
  };

  tftSets.push(nextSet);
  tftSets.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
}
