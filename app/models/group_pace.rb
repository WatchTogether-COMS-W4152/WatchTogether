class GroupPace
  Entry = Data.define(:user, :difference) do
    def status
      if difference.positive? then "ahead"
      elsif difference.zero? then "on_pace"
      else "behind"
      end
    end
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
    ((@today - @item.pace_started_on).to_i / 7) + 1
  end

  def goal_number
    [ episodes_per_week * week, @item.episode_count ].min
  end

  def goal
    @item.position_at(goal_number)
  end

  def entries
    @progress.entries.map do |entry|
      watched = entry.position ? @item.episode_number(entry.position) : 0
      Entry.new(user: entry.user, difference: watched - goal_number)
    end
  end
end
