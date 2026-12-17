require "rails_helper"

RSpec.describe GroupPace do
  let(:alice) { create_user(display_name: "Alice") }
  let(:bob) { create_user(display_name: "Bob") }
  let(:group) { Group.create_with_owner!(owner: alice, name: "Roommates") }
  let(:start) { Date.new(2026, 12, 1) }
  let(:show) do
    group.watchlist_items.create!(
      title: "The Expanse", tmdb_id: 63639, media_type: "tv",
      season_lengths: [ 3, 4 ], season_lengths_checked_at: Time.current,
      pace_episodes_per_week: 2, pace_started_on: start
    )
  end

  before { group.memberships.create!(user: bob) }

  def pace_on(date)
    show.reload.group_pace(today: date)
  end

  def statuses(pace)
    pace.entries.map { |entry| [ entry.user.display_name, entry.status, entry.difference ] }
  end

  it "sets the first week's goal and puts members who have not started behind" do
    pace = pace_on(start)

    expect(pace.week).to eq(1)
    expect(pace.goal).to eq(season: 1, episode: 2)
    expect(statuses(pace)).to eq([ [ "Alice", "behind", -2 ], [ "Bob", "behind", -2 ] ])
  end

  it "counts episodes across seasons when comparing members with the goal" do
    show.episode_progresses.create!(user: alice, season: 2, episode: 2)
    show.episode_progresses.create!(user: bob, season: 1, episode: 3)

    pace = pace_on(start + 13)

    expect(pace.week).to eq(2)
    expect(pace.goal).to eq(season: 2, episode: 1)
    expect(statuses(pace)).to eq([ [ "Alice", "ahead", 1 ], [ "Bob", "behind", -1 ] ])
  end

  it "marks members exactly at the goal as on pace" do
    show.episode_progresses.create!(user: alice, season: 1, episode: 2)

    expect(statuses(pace_on(start + 6)).first).to eq([ "Alice", "on_pace", 0 ])
  end

  it "stops the goal at the final episode" do
    pace = pace_on(start + 70)

    expect(pace.goal).to eq(season: 2, episode: 4)
    expect(pace.goal_number).to eq(7)
  end
end
