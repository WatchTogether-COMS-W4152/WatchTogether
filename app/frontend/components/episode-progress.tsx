import { router, useForm, usePage } from "@inertiajs/react";
import { useEffect, useRef, useState } from "react";

import { availabilityPath } from "../types/availability";
import {
  formatEpisode,
  episodeSelectionErrors,
  hasWatchedEpisode,
  type EpisodePosition,
  type EpisodeProgressData,
  type MemberProgress,
} from "../types/episodes";
import Avatar from "./avatar";
import EpisodeCode from "./episode-code";
import EpisodePicker from "./episode-picker";
import { FormError } from "./field";
import InlineConfirm from "./inline-confirm";

type ProgressPageProps = {
  group: { id: number };
  item: { id: number };
  episode_progress?: EpisodeProgressData;
  filtering?: boolean;
};

export default function EpisodeProgressSection(_props: Record<string, unknown>) {
  const { props } = usePage<ProgressPageProps>();
  if (!props.episode_progress) return null;
  return (
    <EpisodeProgressPanel
      key={`${props.group.id}-${props.item.id}`}
      path={availabilityPath(
        `/groups/${props.group.id}/watchlist/${props.item.id}/progress`,
        props.filtering,
      )}
      progress={props.episode_progress}
      currentUserId={props.auth.user?.id}
    />
  );
}

