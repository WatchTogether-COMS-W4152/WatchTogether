import { useState } from "react";

import { hasWatchedEpisode, type EpisodePosition, type EpisodeSelection } from "../types/episodes";

const PAGE_SIZE = 24;
const MAX_POSITION = 9999;

type PickerErrors = { season?: string[]; episode?: string[] };

export default function EpisodePicker({
  id,
  value,
  onChange,
  seasonLengths,
  maxPosition,
  watchedPosition,
  disabled = false,
  errors = {},
}: {
  id: string;
  value: EpisodeSelection;
  onChange: (value: EpisodeSelection) => void;
  seasonLengths?: number[] | null;
  maxPosition?: EpisodePosition | null;
  watchedPosition?: EpisodePosition | null;
  disabled?: boolean;
  errors?: PickerErrors;
}) {
  const season = Number(value.season);
  const episode = Number(value.episode);
  const maxSeason = Math.min(
    seasonLengths?.length ?? MAX_POSITION,
    maxPosition?.season ?? MAX_POSITION,
  );
  const allowedSeason = Number.isInteger(season) && season >= 1 && season <= maxSeason;
  const maxEpisode = allowedSeason
    ? Math.min(
        seasonLengths?.[season - 1] ?? MAX_POSITION,
        season === maxPosition?.season ? maxPosition.episode : MAX_POSITION,
      )
    : 0;
  const pageCount = Math.ceil(maxEpisode / PAGE_SIZE);
  const selectedPage = Math.max(0, Math.floor((episode - 1) / PAGE_SIZE) || 0);
  const [page, setPage] = useState(selectedPage);
  const selectionKey = `${value.season}-${value.episode}`;
  const [lastSelection, setLastSelection] = useState(selectionKey);
  if (lastSelection !== selectionKey) {
    setLastSelection(selectionKey);
    setPage(selectedPage);
  }
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const start = currentPage * PAGE_SIZE + 1;
  const end = Math.min(start + PAGE_SIZE - 1, maxEpisode);
  const seasonErrorId = errors.season?.length ? `${id}-season-error` : undefined;
  const episodeErrorId = errors.episode?.length ? `${id}-episode-error` : undefined;

  return (
    <div className="episode-picker">
      {seasonLengths ? (
        <>
          <div className="episode-picker-toolbar">
            <div className="field episode-picker-season">
              <label htmlFor={`${id}-season`}>Season</label>
              <select
                id={`${id}-season`}
                value={value.season}
                disabled={disabled || maxSeason === 0}
                aria-invalid={Boolean(seasonErrorId)}
                aria-describedby={seasonErrorId}
                onChange={(event) => onChange({ season: event.target.value, episode: "1" })}
              >
                {!allowedSeason && (
                  <option value={value.season} disabled>
                    Season {value.season || "—"} · unavailable
                  </option>
                )}
                {Array.from({ length: maxSeason }, (_, index) => (
                  <option key={index + 1} value={index + 1} disabled={seasonLengths[index] === 0}>
                    Season {index + 1}
                  </option>
                ))}
              </select>
            </div>
            {pageCount > 1 && (
              <div className="field episode-picker-range">
                <label htmlFor={`${id}-range`}>Episode range</label>
                <select
                  id={`${id}-range`}
                  value={currentPage}
                  disabled={disabled}
                  onChange={(event) => setPage(Number(event.target.value))}
                >
                  {Array.from({ length: pageCount }, (_, index) => (
                    <option key={index} value={index}>
                      Episodes {index * PAGE_SIZE + 1}–
                      {Math.min((index + 1) * PAGE_SIZE, maxEpisode)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          {seasonErrorId && (
            <p className="field-error" role="alert" id={seasonErrorId}>
              {errors.season?.join(". ")}
            </p>
          )}
          <fieldset
            className="episode-picker-episodes"
            disabled={disabled}
            aria-describedby={episodeErrorId}
          >
            <legend>Episode</legend>
            {maxEpisode > 0 ? (
              <div className="episode-picker-grid">
                {Array.from({ length: end - start + 1 }, (_, index) => {
                  const number = start + index;
                  const watched = hasWatchedEpisode(watchedPosition ?? null, {
                    season,
                    episode: number,
                  });
                  return (
                    <label
                      key={number}
                      className="episode-choice"
                      data-selected={episode === number}
                      data-watched={watched}
                    >
                      <input
                        type="radio"
                        name={`${id}-episode`}
                        value={number}
                        checked={episode === number}
                        aria-label={`Episode ${number}`}
                        aria-describedby={episodeErrorId}
                        onChange={() => onChange({ season: value.season, episode: String(number) })}
                      />
                      <span className="episode-choice-label" aria-hidden="true">
                        {watched && <span className="episode-choice-check">✓</span>}
                        {number}
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="field-hint">No episodes available in this season.</p>
            )}
          </fieldset>
          {episodeErrorId && (
            <p className="field-error" role="alert" id={episodeErrorId}>
              {errors.episode?.join(". ")}
            </p>
          )}
          <p className="field-hint">
            {maxPosition
              ? "Only episodes you’ve watched are available."
              : "Choose the last episode you finished. Checkmarks show your saved progress."}
          </p>
        </>
      ) : (
        <>
          <div className="episode-picker-manual">
            <EpisodeStepper
              id={`${id}-season`}
              label="Season"
              value={value.season}
              max={maxSeason}
              disabled={disabled}
              error={errors.season}
              onChange={(next) => onChange({ season: next, episode: "1" })}
            />
            <EpisodeStepper
              id={`${id}-episode`}
              label="Episode"
              value={value.episode}
              max={maxEpisode}
              disabled={disabled || !allowedSeason}
              error={errors.episode}
              onChange={(next) => onChange({ ...value, episode: next })}
            />
          </div>
          <p className="field-hint">
            Episode list unavailable. Use + / − or enter an exact number.
          </p>
        </>
      )}
    </div>
  );
}

function EpisodeStepper({
  id,
  label,
  value,
  max,
  disabled,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  max: number;
  disabled: boolean;
  error?: string[];
  onChange: (value: string) => void;
}) {
  const number = Number(value);
  const valid = /^\d+$/.test(value) && number >= 1 && number <= max;
  const errorId = error?.length ? `${id}-error` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="episode-stepper">
        <button
          type="button"
          aria-label={`Previous ${label.toLowerCase()}`}
          disabled={disabled || !valid || number <= 1}
          onClick={() => onChange(String(number - 1))}
        >
          −
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={value}
          disabled={disabled}
          aria-invalid={Boolean(errorId)}
          aria-describedby={errorId}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          aria-label={`Next ${label.toLowerCase()}`}
          disabled={disabled || !valid || number >= max}
          onClick={() => onChange(String(number + 1))}
        >
          +
        </button>
      </div>
      {errorId && (
        <p className="field-error" id={errorId} role="alert">
          {error?.join(". ")}
        </p>
      )}
    </div>
  );
}
