class GroupPace
  Entry = Data.define(:user, :difference) do
    def status
      if difference.positive? then "ahead"
      elsif difference.zero? then "on_pace"
      else "behind"
      end
    end
  end

  def self.starting_episode(watchlist_item, progress: watchlist_item.group_progress)
    progress.entries.map { |entry| watched_number(watchlist_item, entry.position) }.min || 0
  end

  def self.watched_number(watchlist_item, position)
    return 0 unless position

    [ watchlist_item.episode_number(position), watchlist_item.episode_count ].min
  end

  def initialize(watchlist_item, progress: watchlist_item.group_progress, today: Date.current)
    @item = watchlist_item
    @progress = progress
    @today = today
  end

  def episodes_per_week
    @item.pace_episodes_per_week
  end

  def week
    [ ((@today - @item.pace_started_on).to_i / 7) + 1, 1 ].max
  end

  def goal_number
    target_after(week)
  end

  def due_number
    target_after(week - 1)
  end

  def goal
    @item.position_at(goal_number)
  end

  def entries
    @progress.entries.map do |entry|
      watched = self.class.watched_number(@item, entry.position)
      Entry.new(user: entry.user, difference: difference(watched))
    end
  end

  private

  def target_after(weeks)
    [ @item.pace_from_episode + (episodes_per_week * weeks), @item.episode_count ].min
  end

  def difference(watched)
    if watched > goal_number then watched - goal_number
    elsif watched < due_number then watched - due_number
    else 0
    end
  end
end
