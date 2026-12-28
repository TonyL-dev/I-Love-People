import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import type { components } from '../api/schema';
import { contextKey } from '../api/accountCache';
import { sessionStore, type Session } from '../auth/client';
import { Button } from '../ui/Button';
import { RequiredLabel } from '../ui/RequiredLabel';
import { Dialog } from '../ui/Dialog';
import { failureMessage, journal, type Person } from './client';

type Context = components['schemas']['PersonContext'];
type Draft = {
  personal_note: string;
  conversation_topics: NonNullable<Context['conversation_topics']>;
};

function ContextEditor({
  person,
  context,
  section,
  session,
  close,
  saved,
}: {
  person: Person;
  context: Context;
  section: 'notes' | 'topics';
  session: Session;
  close: () => void;
  saved: (context: Context) => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { isDirty, isSubmitting, errors },
  } = useForm<Draft>({
    defaultValues: {
      personal_note: context.personal_note ?? '',
      conversation_topics: context.conversation_topics ?? [],
    },
  });
  const topics = useFieldArray({ control, name: 'conversation_topics', keyName: 'fieldKey' });
  const submit = handleSubmit(async (draft) => {
    try {
      const result = await journal<Context>(session, `people/${person.id}/context`, 'PUT', {
        ...draft,
        revision: context.revision,
      });
      if (sessionStore.getSnapshot().session === session) saved(result);
    } catch (failure) {
      setError('root.save', { message: failureMessage(failure) });
    }
  });
  return (
    <Dialog
      open
      title={section === 'notes' ? 'Edit personal notes' : 'Edit conversation topics'}
      initialFocus="close"
      onRequestClose={() => {
        if (!isSubmitting && (!isDirty || window.confirm('Discard unsaved changes?'))) close();
      }}
    >
      <form className="stack" onSubmit={(event) => void submit(event)}>
        {section === 'notes' ? (
          <label>
            Personal notes
            <textarea maxLength={4000} rows={6} {...register('personal_note')} />
          </label>
        ) : (
          <>
            {topics.fields.map((topic, index) => (
              <div className="surface stack stack--small" key={topic.fieldKey}>
                <RequiredLabel text={`Topic ${index + 1}`}>
                  <textarea
                    required
                    maxLength={500}
                    {...register(`conversation_topics.${index}.text`, {
                      required: true,
                      validate: (value) => !!value.trim(),
                    })}
                  />
                </RequiredLabel>
                <label className="checkbox-row">
                  <input type="checkbox" {...register(`conversation_topics.${index}.discussed`)} />{' '}
                  Discussed
                </label>
                <Button variant="danger" onClick={() => topics.remove(index)}>
                  Delete topic {index + 1}
                </Button>
              </div>
            ))}
            <Button
              disabled={topics.fields.length >= 100}
              onClick={() => topics.append({ id: crypto.randomUUID(), text: '', discussed: false })}
            >
              Add topic
            </Button>
            {errors.conversation_topics && (
              <p role="alert" className="error-text">
                Enter text for each topic.
              </p>
            )}
          </>
        )}
        {errors.root?.save?.message && (
          <p role="alert" className="error-text">
            {errors.root.save.message}
          </p>
        )}
        <Button type="submit" variant="primary" busy={isSubmitting} disabled={!isDirty}>
          Save {section === 'notes' ? 'notes' : 'topics'}
        </Button>
      </form>
    </Dialog>
  );
}

export function PersonContextSections({
  person,
  session,
  notify,
  onSaved,
}: {
  person: Person;
  session: Session;
  notify: (message: string) => void;
  onSaved: () => void;
}) {
  const [notesOpen, setNotesOpen] = useState(false);
  const [topicsOpen, setTopicsOpen] = useState(false);
  const [showDiscussed, setShowDiscussed] = useState(false);
  const [editing, setEditing] = useState<{ section: 'notes' | 'topics'; context: Context } | null>(
    null,
  );
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: [...contextKey, person.id, person.revision],
    queryFn: ({ signal }) =>
      journal<Context>(session, `people/${person.id}/context`, 'GET', undefined, signal),
    enabled: notesOpen || topicsOpen,
  });
  const context = query.data;
  const topics = context?.conversation_topics ?? [];
  function status() {
    return query.isError ? (
      <div className="stack">
        <p role="alert" className="error-text">
          Personal context could not be loaded.
        </p>
        <Button onClick={() => void query.refetch()}>Retry</Button>
      </div>
    ) : (
      <p className="secondary">Loading…</p>
    );
  }
  return (
    <>
      <details
        className="recent-meetups"
        onToggle={(event) => setNotesOpen(event.currentTarget.open)}
      >
        <summary>
          <span>Personal notes</span>
          <ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
        </summary>
        {notesOpen && (
          <div className="stack history-entry-body">
            {context ? (
              <>
                <p className="meetup-note">{context.personal_note || 'No personal notes yet.'}</p>
                <Button onClick={() => setEditing({ section: 'notes', context })}>
                  Edit notes
                </Button>
              </>
            ) : (
              status()
            )}
          </div>
        )}
      </details>
      <details
        className="recent-meetups"
        onToggle={(event) => setTopicsOpen(event.currentTarget.open)}
      >
        <summary>
          <span>Conversation topics</span>
          <ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
        </summary>
        {topicsOpen && (
          <div className="stack history-entry-body">
            {context ? (
              <>
                {topics.filter((topic) => !topic.discussed).length === 0 && <p>No open topics.</p>}
                <ul className="topic-list">
                  {topics
                    .filter((topic) => !topic.discussed || showDiscussed)
                    .map((topic) => (
                      <li key={topic.id}>
                        {topic.text}
                        {topic.discussed && (
                          <span className="supporting secondary"> (Discussed)</span>
                        )}
                      </li>
                    ))}
                </ul>
                {topics.some((topic) => topic.discussed) && (
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={showDiscussed}
                      onChange={(event) => setShowDiscussed(event.target.checked)}
                    />{' '}
                    Show discussed topics
                  </label>
                )}
                <Button onClick={() => setEditing({ section: 'topics', context })}>
                  Manage topics
                </Button>
              </>
            ) : (
              status()
            )}
          </div>
        )}
      </details>
      {editing && (
        <ContextEditor
          person={person}
          context={editing.context}
          section={editing.section}
          session={session}
          close={() => {
            setEditing(null);
            void query.refetch();
          }}
          saved={(result) => {
            cache.setQueryData([...contextKey, person.id, person.revision], result);
            cache.setQueryData([...contextKey, person.id, result.revision], result);
            notify(
              editing.section === 'notes' ? 'Personal notes saved.' : 'Conversation topics saved.',
            );
            setEditing(null);
            onSaved();
          }}
        />
      )}
    </>
  );
}
