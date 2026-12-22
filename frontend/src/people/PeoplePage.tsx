import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ArrowLeft, Check, ChevronRight } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AccountError, sessionStore, type Session } from '../auth/client';
import { contextKey, meetupKey, peopleKey } from '../api/accountCache';
import { Button } from '../ui/Button';
import { RequiredLabel, RequiredText } from '../ui/RequiredLabel';
import { Dialog } from '../ui/Dialog';
import { journal, failureMessage, type Person, type PersonInput, type Meetup } from './client';
import { MeetupHistory } from './MeetupHistory';
import { DueList, NudgeControls } from './NudgeViews';
import { today, useAccountDay } from './accountDay';
import { PersonContextSections } from './PersonContext';
import { MeetupCalendar } from './MeetupCalendar';
import { CalendarColorField } from './CalendarColorField';

const levels = [
  ['closest', 'Closest - make time regularly', 2, 'weeks'],
  ['close', 'Close - see fairly often', 1, 'months'],
  ['occasional', 'Comme ci, comme \u00e7a - see occasionally', 3, 'months'],
  ['distant', 'Distant - catch up once in a while', 6, 'months'],
] as const;

type PersonDraft = {
  name: string;
  calendar_color: NonNullable<PersonInput['calendar_color']> | '';
  priority: NonNullable<PersonInput['priority']> | '';
  cadence_unit: NonNullable<PersonInput['cadence_unit']> | '';
  cadence_count: number;
};

function PersonEditor({
  person,
  people,
  session,
  done,
  close,
  reloadConflict,
}: {
  person: Person | null;
  people: Person[];
  session: Session;
  done: (saved: Person) => void;
  close: () => void;
  reloadConflict: (error: unknown) => void;
}) {
  const {
    register,
    control,
    setValue,
    setError,
    clearErrors,
    handleSubmit,
    formState: { errors, isSubmitting: busy },
  } = useForm<PersonDraft>({
    defaultValues: {
      name: person?.name ?? '',
      calendar_color: person?.calendar_color ?? '',
      priority: person?.priority ?? '',
      cadence_unit: person?.cadence_unit ?? '',
      cadence_count: person?.cadence_count ?? 1,
    },
  });
  const priority = useWatch({ control, name: 'priority' });
  const cadenceUnit = useWatch({ control, name: 'cadence_unit' });
  const suggestion = levels.find((level) => level[0] === priority);
  const nameError = errors.name?.message;

  const submit = handleSubmit(async (draft) => {
    const name = draft.name.trim();
    if (!name) {
      setError('name', { message: 'Enter a name.' }, { shouldFocus: true });
      return;
    }
    const duplicate = people.find((entry) => entry.id !== person?.id && entry.name.trim() === name);
    if (duplicate) {
      setError(
        'name',
        {
          message: duplicate.archived
            ? 'An archived person already has this name. Choose a different name.'
            : 'A person already has this name. Choose a different name.',
        },
        { shouldFocus: true },
      );
      return;
    }
    const color = draft.calendar_color || null;
    const payload: PersonInput = {
      name,
      ...(color !== (person?.calendar_color ?? null) ? { calendar_color: color } : {}),
      priority: draft.priority || null,
      cadence_unit: draft.cadence_unit || null,
      cadence_count: draft.cadence_unit ? draft.cadence_count : null,
      archived: person?.archived ?? false,
    };
    try {
      const saved = await journal<Person>(
        session,
        person ? `people/${person.id}` : 'people',
        person ? 'PUT' : 'POST',
        { ...payload, ...(person ? { revision: person.revision } : {}) },
      );
      done(saved);
    } catch (failure) {
      reloadConflict(failure);
      setError('root.save', { message: failureMessage(failure) });
    }
  });

  return (
    <Dialog
      open
      title={person ? 'Edit person' : 'Add person'}
      onRequestClose={() => {
        if (!busy && (!person || window.confirm('Discard this person form?'))) close();
      }}
    >
      <form className="stack" onSubmit={(event) => void submit(event)}>
        <RequiredLabel text="Name">
          <input
            required
            maxLength={120}
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? 'person-name-error' : undefined}
            {...register('name', { onChange: () => clearErrors('name') })}
          />
        </RequiredLabel>
        {nameError && (
          <p id="person-name-error" role="alert" className="error-text">
            {nameError}
          </p>
        )}
        <Controller
          control={control}
          name="calendar_color"
          render={({ field }) => (
            <CalendarColorField value={field.value} onChange={field.onChange} disabled={busy} />
          )}
        />
        <label htmlFor="person-priority">
          Private priority
          <select id="person-priority" {...register('priority')}>
            <option value="">No priority</option>
            {levels.map((l) => (
              <option key={l[0]} value={l[0]}>
                {l[1]}
              </option>
            ))}
          </select>
        </label>
        {suggestion && (
          <Button
            onClick={() => {
              setValue('cadence_count', suggestion[2]);
              setValue('cadence_unit', suggestion[3]);
            }}
          >
            Use suggested cadence: every {suggestion[2]} {suggestion[3]}
          </Button>
        )}
        <p className="supporting secondary">
          Priority is private. Cadence changes only when you choose it. Nudges appear in this
          website.
        </p>
        <label htmlFor="person-cadence">
          Cadence
          <select
            id="person-cadence"
            aria-label="Cadence"
            {...register('cadence_unit', {
              onChange: (event) => {
                if (!event.target.value) setValue('cadence_count', 1);
              },
            })}
          >
            <option value="">No cadence</option>
            <option value="days">Days</option>
            <option value="weeks">Weeks</option>
            <option value="months">Months</option>
          </select>
        </label>
        {cadenceUnit && (
          <RequiredLabel text="Every">
            <input
              type="number"
              required
              min={1}
              max={365}
              {...register('cadence_count', { valueAsNumber: true })}
            />
          </RequiredLabel>
        )}
        {errors.root?.save?.message && (
          <p role="alert" className="error-text">
            {errors.root.save.message}
          </p>
        )}
        <Button type="submit" variant="primary" busy={busy}>
          Save person
        </Button>
      </form>
    </Dialog>
  );
}

