class AddPaceToWatchlistItems < ActiveRecord::Migration[8.1]
  def change
    add_column :watchlist_items, :pace_episodes_per_week, :integer
    add_column :watchlist_items, :pace_started_on, :date
    add_column :watchlist_items, :pace_from_episode, :integer
    add_check_constraint :watchlist_items,
      "(pace_episodes_per_week IS NULL AND pace_started_on IS NULL AND pace_from_episode IS NULL) OR " \
      "(pace_episodes_per_week BETWEEN 1 AND 50 AND pace_started_on IS NOT NULL AND pace_from_episode >= 0)",
      name: "watchlist_items_pace_check"
  end
end
