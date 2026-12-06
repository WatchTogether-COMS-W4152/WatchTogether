import { Link, router } from "@inertiajs/react";
import { useEffect, useId, useRef, useState } from "react";

import { availabilityPath, type AvailabilitySummary } from "../types/availability";

export type Watchability = {
  included: boolean;
  label: string;
};

export const EMPTY_FILTER_MESSAGE = "No matches with the current services.";

export function WatchabilityFilter({
  filtering,
  path,
  summary,
}: {
  filtering: boolean;
  path: string;
  summary: AvailabilitySummary;
}) {
  const [pending, setPending] = useState(false);
  const allTitles = useRef<HTMLButtonElement>(null);
  const restoreAllTitlesFocus = useRef(false);
  const descriptionId = useId();
  const selectedCount = filtering ? summary.included_count : summary.total_count;
  const titleNoun = summary.total_count === 1 ? "title" : "titles";
  const profilePath = `/profile?return_to=${encodeURIComponent(availabilityPath(path, filtering))}`;

  useEffect(() => {
    if (!filtering && restoreAllTitlesFocus.current) {
      allTitles.current?.focus();
      restoreAllTitlesFocus.current = false;
    }
  }, [filtering]);

  function changeFilter(next: boolean) {
    if (pending || next === filtering) return;
    setPending(true);
    router.get(path, next ? { where: "everyone" } : {}, {
      preserveScroll: true,
      preserveState: true,
      onFinish: () => setPending(false),
    });
  }

  return (
    <section
      className="watchability-filter"
      aria-label="Streaming availability"
      aria-busy={pending}
    >
      <div className="availability-toolbar">
        <fieldset
          className="availability-options"
          aria-label="Filter by streaming availability"
          aria-describedby={descriptionId}
        >
          <button
            type="button"
            aria-label="All titles"
            ref={allTitles}
            aria-pressed={!filtering}
            aria-disabled={pending}
            onClick={() => changeFilter(false)}
          >
            All titles{" "}
            <span className="availability-count" aria-hidden="true">
              {summary.total_count}
            </span>
          </button>
          <button
            type="button"
            aria-label="Everyone can watch"
            aria-pressed={filtering}
            aria-disabled={pending}
            onClick={() => changeFilter(true)}
          >
            Everyone can watch{" "}
            <span className="availability-count" aria-hidden="true">
              {summary.included_count}
            </span>
          </button>
        </fieldset>
        <Link href={profilePath} className="availability-settings">
          {summary.services_selected ? "Edit your services" : "Choose your services"}
        </Link>
      </div>
      <p id={descriptionId} className="meta">
        Everyone needs a saved service or a free option. US availability; rentals and purchases
        excluded.
      </p>
      {!summary.services_selected && (
        <p className="availability-hint">
          You haven’t saved any services. Only free options can match for you.
        </p>
      )}
      <output className="availability-status meta" aria-atomic="true">
        {pending
          ? "Updating titles…"
          : filtering
            ? `Showing ${selectedCount} of ${summary.total_count} ${titleNoun}`
            : `${summary.included_count} of ${summary.total_count} ${titleNoun} available to everyone`}
      </output>
      {filtering && summary.included_count === 0 && (
        <div className="availability-empty">
          <h3>{EMPTY_FILTER_MESSAGE}</h3>
          <p className="meta">
            Check your services, ask your group to update theirs, or explore all titles.
          </p>
          <button
            className="btn btn-secondary btn-sm"
            type="button"
            aria-disabled={pending}
            onClick={() => {
              restoreAllTitlesFocus.current = true;
              changeFilter(false);
            }}
          >
            Show all titles
          </button>
        </div>
      )}
    </section>
  );
}

export function WatchabilityLabel({ watchability }: { watchability?: Watchability }) {
  if (!watchability) return null;
  return (
    <p className="meta availability-label" data-included={watchability.included}>
      {watchability.label}
    </p>
  );
}
