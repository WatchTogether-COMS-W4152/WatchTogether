import { router, useForm, usePage } from "@inertiajs/react";
import { useEffect, useRef, useState } from "react";

import { availabilityPath } from "../types/availability";
import { paceLabel, type EpisodeProgressData, type GroupPaceData } from "../types/episodes";
import Avatar from "./avatar";
import EpisodeCode from "./episode-code";
import Field from "./field";
import InlineConfirm from "./inline-confirm";

type PacePageProps = {
  group: { id: number };
  item: { id: number };
  group_pace?: GroupPaceData;
  episode_progress?: EpisodeProgressData;
  filtering?: boolean;
};

export default function GroupPaceSection(_props: Record<string, unknown>) {
  const { props } = usePage<PacePageProps>();
  if (!props.group_pace?.available) return null;
  return (
    <GroupPacePanel
      key={`${props.group.id}-${props.item.id}`}
      path={availabilityPath(
        `/groups/${props.group.id}/watchlist/${props.item.id}/pace`,
        props.filtering,
      )}
      pace={props.group_pace}
      names={Object.fromEntries(
        (props.episode_progress?.members ?? []).map((member) => [member.id, member.display_name]),
      )}
      currentUserId={props.auth.user?.id}
    />
  );
}

export function GroupPacePanel({
  path,
  pace,
  names,
  currentUserId,
}: {
  path: string;
  pace: Exclude<GroupPaceData, { available: false }>;
  names: Record<number, string>;
  currentUserId?: number;
}) {
  const savedValue = pace.active ? String(pace.episodes_per_week) : "2";
  const form = useForm({ episodes_per_week: savedValue });
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const changeButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const busy = form.processing || removing;
  const showForm = !pace.active || editing || Boolean(form.errors.episodes_per_week);

  useEffect(() => {
    if (editing) document.getElementById("episodes_per_week")?.focus();
  }, [editing]);

  useEffect(() => {
    if (restoreFocus.current && !showForm) {
      changeButton.current?.focus();
      restoreFocus.current = false;
    }
  }, [showForm]);

  function closeForm() {
    form.setData("episodes_per_week", savedValue);
    form.clearErrors();
    restoreFocus.current = true;
    setEditing(false);
  }

  return (
    <section id="group-pace" className="card" aria-labelledby="group-pace-title">
      <h2 id="group-pace-title">
        {pace.active ? (
          <>
            Week {pace.week} goal: <EpisodeCode position={pace.goal} next />
          </>
        ) : (
          "Set a group pace"
        )}
      </h2>

      {pace.active && (
        <>
          <p className="muted">
            {pace.episodes_per_week} {pace.episodes_per_week === 1 ? "episode" : "episodes"} a week
          </p>
          <ul className="rows" aria-label="Who is on pace">
            {pace.members.map((member) => (
              <li key={member.id} className="person-row">
                <Avatar name={names[member.id] ?? ""} />
                <span className="who">
                  {names[member.id]}
                  {member.id === currentUserId && <span className="muted"> (you)</span>}
                </span>
                <span className={`chip pace-${member.status}`}>
                  {paceLabel(member.status, member.difference)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {showForm ? (
        <form
          className="form"
          aria-label="Set group pace"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            form.put(path, {
              preserveScroll: true,
              onSuccess: () => {
                restoreFocus.current = true;
                setEditing(false);
              },
            });
          }}
        >
          <Field
            label="Episodes a week"
            name="episodes_per_week"
            type="number"
            inputMode="numeric"
            min={1}
            max={50}
            value={form.data.episodes_per_week}
            onChange={(event) => form.setData("episodes_per_week", event.target.value)}
            error={form.errors.episodes_per_week}
          />
          <div className="row">
            <button className="btn btn-secondary btn-sm" type="submit" disabled={busy}>
              {form.processing ? "Saving…" : pace.active ? "Restart pace" : "Set pace"}
            </button>
            {editing && (
              <button
                className="btn btn-quiet btn-sm"
                type="button"
                disabled={busy}
                onClick={closeForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="row">
          <button
            ref={changeButton}
            className="btn btn-quiet btn-sm"
            type="button"
            disabled={busy}
            onClick={() => {
              form.setData("episodes_per_week", savedValue);
              form.clearErrors();
              setEditing(true);
            }}
          >
            Change pace
          </button>
          <InlineConfirm
            label="Stop pacing"
            question="Stop pacing this show for the whole group?"
            confirmLabel="Yes, stop"
            pendingLabel="Stopping…"
            pending={busy}
            onConfirm={() =>
              router.delete(path, {
                preserveScroll: true,
                onStart: () => setRemoving(true),
                onFinish: () => setRemoving(false),
              })
            }
          />
        </div>
      )}
    </section>
  );
}
