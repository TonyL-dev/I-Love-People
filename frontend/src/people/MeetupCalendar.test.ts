import { describe, expect, it } from 'vitest';
import { calendarDays, shiftMonth } from './MeetupCalendar';

describe('calendar dates', () => {
  it('handles leap years, year boundaries and the maximum year', () => {
    expect(calendarDays('2024-02').filter(Boolean)).toHaveLength(29);
    expect(calendarDays('2025-02').filter(Boolean)).toHaveLength(28);
    expect(calendarDays('9999-12').filter(Boolean)).toHaveLength(31);
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });
});
