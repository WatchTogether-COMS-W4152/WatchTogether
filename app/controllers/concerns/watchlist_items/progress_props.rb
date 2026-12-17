module WatchlistItems
  module ProgressProps
    private

    def progress_props(item)
      return {} unless item.episodic?

      progress = item.group_progress
      mine = progress.entries.find { |entry| entry.user.id == current_user.id }

      {
        episode_progress: {
          members: progress.entries.map do |entry|
            {
              id: entry.user.id,
              display_name: entry.user.display_name,
              position: entry.position,
              caught_up: entry.caught_up
            }
          end,
          my_position: mine&.position,
          my_next_episode: mine&.position ? item.position_after(mine.position) : GroupProgress::FIRST_EPISODE,
          next_episode: progress.next_episode,
          finished: progress.finished?,
          season_lengths: item.season_lengths,
          everyone_caught_up: progress.everyone_caught_up?
        },
        group_pace: pace_props(item, progress)
      }
    end

    def pace_props(item, progress)
      return { available: false } unless item.pace_available?

      pace = item.group_pace(progress: progress)
      return { available: true, active: false } unless pace

      {
        available: true,
        active: true,
        episodes_per_week: pace.episodes_per_week,
        week: pace.week,
        goal: pace.goal,
        members: pace.entries.map { |entry| { id: entry.user.id, status: entry.status, difference: entry.difference } }
      }
    end
  end
end
