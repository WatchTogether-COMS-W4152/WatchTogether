import { router, useForm, usePage } from "@inertiajs/react";
import { useRef, useState } from "react";

import { availabilityPath } from "../types/availability";
import {
  formatCommentTime,
  formatEpisode,
  episodeSelectionErrors,
  hasWatchedEpisode,
  type Discussion,
  type DiscussionEpisode,
  type EpisodeComment,
  type EpisodeProgressData,
} from "../types/episodes";
import Avatar from "./avatar";
import EpisodeCode from "./episode-code";
import EpisodePicker from "./episode-picker";
import { FormError } from "./field";
import InlineConfirm from "./inline-confirm";

type DiscussionPageProps = {
  group: { id: number };
  item: { id: number };
  discussion?: Discussion;
  episode_progress?: EpisodeProgressData;
  filtering?: boolean;
};

function hiddenLabel({ hidden_count: count }: DiscussionEpisode) {
  return `${count === 1 ? "1 comment" : `${count} comments`} hidden until you watch it`;
}

export default function EpisodeDiscussionSection(_props: Record<string, unknown>) {
  const { group, item, discussion, episode_progress, filtering } =
    usePage<DiscussionPageProps>().props;
  if (!discussion) return null;

  const basePath = `/groups/${group.id}/watchlist/${item.id}/comments`;
  return (
    <DiscussionPanel
      key={basePath}
      path={availabilityPath(basePath, filtering)}
      basePath={basePath}
      filtering={filtering}
      discussion={discussion}
      seasonLengths={episode_progress?.season_lengths}
    />
  );
}

