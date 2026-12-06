import { Link } from "@inertiajs/react";
import { useState } from "react";

import AddTitleForm from "../../components/add-title-form";
import EpisodeCode from "../../components/episode-code";
import GroupHeader from "../../components/group-header";
import Layout from "../../components/layout";
import { MediaMeta, Poster } from "../../components/media-details";
import {
  WatchabilityFilter,
  WatchabilityLabel,
  type Watchability,
} from "../../components/watchability";
import { availabilityPath, type AvailabilitySummary } from "../../types/availability";
import type { MediaMetadata } from "../../types/catalog";
import type { EpisodePosition } from "../../types/episodes";

type WatchlistItem = MediaMetadata & {
  id: number;
  title: string;
  watched: boolean;
  next_episode?: EpisodePosition | null;
  watchability?: Watchability;
};

type Group = {
  id: number;
  name: string;
};

export default function Watchlist({
  group,
  watchlist_items,
  filtering = false,
  availability_summary: summary,
}: {
  group: Group;
  watchlist_items: WatchlistItem[];
  filtering?: boolean;
  availability_summary?: AvailabilitySummary;
}) {
  const availability = summary ?? {
    total_count: watchlist_items.length,
    included_count: watchlist_items.filter((item) => item.watchability?.included).length,
    services_selected: true,
  };
  const [adding, setAdding] = useState(!filtering && availability.total_count === 0);
  const path = `/groups/${group.id}/watchlist`;

  return (
    <Layout title={`Watchlist · ${group.name}`} section="groups">
      <GroupHeader
        group={group}
        current="watchlist"
        filtering={filtering}
        actions={
          !adding && (
            <button
              className="btn btn-primary btn-sm"
              type="button"
              onClick={() => setAdding(true)}
            >
              Add a title
            </button>
          )
        }
      />

      {adding && (
        <AddTitleForm
          groupId={group.id}
          action={availabilityPath(path, filtering)}
          submitLabel="Add to watchlist"
          onClose={availability.total_count > 0 || filtering ? () => setAdding(false) : undefined}
        />
      )}

      <WatchabilityFilter filtering={filtering} path={path} summary={availability} />

      <section aria-labelledby="watchlist-titles">
        <h2 id="watchlist-titles" className="visually-hidden">
          Movies and shows
        </h2>
        {filtering && watchlist_items.length === 0 ? null : watchlist_items.length === 0 ? (
          <p className="muted">Nothing on the watchlist yet.</p>
        ) : (
          <ul className="poster-grid">
            {watchlist_items.map((item) => (
              <li key={item.id}>
                <Link
                  className="poster-card"
                  href={availabilityPath(`${path}/${item.id}`, filtering)}
                >
                  <Poster title={item.title} poster_url={item.poster_url}>
                    {item.next_episode && !item.watched ? (
                      <EpisodeCode position={item.next_episode} next />
                    ) : item.watched ? (
                      <span className="chip">Watched</span>
                    ) : null}
                  </Poster>
                  <h3>{item.title}</h3>
                  <MediaMeta media={item} />
                  <WatchabilityLabel watchability={item.watchability} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Layout>
  );
}
