import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Button } from '../ui/Button';
import { RequiredLabel } from '../ui/RequiredLabel';
import type { Person } from './client';

const monthLabel = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const dayLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeZone: 'UTC' });
const agendaDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const dateValue = (day: string) => new Date(`${day}T00:00:00Z`);
export function shiftMonth(month: string, offset: number) {
  const value = dateValue(`${month}-01`);
  value.setUTCMonth(value.getUTCMonth() + offset);
  return value.toISOString().slice(0, 7);
}
export function calendarDays(month: string) {
  const start = dateValue(`${month}-01`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  return [
    ...Array<null>(start.getUTCDay()).fill(null),
    ...Array.from(
      { length: (end.getTime() - start.getTime()) / 86400000 },
      (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`,
    ),
  ];
}

export function MeetupCalendar({
  people,
  today,
  open,
  schedule,
  confirm,
}: {
  people: Person[];
  today: string;
  open: (id: string, trigger?: HTMLButtonElement) => void;
  schedule: (person: Person) => void;
  confirm: (person: Person) => void;
}) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [scheduleId, setScheduleId] = useState('');
  const schedulable = people.find((p) => !p.archived && p.id === scheduleId);
  const plans = people
    .filter((p) => !p.archived && p.next_scheduled_on)
    .sort(
      (a, b) =>
        (a.next_scheduled_on ?? '').localeCompare(b.next_scheduled_on ?? '') ||
        a.name.localeCompare(b.name),
    );
  const past = plans.filter((p) => p.next_scheduled_on! < today);
  const upcoming = plans.filter((p) => p.next_scheduled_on! >= today);
  const monthPlans = upcoming.filter((p) => p.next_scheduled_on?.startsWith(month));
  const plansByDay = new Map<string, Person[]>();
  for (const plan of monthPlans) {
    const day = plan.next_scheduled_on!;
    const dailyPlans = plansByDay.get(day);
    if (dailyPlans) dailyPlans.push(plan);
    else plansByDay.set(day, [plan]);
  }
  const [chosen, setChosen] = useState<string | null>(null);
  const visible = chosen ? (plansByDay.get(chosen) ?? []) : monthPlans;
  function move(offset: number) {
    setMonth(shiftMonth(month, offset));
    setChosen(null);
  }
  function planRow(p: Person) {
    return (
      <article className="person-action-row stack stack--small" key={p.id}>
        <h4>
          <Button
            id={`calendar-person-${p.id}`}
            className="person-action-row__person"
            variant="quiet"
            onClick={(event) => open(p.id, event.currentTarget)}
          >
            <span className="calendar-dot" data-color={p.calendar_color} aria-hidden="true" />
            {p.name}
            <ChevronRight aria-hidden="true" size={18} />
          </Button>
        </h4>
        <p className="supporting secondary">
          <time dateTime={p.next_scheduled_on!}>
            {agendaDate.format(dateValue(p.next_scheduled_on!))}
          </time>
        </p>
        <div className="actions">
          {p.next_scheduled_on! <= today && (
            <Button
              variant="primary"
              aria-label={`Confirm meetup with ${p.name}`}
              onClick={() => confirm(p)}
            >
              Confirm meetup
            </Button>
          )}
          <Button
            aria-haspopup="dialog"
            aria-label={`Change date for meetup with ${p.name}`}
            onClick={() => schedule(p)}
          >
            Change date
          </Button>
        </div>
      </article>
    );
  }
  return (
    <section className="meetup-calendar stack stack--large" aria-label="Upcoming meetup calendar">
      <div className="calendar-panel calendar-plan surface actions">
        <RequiredLabel text="Plan a meetup">
          <select
            required
            value={scheduleId}
            onChange={(event) => setScheduleId(event.target.value)}
          >
            <option value="">Choose a person</option>
            {people
              .filter((p) => !p.archived)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </RequiredLabel>
        <Button
          disabled={!schedulable}
          onClick={() => {
            if (schedulable) schedule(schedulable);
          }}
        >
          Schedule meetup
        </Button>
      </div>
      <div className="calendar-panel surface stack stack--small">
        <div className="actions calendar-navigation">
          <Button
            aria-label="Previous month"
            onClick={() => move(-1)}
            disabled={month <= '0001-01'}
          >
            Previous
          </Button>
          <h3 aria-live="polite">{monthLabel.format(dateValue(`${month}-01`))}</h3>
          <Button aria-label="Next month" onClick={() => move(1)} disabled={month >= '9999-12'}>
            Next
          </Button>
          <Button
            onClick={() => {
              setMonth(today.slice(0, 7));
              setChosen(null);
            }}
          >
            Today
          </Button>
        </div>
        <div className="calendar-grid" aria-label="Month dates">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <span className="calendar-weekday" key={day}>
              {day}
            </span>
          ))}
          {calendarDays(month).map((day, index) => {
            if (!day) return <span key={`empty-${index}`} />;
            const dailyPlans = plansByDay.get(day) ?? [];
            return (
              <button
                type="button"
                className="calendar-day"
                key={day}
                aria-pressed={chosen === day}
                aria-current={day === today ? 'date' : undefined}
                aria-label={`${dayLabel.format(dateValue(day))}, ${dailyPlans.length} scheduled`}
                onClick={() => setChosen(chosen === day ? null : day)}
              >
                <span>{Number(day.slice(-2))}</span>
                {dailyPlans.length > 0 && (
                  <span className="calendar-dots" aria-hidden="true">
                    {dailyPlans.map((plan) => (
                      <span
                        className="calendar-dot"
                        data-color={plan.calendar_color}
                        key={plan.id}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <section className="calendar-agenda stack stack--small" aria-label="Upcoming plans">
        <h3>{chosen ? dayLabel.format(dateValue(chosen)) : 'Upcoming this month'}</h3>
        {chosen && (
          <Button className="self-start" onClick={() => setChosen(null)}>
            Show whole month
          </Button>
        )}
        {!visible.length && (
          <p className="secondary">
            No upcoming meetups for this selection. Schedule one from a person's profile or Catch
            up.
          </p>
        )}
        {visible.length > 0 && <div className="person-action-list">{visible.map(planRow)}</div>}
        {!chosen && upcoming.some((p) => p.next_scheduled_on! > `${month}-31`) && (
          <details className="recent-meetups">
            <summary>Later plans</summary>
            <div className="history-entry-body">
              <div className="person-action-list">
                {upcoming.filter((p) => p.next_scheduled_on! > `${month}-31`).map(planRow)}
              </div>
            </div>
          </details>
        )}
      </section>
      {past.length > 0 && (
        <section className="calendar-agenda stack stack--small" aria-label="Past unresolved plans">
          <h3>Past plans to review</h3>
          <p className="secondary">Confirm what happened, pick a new date or clear the plan.</p>
          <div className="person-action-list">{past.map(planRow)}</div>
        </section>
      )}
    </section>
  );
}
