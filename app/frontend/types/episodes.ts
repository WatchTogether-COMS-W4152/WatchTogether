export type EpisodePosition = { season: number; episode: number };
export type EpisodeSelection = { season: string; episode: string };

function validNumber(text: string) {
  return /^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= 9999;
}

export function hasWatchedEpisode(position: EpisodePosition | null, target: EpisodePosition) {
  return Boolean(
    position &&
    (target.season < position.season ||
      (target.season === position.season && target.episode <= position.episode)),
  );
}

export function episodeSelectionErrors(
  value: EpisodeSelection,
  seasonLengths?: number[] | null,
  maxPosition?: EpisodePosition | null,
): { season?: string[]; episode?: string[] } {
  const season = Number(value.season);
  const episode = Number(value.episode);
  const errors: { season?: string[]; episode?: string[] } = {};
  if (!validNumber(value.season)) {
    errors.season = ["Enter a whole season number from 1 to 9999."];
  } else if (seasonLengths && season > seasonLengths.length) {
    errors.season = [`This show has ${seasonLengths.length} seasons.`];
  } else if (maxPosition && season > maxPosition.season) {
    errors.season = [`Choose a season you’ve watched, up to season ${maxPosition.season}.`];
  }

  const length = seasonLengths?.[season - 1];
  if (!validNumber(value.episode)) {
    errors.episode = ["Enter a whole episode number from 1 to 9999."];
  } else if (length !== undefined && episode > length) {
    errors.episode = [`Season ${season} has ${length} episodes.`];
  } else if (
    !errors.season &&
    maxPosition &&
    !hasWatchedEpisode(maxPosition, { season, episode })
  ) {
    errors.episode = [
      `You’ve watched through ${formatEpisode(maxPosition)}. Choose an episode you’ve watched or update your progress.`,
    ];
  }

  return errors;
}

export function formatEpisode({ season, episode }: EpisodePosition) {
  return `S${season} E${episode}`;
}

export type MemberProgress = {
  id: number;
  display_name: string;
  position: EpisodePosition | null;
  caught_up: boolean;
};

export type EpisodeProgressData = {
  members: MemberProgress[];
  my_position: EpisodePosition | null;
  my_next_episode: EpisodePosition | null;
  next_episode: EpisodePosition | null;
  finished: boolean;
  everyone_caught_up: boolean;
  season_lengths: number[] | null;
};

export type EpisodeComment = {
  id: number;
  body: string;
  author: { id: number; display_name: string } | null;
  created_at: string;
  mine: boolean;
  can_delete: boolean;
};

export type DiscussionEpisode = EpisodePosition & {
  comments: EpisodeComment[];
  hidden_count: number;
};

export type Discussion = {
  viewer_position: EpisodePosition | null;
  max_body_length: number;
  episodes: DiscussionEpisode[];
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function formatCommentTime(iso: string, now: Date = new Date()) {
  const time = new Date(iso);
  const elapsed = now.getTime() - time.getTime();
  if (elapsed < MINUTE) return "just now";
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m ago`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}h ago`;
  if (elapsed < 7 * DAY) return `${Math.floor(elapsed / DAY)}d ago`;
  return time.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(time.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

export type PaceStatus = "ahead" | "on_pace" | "behind";

export type GroupPaceData =
  | { available: false }
  | { available: true; active: false }
  | {
      available: true;
      active: true;
      episodes_per_week: number;
      week: number;
      goal: EpisodePosition;
      members: { id: number; status: PaceStatus; difference: number }[];
    };

export function paceLabel(status: PaceStatus, difference: number) {
  if (status === "on_pace") return "On pace";
  const count = Math.abs(difference);
  return `${status === "ahead" ? "Ahead" : "Behind"} by ${count} ${count === 1 ? "episode" : "episodes"}`;
}
