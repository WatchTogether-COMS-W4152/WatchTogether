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
      pace_episodes_per_week: 2, pace_started_on: start, pace_from_episode: 0
    )
  end

  before { group.memberships.create!(user: bob) }

  def pace_on(date)
    show.reload.group_pace(today: date)
  end

  def statuses(pace)
    pace.entries.map { |entry| [ entry.user.display_name, entry.status, entry.difference ] }
  end

  def watched(user, season, episode)
    show.episode_progresses.create!(user: user, season: season, episode: episode)
  end

  it "sets the first week's goal without counting anyone behind before it is due" do
    pace = pace_on(start)

    expect(pace.week).to eq(1)
    expect(pace.goal).to eq(season: 1, episode: 2)
    expect(statuses(pace)).to eq([ [ "Alice", "on_pace", 0 ], [ "Bob", "on_pace", 0 ] ])
  end

  it "counts episodes across seasons and marks members ahead of this week's goal" do
    watched(alice, 2, 2)
    watched(bob, 1, 3)

    pace = pace_on(start + 13)

    expect(pace.week).to eq(2)
    expect(pace.goal).to eq(season: 2, episode: 1)
    expect(statuses(pace)).to eq([ [ "Alice", "ahead", 1 ], [ "Bob", "on_pace", 0 ] ])
  end

  it "marks members behind once they miss an earlier week's goal" do
    watched(bob, 1, 3)

    pace = pace_on(start + 14)

    expect(pace.week).to eq(3)
    expect(pace.goal).to eq(season: 2, episode: 3)
    expect(statuses(pace)).to eq([ [ "Bob", "behind", -1 ], [ "Alice", "behind", -4 ] ])
  end

  it "counts the goal from where the group was when the pace was set" do
    show.update!(pace_from_episode: 3)

    expect(pace_on(start).goal).to eq(season: 2, episode: 2)
  end

  it "stops the goal at the final episode" do
    pace = pace_on(start + 70)

    expect(pace.goal).to eq(season: 2, episode: 4)
    expect(pace.goal_number).to eq(7)
  end

  it "never counts a member past the final episode" do
    watched(alice, 1, 1).update_columns(season: 3, episode: 5)

    expect(statuses(pace_on(start + 70)).first).to eq([ "Alice", "on_pace", 0 ])
  end

  it "treats a start date in the future as week 1" do
    expect(pace_on(start - 3).week).to eq(1)
  end

  it "starts from the member furthest behind, counting members who have not started as 0" do
    watched(alice, 2, 1)

    expect(described_class.starting_episode(show)).to eq(0)

    watched(bob, 1, 3)

    expect(described_class.starting_episode(show.reload)).to eq(3)
  end
end
