import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Person } from './client';
import { MeetupCalendar } from './MeetupCalendar';

function synthetic(name: string, date: string, archived = false): Person {
  return {
    id: name,
    name,
    next_scheduled_on: date,
    archived,
    paused: false,
    timing: 'unknown',
    reason: 'Synthetic plan',
    revision: 1,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  };
}

describe('upcoming meetup calendar', () => {
  it('separates unresolved plans, filters a date and opens the plan confirmation', () => {
    const confirm = vi.fn();
    const schedule = vi.fn();
    const people = [
      synthetic('Maya', '2026-12-17'),
      { ...synthetic('Jo', '2026-12-20'), calendar_color: 'teal' as const },
      synthetic('Alex', '2026-12-20'),
      synthetic('Archived', '2026-12-20', true),
    ];
    render(
      <MeetupCalendar
        people={people}
        today="2026-12-18"
        open={vi.fn()}
        schedule={schedule}
        confirm={confirm}
      />,
    );
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
    const past = screen.getByRole('region', { name: 'Past unresolved plans' });
    expect(past).toHaveTextContent('Maya');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm meetup with Maya' }));
    expect(confirm).toHaveBeenCalledWith(people[0]);
    expect(screen.queryByRole('button', { name: 'Archived' })).toBeNull();
    const day = screen.getByRole('button', { name: 'Sunday, December 20, 2026, 2 scheduled' });
    expect(day.querySelectorAll('.calendar-dot')).toHaveLength(2);
    expect(day.querySelector('[data-color="teal"]')).toBeInTheDocument();
    expect(day.querySelector('.calendar-dot:not([data-color])')).toBeInTheDocument();
    fireEvent.click(day);
    expect(
      screen.getByRole('button', { name: /^Jo$/ }).querySelector('[data-color="teal"]'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sunday, December 20, 2026' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Plan a meetup'), { target: { value: 'Jo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Schedule meetup' }));
    expect(schedule).toHaveBeenCalledWith(people[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'January 2027' })).toBeInTheDocument();
  });
});