function ScheduleEditor({
  person,
  session,
  done,
  close,
  reloadConflict,
}: {
  person: Person;
  session: Session;
  done: (saved: Person, message: string) => void;
  close: () => void;
  reloadConflict: (error: unknown) => void;
}) {
  const {
    register,
    control,
    setValue,
    setFocus,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({ defaultValues: { date: person.next_scheduled_on ?? '' } });
  const scheduled = useWatch({ control, name: 'date' });
  const submit = handleSubmit(async ({ date }) => {
    try {
      const saved = await journal<Person>(session, `people/${person.id}`, 'PUT', {
        name: person.name,
        priority: person.priority ?? null,
        cadence_unit: person.cadence_unit ?? null,
        cadence_count: person.cadence_count ?? null,
        archived: person.archived,
        revision: person.revision,
        next_scheduled_on: date || null,
      });
      done(saved, date ? 'Scheduled meetup saved.' : 'Scheduled meetup cleared.');
    } catch (failure) {
      reloadConflict(failure);
      setError('root.save', { message: failureMessage(failure) });
    }
  });

  return (
    <Dialog
      open
      title={`Schedule meetup with ${person.name}`}
      initialFocus="close"
      onRequestClose={() => {
        if (!isSubmitting && (!isDirty || window.confirm('Discard this scheduled meetup change?')))
          close();
      }}
    >
      <form className="stack" onSubmit={(event) => void submit(event)}>
        <label>
          Next scheduled meetup
          <input
            type="date"
            max="9999-12-31"
            aria-describedby="scheduled-meetup-help"
            {...register('date')}
            disabled={isSubmitting}
          />
        </label>
        <p id="scheduled-meetup-help" className="supporting secondary">
          Catch-up reminders pause through this date. Clear the date and save to resume your cadence
          sooner.
        </p>
        {scheduled && (
          <Button
            className="self-start"
            disabled={isSubmitting}
            onClick={() => {
              setValue('date', '', { shouldDirty: true });
              setFocus('date');
            }}
          >
            Clear scheduled meetup
          </Button>
        )}
        {errors.root?.save?.message && (
          <p role="alert" className="error-text">
            {errors.root.save.message}
          </p>
        )}
        <Button type="submit" variant="primary" busy={isSubmitting} disabled={!isDirty}>
          Save scheduled meetup
        </Button>
      </form>
    </Dialog>
  );
}

function MeetupEditor({
  person,
  people,
  plan,
  meetup,
  timezone,
  session,
  done,
  close,
  reloadConflict,
}: {
  person: Person | null;
  people: Person[];
  plan: Person | null;
  meetup: Meetup | null;
  timezone: string;
  session: Session;
  done: (message: string) => void;
  close: () => void;
  reloadConflict: (error: unknown) => void;
}) {
  const {
    register,
    control,
    setValue,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting: busy },
  } = useForm({
    defaultValues: {
      completed_on: meetup?.completed_on ?? plan?.next_scheduled_on ?? today(timezone),
      note: meetup?.note ?? '',
      person_ids: person ? [person.id] : ([] as string[]),
    },
  });
  const [query, setQuery] = useState('');
  const participants = useWatch({ control, name: 'person_ids' });
  const available = people.filter(
    (entry) => !entry.archived && entry.name.toLowerCase().includes(query.toLowerCase()),
  );
  const [showParticipants, setShowParticipants] = useState(!person);
  const [requestId] = useState(() => crypto.randomUUID());
  // A retry retains the exact payload/key after an ambiguous transport failure.
  const [submitted, setSubmitted] = useState<{
    completed_on: string;
    note: string;
    person_ids: string[];
  } | null>(null);
  const error = errors.root?.save?.message;
  const submit = handleSubmit(async (draft) => {
    const payload = submitted ?? draft;
    if (!payload.person_ids.length) {
      setError('root.save', { message: 'Select at least one person.' });
      return;
    }
    setSubmitted(payload);
    try {
      const { person_ids, ...entry } = payload;
      if (plan || person_ids.length > 1 || !person) {
        await journal(session, 'meetups/group', 'POST', {
          ...entry,
          person_ids,
          request_id: requestId,
          ...(plan ? { planned_on: plan.next_scheduled_on, expected_revision: plan.revision } : {}),
        });
      } else {
        await journal(
          session,
          meetup ? `meetups/${meetup.id}` : `people/${person.id}/meetups`,
          meetup ? 'PUT' : 'POST',
          {
            ...entry,
            ...(meetup ? { revision: meetup.revision } : { request_id: requestId }),
          },
        );
      }
      done(
        meetup
          ? 'Meetup updated.'
          : plan
            ? 'Planned meetup confirmed.'
            : person_ids.length > 1
              ? `Meetup logged for ${person_ids.length} people.`
              : 'Meetup logged.',
      );
    } catch (failure) {
      reloadConflict(failure);
      if (failure instanceof AccountError && [404, 422].includes(failure.status)) {
        setSubmitted(null);
      }
      setError('root.save', {
        message: failureMessage(
          failure,
          'Check the date and form values. Completed meetups cannot be in the future.',
        ),
      });
    }
  });
  return (
    <Dialog
      open
      title={
        plan
          ? `Confirm meetup with ${plan.name}`
          : person
            ? `${meetup ? 'Edit' : 'Log'} meetup with ${person.name}`
            : 'Log group meetup'
      }
      initialFocus="close"
      onRequestClose={() => {
        if (!busy && (!isDirty || window.confirm('Discard this meetup form?'))) close();
      }}
    >
      <form className="stack" onSubmit={(event) => void submit(event)}>
        {!meetup && !plan && !person?.archived && (
          <>
            {person && !showParticipants && (
              <Button onClick={() => setShowParticipants(true)}>Add more people</Button>
            )}
            {showParticipants && (
              <fieldset className="stack stack--small participant-picker">
                <legend>
                  <RequiredText>People ({participants.length} selected)</RequiredText>
                  <span className="visually-hidden"> Select at least one person.</span>
                </legend>
                <label>
                  Search participants
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    disabled={!!submitted}
                  />
                </label>
                {participants.length > 0 && (
                  <p className="supporting">
                    Selected:{' '}
                    {people
                      .filter((p) => participants.includes(p.id))
                      .map((p) => p.name)
                      .join(', ')}
                  </p>
                )}
                <div className="stack stack--small participant-options">
                  {available.length === 0 && <p className="secondary">No matching people.</p>}
                  {available.map((p) => (
                    <label className="checkbox-row" key={p.id}>
                      <input
                        type="checkbox"
                        checked={participants.includes(p.id)}
                        disabled={
                          !!submitted ||
                          p.id === person?.id ||
                          (participants.length >= 50 && !participants.includes(p.id))
                        }
                        onChange={(event) =>
                          setValue(
                            'person_ids',
                            event.target.checked
                              ? [...participants, p.id]
                              : participants.filter((id) => id !== p.id),
                            { shouldDirty: true },
                          )
                        }
                      />{' '}
                      {p.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </>
        )}
        <RequiredLabel text="Meetup date">
          <input
            type="date"
            required
            max={today(timezone)}
            {...register('completed_on')}
            disabled={submitted !== null}
          />
        </RequiredLabel>
        <label>
          Note (optional)
          <textarea maxLength={2000} {...register('note')} disabled={submitted !== null} />
        </label>
        <p className="supporting secondary">Dates use your saved timezone: {timezone}.</p>
        {error && (
          <p role="alert" className="error-text">
            {error} {submitted && 'Retry sends the same entry.'}
          </p>
        )}
        <Button type="submit" variant="primary" busy={busy}>
          {submitted && error ? 'Retry save' : 'Save meetup'}
        </Button>
      </form>
    </Dialog>
  );
}

function PeopleList({
  people,
  label,
  openPerson,
}: {
  people: Person[];
  label: string;
  openPerson: (id: string, trigger: HTMLButtonElement) => void;
}) {
  return (
    <ul className="person-list people-index" role="list" aria-label={label}>
      {people.map((p) => (
        <li key={p.id} className="people-index__row" data-archived={p.archived}>
          <span className="people-index__content" aria-hidden="true">
            <span id={`library-person-name-${p.id}`}>{p.name}</span>
            <span id={`library-person-meetup-${p.id}`} className="supporting secondary">
              {p.archived && <span className="visually-hidden">Archived. </span>}
              {p.last_seen ? `Last meetup: ${p.last_seen}` : 'No meetup logged'}
            </span>
          </span>
          <ChevronRight aria-hidden="true" size={18} />
          <Button
            id={`library-person-${p.id}`}
            variant="quiet"
            className="people-index__entry"
            aria-labelledby={`library-person-name-${p.id}`}
            aria-describedby={`library-person-meetup-${p.id}`}
            onClick={(event) => openPerson(p.id, event.currentTarget)}
          />
        </li>
      ))}
    </ul>
  );
}

export function PeoplePage({
  session,
  timezone,
  notify,
}: {
  session: Session;
  timezone: string;
  notify: (message: string) => void;
}) {
  const cache = useQueryClient();
  const date = useAccountDay(timezone);
  const libraryKey = [...peopleKey, timezone, date];
  const peopleQuery = useQuery({
    queryKey: libraryKey,
    queryFn: ({ signal }) => journal<Person[]>(session, 'people', 'GET', undefined, signal),
  });
  const people = peopleQuery.data;
  const [selected, setSelected] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [view, setView] = useState<'catchup' | 'people' | 'review' | 'calendar'>('catchup');
  const [error, setError] = useState('');
  const [editor, setEditor] = useState<
    'person' | 'meetup' | 'schedule' | 'group' | 'confirm-plan' | null
  >(null);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [editingMeetup, setEditingMeetup] = useState<Meetup | null>(null);
  const [confirmation, setConfirmation] = useState<{
    title: string;
    path: string;
    method: 'PUT' | 'DELETE';
    body?: unknown;
    success: string;
    personId: string;
    meetupDelete?: boolean;
  } | null>(null);
  const profileHeading = useRef<HTMLHeadingElement>(null);
  const historyHeading = useRef<HTMLHeadingElement>(null);
  const profileSection = useRef<HTMLElement>(null);
  const pageHeading = useRef<HTMLHeadingElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [busy, setBusy] = useState(false);
  const person = people?.find((p) => p.id === selected);
  const activePeople = people?.filter((p) => !p.archived) ?? [];
  const archivedPeople = people?.filter((p) => p.archived) ?? [];
  const historyQuery = useQuery({
    queryKey: [...meetupKey, selected],
    queryFn: ({ signal }) =>
      journal<Meetup[]>(session, `people/${selected}/meetups`, 'GET', undefined, signal),
    enabled: !!person,
  });
  const history = historyQuery.data;
  const readError = peopleQuery.error ?? historyQuery.error;
  const viewTitle = {
    catchup: 'Catch up',
    people: 'People',
    review: 'Weekly review',
    calendar: 'Calendar',
  }[view];
  useEffect(() => {
    const nav = navigation.current;
    if (!nav) return;
    const observer = new ResizeObserver(() => {
      nav.parentElement?.style.setProperty('--library-nav-height', `${nav.offsetHeight}px`);
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (selected && profileHeading.current) {
      profileHeading.current.focus({ preventScroll: true });
      profileSection.current?.scrollIntoView({ block: 'start' });
    }
  }, [selected]);
  function openPerson(id: string, trigger?: HTMLButtonElement) {
    opener.current = trigger ?? null;
    setSelected(id);
  }
  function backToList() {
    setSelected(null);
    requestAnimationFrame(() => {
      const target =
        (opener.current?.id && document.getElementById(opener.current.id)) || pageHeading.current;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'center' });
    });
  }
  function closeEditor() {
    setEditor(null);
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) {
        (historyHeading.current ?? profileHeading.current ?? pageHeading.current)?.focus();
      }
    });
  }
  function openSchedule(person: Person) {
    setEditingPerson(person);
    setEditor('schedule');
  }
  function refreshPeople() {
    void cache.invalidateQueries({ queryKey: peopleKey });
  }
  function refreshHistory(personId: string) {
    void cache.invalidateQueries({ queryKey: [...meetupKey, personId] });
  }
  function reloadConflict(failure: unknown, personId?: string) {
    if (failure instanceof AccountError && failure.status === 409) {
      refreshPeople();
      if (personId) refreshHistory(personId);
    }
  }
  function done(message: string) {
    if (sessionStore.getSnapshot().session !== session) return false;
    closeEditor();
    setConfirmation(null);
    notify(message);
    return true;
  }
  function savePerson(saved: Person, message: string) {
    if (!done(message)) return;
    cache.setQueryData<Person[]>(libraryKey, (current) => {
      if (!current) return current;
      return current.some((entry) => entry.id === saved.id)
        ? current.map((entry) => (entry.id === saved.id ? saved : entry))
        : [...current, saved];
    });
    refreshPeople();
  }
  return (
    <section className="people-page stack stack--large" aria-label="People and meetup history">
      <div className="page-heading">
        <h2 ref={pageHeading} tabIndex={-1}>
          {viewTitle}
        </h2>
        <p className="secondary">A little space to remember time together.</p>
        <p className="supporting secondary">
          Today: {date} · {timezone}
        </p>
      </div>
      <nav ref={navigation} className="library-navigation actions" aria-label="Your library">
        {(['catchup', 'people', 'review', 'calendar'] as const).map((value) => (
          <Button
            key={value}
            variant={view === value ? 'primary' : 'secondary'}
            aria-current={view === value ? 'page' : undefined}
            aria-pressed={view === value}
            onClick={() => {
              setView(value);
              setSelected(null);
            }}
          >
            {view === value && (
              <Check aria-hidden="true" className="library-navigation__check" size={18} />
            )}
            <span className="library-navigation__label">
              {
                {
                  catchup: 'Catch up',
                  people: 'People',
                  review: 'Weekly review',
                  calendar: 'Calendar',
                }[value]
              }
            </span>
          </Button>
        ))}
      </nav>
      <div className="actions">
        <Button
          variant="primary"
          disabled={!people}
          onClick={() => {
            setView('people');
            setSelected(null);
            setEditingPerson(null);
            setEditor('person');
          }}
        >
          Add person
        </Button>
        <Button onClick={() => void peopleQuery.refetch()}>Refresh people</Button>
        {view === 'people' && !person && (
          <Button disabled={!activePeople.length} onClick={() => setEditor('group')}>
            Log group meetup
          </Button>
        )}
      </div>
      {readError && (
        <p role="alert" className="error-text">
          {failureMessage(readError)}
        </p>
      )}
      {people && !people.length && (
        <p>No people yet. Add someone, then log a meetup whenever you like.</p>
      )}
      {view === 'calendar' && people && !person && (
        <MeetupCalendar
          people={people}
          today={date}
          open={openPerson}
          schedule={openSchedule}
          confirm={(p) => {
            setEditingPerson(p);
            setEditor('confirm-plan');
          }}
        />
      )}
      {(view === 'catchup' || view === 'review') && people && !person && (
        <DueList
          people={people}
          review={view === 'review'}
          open={openPerson}
          schedule={openSchedule}
          log={(id, trigger) => {
            openPerson(id, trigger);
            setEditingMeetup(null);
            setEditor('meetup');
          }}
        />
      )}
      {view === 'people' && !person && people && people.length > 0 && (
        <div className="stack">
          {activePeople.length > 0 ? (
            <PeopleList people={activePeople} label="People" openPerson={openPerson} />
          ) : (
            <p>No active people.</p>
          )}
          {archivedPeople.length > 0 && (
            <div className="stack stack--small">
              <Button
                className="people-archive-toggle"
                role="switch"
                aria-checked={showArchived}
                aria-controls="archived-people"
                onClick={() => setShowArchived(!showArchived)}
              >
                Show archived people
                <span className="people-archive-toggle__track" aria-hidden="true" />
              </Button>
              <div id="archived-people" hidden={!showArchived}>
                {showArchived && (
                  <PeopleList
                    people={archivedPeople}
                    label="Archived people"
                    openPerson={openPerson}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      )}
      {person && (
        <section
          ref={profileSection}
          className="person-detail surface stack"
          aria-label={`Profile for ${person.name}`}
        >
          <MeetupHistory
            key={person.id}
            history={history}
            name={person.name}
            fullHeading={historyHeading}
            onRefresh={() => void historyQuery.refetch()}
            onEdit={(meetup) => {
              setEditingMeetup(meetup);
              setEditor('meetup');
            }}
            onDelete={(meetup) =>
              setConfirmation({
                title: `Delete meetup with ${person.name} on ${meetup.completed_on}?`,
                path: `meetups/${meetup.id}?revision=${meetup.revision}`,
                method: 'DELETE',
                success: 'Meetup deleted.',
                personId: person.id,
                meetupDelete: true,
              })
            }
          >
            <Button className="self-start" onClick={backToList}>
              <ArrowLeft aria-hidden="true" size={18} /> Back to {viewTitle}
            </Button>
            <h2 ref={profileHeading} tabIndex={-1}>
              {person.name}
            </h2>
            {person.archived && <p className="secondary">Archived</p>}
            <div className="actions" aria-label="Person actions" role="group">
              <Button
                variant="primary"
                onClick={() => {
                  setEditingMeetup(null);
                  setEditor('meetup');
                }}
              >
                Log meetup
              </Button>
              <Button aria-haspopup="dialog" onClick={() => openSchedule(person)}>
                {person.next_scheduled_on
                  ? `Next meetup: ${person.next_scheduled_on}${person.next_scheduled_on < date ? ' (passed)' : ''}`
                  : 'Schedule meetup'}
              </Button>
              <Button
                onClick={() => {
                  setEditingPerson(person);
                  setEditor('person');
                }}
              >
                Edit person
              </Button>
              <Button
                onClick={() =>
                  setConfirmation({
                    title: `${person.archived ? 'Restore' : 'Archive'} ${person.name}? History will be retained.`,
                    path: `people/${person.id}`,
                    method: 'PUT',
                    success: person.archived ? 'Person restored.' : 'Person archived.',
                    personId: person.id,
                    body: {
                      name: person.name,
                      priority: person.priority ?? null,
                      cadence_count: person.cadence_count ?? null,
                      cadence_unit: person.cadence_unit ?? null,
                      archived: !person.archived,
                      revision: person.revision,
                    },
                  })
                }
              >
                {person.archived ? 'Restore person' : 'Archive person'}
              </Button>
              <Button
                variant="danger"
                onClick={() =>
                  setConfirmation({
                    title: `Delete ${person.name} and all their meetup history permanently?`,
                    path: `people/${person.id}?revision=${person.revision}`,
                    method: 'DELETE',
                    success: 'Person and meetup history deleted.',
                    personId: person.id,
                  })
                }
              >
                Delete person
              </Button>
            </div>
            <dl className="person-summary">
              <div>
                <dt>Last meetup</dt>
                <dd>{person.last_seen ?? 'None logged'}</dd>
              </div>
              <div>
                <dt>Private priority</dt>
                <dd>
                  {levels.find((level) => level[0] === person.priority)?.[1].split(' - ')[0] ??
                    'None'}
                </dd>
              </div>
              <div>
                <dt>Cadence</dt>
                <dd>
                  {person.cadence_count
                    ? `Every ${person.cadence_count} ${person.cadence_unit}`
                    : 'None'}
                </dd>
              </div>
            </dl>
            <NudgeControls
              key={person.id}
              person={person}
              session={session}
              notify={notify}
              refresh={(updated) => {
                if (sessionStore.getSnapshot().session !== session) return;
                cache.setQueryData<Person[]>(libraryKey, (current) =>
                  current?.map((p) => (p.id === updated.id ? updated : p)),
                );
                refreshPeople();
              }}
              reloadConflict={reloadConflict}
            />
            <PersonContextSections
              key={`context-${person.id}`}
              person={person}
              session={session}
              notify={notify}
              onSaved={refreshPeople}
            />
          </MeetupHistory>
        </section>
      )}
      {editor === 'person' && people && (
        <PersonEditor
          person={editingPerson}
          people={people}
          session={session}
          done={(saved) => savePerson(saved, editingPerson ? 'Person saved.' : 'Person added.')}
          close={closeEditor}
          reloadConflict={reloadConflict}
        />
      )}
      {editor === 'schedule' && editingPerson && (
        <ScheduleEditor
          person={editingPerson}
          session={session}
          done={savePerson}
          close={closeEditor}
          reloadConflict={reloadConflict}
        />
      )}
      {((editor === 'meetup' && person) ||
        editor === 'group' ||
        (editor === 'confirm-plan' && editingPerson)) &&
        people && (
          <MeetupEditor
            person={
              editor === 'confirm-plan'
                ? editingPerson
                : editor === 'group'
                  ? null
                  : (person ?? null)
            }
            people={people}
            plan={editor === 'confirm-plan' ? editingPerson : null}
            meetup={editor === 'meetup' ? editingMeetup : null}
            timezone={timezone}
            session={session}
            done={(message) => {
              if (!done(message)) return;
              refreshPeople();
              void cache.invalidateQueries({ queryKey: meetupKey });
            }}
            close={closeEditor}
            reloadConflict={(failure) => reloadConflict(failure, person?.id)}
          />
        )}
      {confirmation && (
        <Dialog
          open
          title={confirmation.title}
          onRequestClose={() => {
            if (!busy) setConfirmation(null);
          }}
        >
          <div className="stack">
            <p>This change will sync to your other devices.</p>
            <Button onClick={() => setConfirmation(null)} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant="danger"
              busy={busy}
              onClick={() => {
                if (busy) return;
                setBusy(true);
                setError('');
                void journal(session, confirmation.path, confirmation.method, confirmation.body)
                  .then(
                    () => {
                      if (!done(confirmation.success)) return;
                      refreshPeople();
                      if (confirmation.meetupDelete) refreshHistory(confirmation.personId);
                      else if (confirmation.method === 'DELETE') {
                        setSelected(null);
                        cache.removeQueries({ queryKey: [...meetupKey, confirmation.personId] });
                        cache.removeQueries({ queryKey: [...contextKey, confirmation.personId] });
                      }
                    },
                    (e) => {
                      reloadConflict(
                        e,
                        confirmation.meetupDelete ? confirmation.personId : undefined,
                      );
                      setError(failureMessage(e));
                    },
                  )
                  .finally(() => setBusy(false));
              }}
            >
              Confirm
            </Button>
            {error && <p role="alert">{error}</p>}
          </div>
        </Dialog>
      )}
    </section>
  );
}
