// La hora de Argentina, los días y los meses.
import { describe, expect, it } from 'vitest';
import {
  dayOfMonth,
  localDate,
  localTime,
  monthOf,
  nextMonth,
  previousMonth,
  sameDayLastMonth,
  timeZone,
} from './index.ts';

describe('la hora de Argentina', () => {
  it('cuenta «hoy» en Buenos Aires, aunque en UTC ya sea mañana', () => {
    expect(timeZone).toBe('America/Argentina/Buenos_Aires');
    const lateAtNight = new Date('2026-12-09T02:30:00Z');
    expect(localDate(lateAtNight)).toBe('2026-12-08');
    expect(localTime(lateAtNight)).toBe('23:30');
    expect(localTime(new Date('2026-12-08T03:05:00Z'))).toBe('00:05');
  });
});

describe('los meses', () => {
  it('el mes de una fecha y el anterior', () => {
    expect(monthOf('2026-12-06')).toBe('2026-12');
    expect(previousMonth('2026-12')).toBe('2026-11');
    expect(previousMonth('2027-01')).toBe('2026-12');
    expect(nextMonth('2026-11')).toBe('2026-12');
    expect(nextMonth('2026-12')).toBe('2027-01');
    expect(dayOfMonth('2026-12-06')).toBe(6);
  });

  it('«a esta altura del mes pasado»: el mismo día, o el último si el mes pasado era más corto', () => {
    expect(sameDayLastMonth('2026-12-08')).toBe('2026-11-08');
    expect(sameDayLastMonth('2026-03-31')).toBe('2026-02-28');
    expect(sameDayLastMonth('2024-03-30')).toBe('2024-02-29');
    expect(sameDayLastMonth('2027-01-15')).toBe('2026-12-15');
  });
});
