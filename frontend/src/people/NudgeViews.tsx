import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { AccountError, type Session } from '../auth/client';
import { Button } from '../ui/Button';
import { RequiredLabel } from '../ui/RequiredLabel';
import { journal, failureMessage, type Person } from './client';

export function NudgeControls({
  person,
  session,
  refresh,
  reloadConflict,
  notify,
}: {
  person: Person;
  session: Session;
  refresh: (updated: Person) => void;
  reloadConflict: (error: unknown) => void;
  notify: (message: string) => void;
}) {
  const { register, handleSubmit } = useForm({ defaultValues: { until: '' } });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function change(action: string, until?: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const updated = await journal<Person>(session, `people/${person.id}/nudge`, 'PUT', {
        action,
        revision: person.revision,
        ...(action === 'snooze' ? { until } : {}),
      });
      refresh(updated);
      notify(
        {
          snooze: `Nudge snoozed until ${until}.`,
          unsnooze: 'Snooze cleared.',
          pause: 'Nudges paused.',
          unpause: 'Nudges unpaused.',
          dismiss: 'Nudge dismissed for today.',
          undismiss: 'Nudge shown again today.',
        }[action] ?? 'Nudge preferences saved.',
      );
    } catch (failure) {
      reloadConflict(failure);
      setError(
        failure instanceof AccountError && failure.status === 422
          ? 'Choose a snooze date after today in your saved account timezone.'
          : failureMessage(failure),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-label="Nudge preferences">
      <details className="nudge-settings">
        <summary>
          <span>Nudge settings</span>
          <ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
        </summary>
        <div className="stack stack--small">
          <p>{person.due_on ? `Catch-up date: ${person.due_on}` : 'Catch-up date unknown'}</p>
          {person.suppression && <p role="status">{nudgeStatus(person)}</p>}
          <div className="actions">
            <Button
              disabled={busy}
              onClick={() => void change(person.paused ? 'unpause' : 'pause')}
            >
              {person.paused ? 'Unpause nudges' : 'Pause nudges'}
            </Button>
            <Button
              disabled={busy || !person.due_on}
              onClick={() =>
                void change(person.suppression === 'dismissed' ? 'undismiss' : 'dismiss')
              }
            >
              {person.suppression === 'dismissed' ? 'Show again today' : 'Dismiss for today'}
            </Button>
            {person.snoozed_until && (
              <Button disabled={busy} onClick={() => void change('unsnooze')}>
                Clear snooze
              </Button>
            )}
          </div>
          <form
            className="stack stack--small"
            onSubmit={(event) => void handleSubmit(({ until }) => change('snooze', until))(event)}
          >
            <RequiredLabel text="Snooze until">
              <input type="date" required {...register('until')} />
            </RequiredLabel>
            <Button className="self-start" type="submit" busy={busy} disabled={!person.due_on}>
              Snooze nudge
            </Button>
          </form>
          <p className="supporting secondary">A new latest meetup clears snooze and dismissal.</p>
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
        </div>
      </details>
    </section>
  );
}

function nudgeStatus(person: Person) {
  switch (person.suppression) {
    case 'paused':
      return 'Nudges paused';
    case 'scheduled':
      return `Meetup scheduled for ${person.next_scheduled_on}`;
    case 'snoozed':
      return `Snoozed until ${person.snoozed_until}`;
    case 'dismissed':
      return 'Dismissed for today';
    case 'archived':
      return 'Archived';
    default:
      return person.due_on ? `Catch-up date: ${person.due_on}` : person.reason;
  }
}

const groups = [
  ['now', 'Time to catch up'],
  ['soon', 'In the next 7 days'],
  ['later', 'A little later'],
  ['unknown', 'No meetup logged'],
  ['suppressed', 'Taking a pause'],
] as const;

const priorityLabels = {
  closest: 'Closest',
  close: 'Close',
  occasional: 'Comme ci, comme ça',
  distant: 'Distant',
};

export function DueList({
  people,
  review,
  open,
  log,
  schedule,
}: {
  people: Person[];
  review: boolean;
  open: (id: string, trigger: HTMLButtonElement) => void;
  log: (id: string, trigger: HTMLButtonElement) => void;
  schedule: (person: Person) => void;
}) {
  const visible = people.filter(
    (p) =>
      !p.archived &&
      (review
        ? p.due_on && !p.paused && (p.timing === 'now' || p.timing === 'soon')
        : p.cadence_count || !p.last_seen || p.suppression === 'scheduled'),
  );
  const active = visible.filter(
    (p) => !p.suppression && (p.timing === 'now' || p.timing === 'soon'),
  );
  return (
    <section className="stack stack--large" aria-label={review ? 'Weekly review' : 'Catch up'}>
      <h2>{review ? 'Weekly review' : 'A little time to reconnect.'}</h2>
      {active.length === 0 && <p>All caught up. There is no nudge to act on right now.</p>}
      {groups.map(([key, title]) => {
        const rows = visible.filter((p) =>
          key === 'suppressed' ? p.suppression : !p.suppression && (p.timing ?? 'unknown') === key,
        );
        if (!rows.length) return null;
        return (
          <section className="due-group stack stack--small" key={key} aria-label={title}>
            <h3>{title}</h3>
            <div className="person-action-list">
              {rows.map((p) => (
                <article
                  className={`person-action-row stack stack--small${review ? ' person-action-row--review' : ''}`}
                  key={p.id}
                >
                  <h4>
                    <Button
                      id={`library-person-${p.id}`}
                      className="person-action-row__person"
                      variant="quiet"
                      onClick={(event) => open(p.id, event.currentTarget)}
                    >
                      {p.name}
                      <ChevronRight aria-hidden="true" size={18} />
                    </Button>
                  </h4>
                  {review ? (
                    <p className="person-action-row__summary supporting secondary">
                      <span>{p.reason}</span>
                      {p.priority && <span>Private priority: {priorityLabels[p.priority]}</span>}
                      {p.suppression && <span>{nudgeStatus(p)}</span>}
                    </p>
                  ) : (
                    <p className="person-action-row__summary supporting secondary">
                      <span>
                        {p.last_seen ? (
                          <>
                            Last: <time dateTime={p.last_seen}>{p.last_seen}</time>
                          </>
                        ) : (
                          'No meetup logged'
                        )}
                      </span>
                      {p.suppression ? (
                        <span>{nudgeStatus(p)}</span>
                      ) : p.due_on ? (
                        <span>
                          Catch up: <time dateTime={p.due_on}>{p.due_on}</time>
                        </span>
                      ) : null}
                    </p>
                  )}
                  <div className="actions">
                    <Button
                      id={`library-log-${p.id}`}
                      aria-label={`Log meetup with ${p.name}`}
                      onClick={(event) => log(p.id, event.currentTarget)}
                    >
                      Log meetup
                    </Button>
                    {!review && (
                      <Button
                        aria-haspopup="dialog"
                        aria-label={`Schedule meetup with ${p.name}`}
                        onClick={() => schedule(p)}
                      >
                        Schedule
                      </Button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </section>
  );
}