export function EpisodeProgressPanel({
  path,
  progress,
  currentUserId,
}: {
  path: string;
  progress: EpisodeProgressData;
  currentUserId?: number;
}) {
  const mine = progress.my_position;
  const next = progress.next_episode;
  const form = useForm({
    season: mine ? String(mine.season) : "1",
    episode: mine ? String(mine.episode) : "1",
  });
  const pickerToggle = useRef<HTMLButtonElement>(null);
  const restorePickerFocus = useRef(false);
  const [exactOpen, setExactOpen] = useState(false);
  const [savingExact, setSavingExact] = useState(false);
  const [clearing, setClearing] = useState(false);
  const busy = form.processing || clearing;
  const started = progress.members.some((member) => member.position);
  const advanceTo = progress.my_next_episode;
  const showExact = exactOpen || Object.keys(form.errors).length > 0;
  useEffect(() => {
    if (restorePickerFocus.current && !busy && !showExact) {
      pickerToggle.current?.focus();
      restorePickerFocus.current = false;
    }
  }, [busy, showExact]);
  const selectionErrors = episodeSelectionErrors(form.data, progress.season_lengths);
  const validSelection = Object.keys(selectionErrors).length === 0;
  const selectedPosition = validSelection
    ? { season: Number(form.data.season), episode: Number(form.data.episode) }
    : null;
  const selected = selectedPosition ? formatEpisode(selectedPosition) : null;
  const movingBack = mine && selectedPosition && !hasWatchedEpisode(selectedPosition, mine);
  const savedSelection = {
    season: String(mine?.season ?? 1),
    episode: String(mine?.episode ?? 1),
  };

  function closePicker() {
    form.setData(savedSelection);
    form.clearErrors();
    setExactOpen(false);
    pickerToggle.current?.focus();
  }

  return (
    <section
      id="episode-progress"
      className="card"
      aria-labelledby="episode-progress-title"
      tabIndex={-1}
    >
      <h2 id="episode-progress-title">
        {!started ? (
          <>
            Start with <EpisodeCode position={next ?? { season: 1, episode: 1 }} next />
          </>
        ) : !next ? (
          "Everyone has finished the show"
        ) : (
          <>
            Next episode for everyone: <EpisodeCode position={next} next />
          </>
        )}
      </h2>

      {next && (
        <SeasonStrip
          members={progress.members}
          next={next}
          length={progress.season_lengths?.[next.season - 1]}
        />
      )}

      <ul className="rows" aria-label="Where everyone is">
        {progress.members.map((member) => (
          <li key={member.id} className="person-row">
            <Avatar name={member.display_name} />
            <span className="who">
              {member.display_name}
              {member.id === currentUserId && <span className="muted"> (you)</span>}
              {member.caught_up && <span className="chip">Caught up</span>}
            </span>
            {member.position ? (
              <EpisodeCode position={member.position} />
            ) : (
              <span className="chip chip-quiet">Not started</span>
            )}
          </li>
        ))}
      </ul>

      <div className="row">
        {advanceTo && (
          <button
            className="btn btn-primary"
            type="button"
            disabled={busy}
            onClick={() => {
              form.setData(savedSelection);
              form.clearErrors();
              form.transform(() => ({ next: "1" }));
              setSavingExact(false);
              form.put(path, {
                preserveScroll: true,
                onSuccess: () => {
                  form.setData({
                    season: String(advanceTo.season),
                    episode: String(advanceTo.episode),
                  });
                  setExactOpen(false);
                },
              });
            }}
          >
            Watched next episode ({formatEpisode(advanceTo)})
          </button>
        )}
        <button
          className="btn btn-quiet"
          type="button"
          ref={pickerToggle}
          disabled={busy}
          aria-expanded={showExact}
          aria-controls="exact-progress"
          onClick={() => {
            if (showExact) closePicker();
            else {
              form.setData(savedSelection);
              form.clearErrors();
              setExactOpen(true);
            }
          }}
        >
          Choose episode
        </button>
      </div>

      {showExact && (
        <form
          id="exact-progress"
          className="form"
          aria-label="Set watched progress"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (busy || !validSelection) return;
            form.transform((data) => data);
            setSavingExact(true);
            form.put(path, {
              preserveScroll: true,
              onSuccess: () => {
                restorePickerFocus.current = true;
                setExactOpen(false);
              },
            });
          }}
        >
          <EpisodePicker
            id="progress-picker"
            value={form.data}
            onChange={(selection) => {
              form.setData(selection);
              form.clearErrors();
            }}
            seasonLengths={progress.season_lengths}
            watchedPosition={mine}
            disabled={busy}
            errors={{ ...form.errors, ...selectionErrors }}
          />
          {selected && (
            <div className="well">
              <strong>Mark watched through {selected}</strong>
              <p className="field-hint">
                {movingBack
                  ? "Comments on later episodes will be hidden again. Your own comments stay visible."
                  : "Marks this and earlier episodes as watched, unlocking their discussions."}
              </p>
            </div>
          )}
          <FormError errors={form.errors} />
          <div className="row">
            <button
              className="btn btn-secondary btn-sm"
              type="submit"
              disabled={busy || !validSelection}
            >
              {form.processing && savingExact ? "Saving…" : "Save progress"}
            </button>
            <button
              className="btn btn-quiet btn-sm"
              type="button"
              disabled={busy}
              onClick={closePicker}
            >
              Cancel
            </button>
            {mine && (
              <InlineConfirm
                label="Clear my progress"
                question="Clear your progress? Comments on episodes you haven't reached will be hidden again."
                confirmLabel="Yes, clear"
                pendingLabel="Clearing…"
                pending={busy}
                onConfirm={() =>
                  router.delete(path, {
                    preserveScroll: true,
                    onStart: () => setClearing(true),
                    onSuccess: () => {
                      form.setData({ season: "1", episode: "1" });
                      form.clearErrors();
                      restorePickerFocus.current = true;
                      setExactOpen(false);
                    },
                    onFinish: () => setClearing(false),
                  })
                }
              />
            )}
          </div>
        </form>
      )}
    </section>
  );
}

function SeasonStrip({
  members,
  next,
  length,
}: {
  members: MemberProgress[];
  next: EpisodePosition;
  length?: number;
}) {
  const furthest = Math.max(
    0,
    ...members.flatMap((member) =>
      member.position?.season === next.season ? [member.position.episode] : [],
    ),
  );
  const episodes = Array.from(
    { length: length ?? Math.max(furthest + 1, next.episode) },
    (_, index) => index + 1,
  );
  return (
    <>
      <ol className="strip" aria-label={`Season ${next.season}`}>
        {episodes.map((episode) =>
          episode < next.episode ? (
            <li
              key={episode}
              className="cell cell-watched"
              aria-label={`E${episode}, everyone has watched`}
            >
              {episode}
            </li>
          ) : episode === next.episode ? (
            <li
              key={episode}
              className="cell cell-next"
              aria-label={`E${episode}, next episode for everyone`}
            >
              {episode}
            </li>
          ) : (
            <li key={episode} className="cell cell-ahead" aria-label={`E${episode}`}>
              {episode}
            </li>
          ),
        )}
      </ol>
    </>
  );
}