function DiscussionPanel({
  path,
  basePath,
  filtering,
  discussion,
  seasonLengths,
}: {
  path: string;
  basePath: string;
  filtering?: boolean;
  discussion: Discussion;
  seasonLengths?: number[] | null;
}) {
  const position = discussion.viewer_position;
  const visible = discussion.episodes.reduce((sum, entry) => sum + entry.comments.length, 0);
  const hidden = discussion.episodes.reduce((sum, entry) => sum + entry.hidden_count, 0);
  const total = visible + hidden;
  const bodyInput = useRef<HTMLTextAreaElement>(null);
  const [posted, setPosted] = useState("");
  const form = useForm({
    season: String(position?.season ?? 1),
    episode: String(position?.episode ?? 1),
    body: "",
  });
  const positionKey = position ? formatEpisode(position) : null;
  const [lastPosition, setLastPosition] = useState(positionKey);
  if (lastPosition !== positionKey) {
    setLastPosition(positionKey);
    // Start at the newly recorded episode without retargeting an existing draft.
    if (position && !form.data.body && !form.processing) {
      form.setData({
        season: String(position.season),
        episode: String(position.episode),
        body: "",
      });
    }
  }
  const season = Number(form.data.season);
  const episode = Number(form.data.episode);
  const wholeSeason = Number.isInteger(season) && season >= 1 && season <= 9999;
  const wholeEpisode = Number.isInteger(episode) && episode >= 1 && episode <= 9999;
  const target = wholeSeason && wholeEpisode ? formatEpisode({ season, episode }) : null;
  const selectionErrors = episodeSelectionErrors(form.data, seasonLengths, position);
  const canPost =
    position &&
    !selectionErrors.season &&
    !selectionErrors.episode &&
    form.data.body.trim().length > 0 &&
    form.data.body.length <= discussion.max_body_length &&
    !form.processing;

  return (
    <section className="discussion" aria-labelledby="discussion-title">
      <div className="section-title">
        <h2 id="discussion-title">Discussion</h2>
        <span className="meta">
          {total} {total === 1 ? "comment" : "comments"}
        </span>
      </div>
      <div className="discussion-safety">
        <div>
          <strong>Spoiler protection is on</strong>
          <p>
            {position
              ? `You’ve watched through ${formatEpisode(position)}. `
              : "Mark an episode as watched to comment. "}
            Other members’ comments on later episodes stay hidden. Your own comments are always
            visible.
          </p>
        </div>
        <a className="discussion-progress-link" href="#episode-progress">
          {position ? "Update progress" : "Set your progress"}
        </a>
      </div>
      {(position || form.data.body.length > 0) && (
        <form
          className="card comment-form"
          aria-label="Write a comment"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!canPost) return;
            setPosted("");
            form.post(path, {
              preserveScroll: true,
              onSuccess: () => {
                form.reset("body");
                setPosted(`Comment posted on ${target}.`);
              },
            });
          }}
        >
          <div className="comment-form-heading">
            <strong>Join the discussion</strong>
            <p className="field-hint">Choose the episode you’re discussing.</p>
          </div>
          <EpisodePicker
            id="comment"
            value={form.data}
            onChange={(selection) => {
              form.setData({ ...form.data, ...selection });
              form.clearErrors("season", "episode");
              setPosted("");
            }}
            seasonLengths={seasonLengths}
            maxPosition={position}
            disabled={form.processing || !position}
            errors={{ ...form.errors, ...selectionErrors }}
          />
          <div className="field">
            <label htmlFor="comment-body">{target ? `Comment on ${target}` : "Comment"}</label>
            <p className="field-hint" id="comment-boundary">
              {target
                ? `Keep your comment to ${target} and earlier. Members who have reached this episode can read it.`
                : "Choose an episode you’ve watched, and avoid spoilers from later episodes."}
            </p>
            <textarea
              ref={bodyInput}
              id="comment-body"
              name="comment-body"
              rows={4}
              placeholder="What did you think of this episode?"
              maxLength={discussion.max_body_length}
              disabled={form.processing}
              value={form.data.body}
              aria-invalid={Boolean(form.errors.body?.length)}
              aria-describedby={`comment-boundary comment-length${form.errors.body?.length ? " comment-body-error" : ""}`}
              onChange={(event) => {
                form.setData("body", event.target.value);
                form.clearErrors("body");
                setPosted("");
              }}
            />
            {form.errors.body?.length ? (
              <p className="field-error" id="comment-body-error" role="alert">
                {form.errors.body.join(". ")}
              </p>
            ) : null}
          </div>
          <FormError errors={form.errors} />
          <div className="comment-form-footer">
            <span className="field-hint" id="comment-length">
              {form.data.body.length} / {discussion.max_body_length} characters
            </span>
            <button className="btn btn-primary" type="submit" disabled={!canPost}>
              {form.processing ? "Posting…" : "Post comment"}
            </button>
          </div>
          {!position && (
            <p className="field-hint">Your draft is kept here. Set your progress to post it.</p>
          )}
          <output className={posted ? "comment-status" : "visually-hidden"}>{posted}</output>
        </form>
      )}
      {hidden > 0 && (
        <p className="meta">
          {visible} visible · {hidden} hidden
        </p>
      )}
      {discussion.episodes.length === 0 ? (
        <div className="discussion-empty">
          <strong>No comments yet.</strong>
          <p className="muted">
            {position
              ? "Start the conversation about an episode you’ve watched."
              : "The conversation starts after your first episode."}
          </p>
        </div>
      ) : (
        <ol className="thread">
          {discussion.episodes.map((entry) => (
            <li key={`${entry.season}-${entry.episode}`} className="thread-ep">
              <header>
                <h3>
                  <EpisodeCode position={entry} />
                </h3>
                {hasWatchedEpisode(position, entry) && (
                  <button
                    className="btn btn-quiet btn-sm thread-comment"
                    type="button"
                    disabled={form.processing}
                    onClick={() => {
                      form.setData({
                        ...form.data,
                        season: String(entry.season),
                        episode: String(entry.episode),
                      });
                      form.clearErrors("season", "episode");
                      setPosted("");
                      bodyInput.current?.focus();
                    }}
                  >
                    Comment on {formatEpisode(entry)}
                  </button>
                )}
              </header>
              {entry.comments.length > 0 && (
                <ul className="comments">
                  {entry.comments.map((comment) => (
                    <Comment
                      key={comment.id}
                      comment={comment}
                      path={availabilityPath(`${basePath}/${comment.id}`, filtering)}
                    />
                  ))}
                </ul>
              )}
              {entry.hidden_count > 0 && (
                <div className="shutter">
                  <span className="shutter-label">{hiddenLabel(entry)}</span>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Comment({ comment, path }: { comment: EpisodeComment; path: string }) {
  const [deleting, setDeleting] = useState(false);
  const name = comment.author?.display_name ?? "Former member";

  return (
    <li className={comment.mine ? "comment is-mine" : "comment"}>
      <Avatar name={name} size="sm" />
      <div className="bubble">
        <div className="bubble-meta">
          <strong>{comment.mine ? `${name} (you)` : name}</strong>
          <time dateTime={comment.created_at} title={new Date(comment.created_at).toLocaleString()}>
            {formatCommentTime(comment.created_at)}
          </time>
        </div>
        <p>{comment.body}</p>
        {comment.can_delete && (
          <div className="bubble-actions">
            <InlineConfirm
              flush
              label="Delete"
              accessibleLabel={`Delete comment by ${name}`}
              question="Delete this comment?"
              confirmLabel="Yes, delete"
              pendingLabel="Deleting…"
              pending={deleting}
              onConfirm={() =>
                router.delete(path, {
                  preserveScroll: true,
                  onStart: () => setDeleting(true),
                  onFinish: () => setDeleting(false),
                })
              }
            />
          </div>
        )}
      </div>
    </li>
  );
}
