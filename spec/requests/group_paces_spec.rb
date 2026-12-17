require "rails_helper"

RSpec.describe "Group pacing", type: :request do
  let(:owner) { create_user(display_name: "Alice") }
  let(:member) { create_user(display_name: "Bob") }
  let(:outsider) { create_user(display_name: "Carol") }
  let(:group) { Group.create_with_owner!(owner: owner, name: "Roommates") }
  let(:show) do
    group.watchlist_items.create!(
      title: "The Expanse", tmdb_id: 63639, media_type: "tv",
      season_lengths: [ 10, 13 ], season_lengths_checked_at: Time.current
    )
  end
  let(:path) { group_watchlist_item_pace_path(group, show) }

  before do
    group.memberships.create!(user: member)
    client = instance_double(TmdbClient)
    allow(TmdbClient).to receive(:new).and_return(client)
    allow(client).to receive(:watch_providers).and_raise(TmdbClient::Unavailable)
  end

  it "lets any member set a weekly pace that starts today" do
    travel_to Date.new(2026, 12, 9) do
      sign_in(member)

      put path, params: { episodes_per_week: "3" }

      expect(response).to redirect_to(group_watchlist_item_path(group, show))
      expect(flash[:notice]).to eq("Pace set to 3 episodes a week.")
      expect(show.reload).to have_attributes(pace_episodes_per_week: 3, pace_started_on: Date.new(2026, 12, 9), pace_from_episode: 0)
    end
  end

  it "starts the goal from the member furthest behind" do
    show.episode_progresses.create!(user: owner, season: 2, episode: 3)
    show.episode_progresses.create!(user: member, season: 1, episode: 8)
    sign_in(member)

    put path, params: { episodes_per_week: "2" }
    follow_redirect!

    expect(show.reload.pace_from_episode).to eq(8)
    expect(page_props["group_pace"]).to include("week" => 1, "goal" => { "season" => 1, "episode" => 10 })
  end

  it "shows the goal and where each member stands on the title page" do
    show.update!(pace_episodes_per_week: 2, pace_started_on: Date.new(2026, 12, 1), pace_from_episode: 0)
    show.episode_progresses.create!(user: owner, season: 1, episode: 5)
    sign_in(member)

    travel_to Date.new(2026, 12, 9) do
      get group_watchlist_item_path(group, show)
    end

    expect(page_props["group_pace"]).to eq(
      "available" => true,
      "active" => true,
      "episodes_per_week" => 2,
      "week" => 2,
      "goal" => { "season" => 1, "episode" => 4 },
      "members" => [
        { "id" => owner.id, "status" => "ahead", "difference" => 1 },
        { "id" => member.id, "status" => "behind", "difference" => -2 }
      ]
    )
  end

  it "offers pacing for shows with episode counts before a pace is set" do
    sign_in(member)

    get group_watchlist_item_path(group, show)

    expect(page_props["group_pace"]).to eq("available" => true, "active" => false)
  end

  it "does not offer pacing for typed-in shows" do
    typed = group.watchlist_items.create!(title: "Severance")
    sign_in(member)

    get group_watchlist_item_path(group, typed)
    expect(page_props["group_pace"]).to eq("available" => false)

    put group_watchlist_item_pace_path(group, typed), params: { episodes_per_week: "2" }
    follow_redirect!
    expect(page_props["errors"]).to eq("episodes_per_week" => [ "Pacing needs this show's episode counts from the catalogue." ])
    expect(typed.reload.pace_episodes_per_week).to be_nil
  end

  it "rejects paces that are not whole numbers from 1 to 50" do
    sign_in(member)

    [ "", "0", "51", "2.5", "two" ].each do |value|
      put path, params: { episodes_per_week: value }
      follow_redirect!

      expect(page_props["errors"]).to eq("episodes_per_week" => [ "Enter a whole number of episodes from 1 to 50." ])
    end
    expect(show.reload.pace_episodes_per_week).to be_nil
  end

  it "keeps an existing pace when a change is invalid" do
    show.update!(pace_episodes_per_week: 2, pace_started_on: Date.new(2026, 12, 1), pace_from_episode: 0)
    sign_in(member)

    put path, params: { episodes_per_week: "0" }

    expect(show.reload).to have_attributes(pace_episodes_per_week: 2, pace_started_on: Date.new(2026, 12, 1))
  end

  it "keeps a paced show usable if its episode counts disappear" do
    show.update!(pace_episodes_per_week: 2, pace_started_on: Date.current, pace_from_episode: 0)
    show.update_columns(season_lengths: nil)
    sign_in(member)

    patch group_watchlist_item_path(group, show), params: { watched: true }

    expect(show.reload.watched).to be(true)
    get group_watchlist_item_path(group, show)
    expect(page_props["group_pace"]).to eq("available" => false)
  end

  it "lets a member stop pacing" do
    show.update!(pace_episodes_per_week: 2, pace_started_on: Date.current, pace_from_episode: 0)
    sign_in(owner)

    delete path

    expect(flash[:notice]).to eq("Pace removed.")
    expect(show.reload).to have_attributes(pace_episodes_per_week: nil, pace_started_on: nil, pace_from_episode: nil)
  end

  it "refuses movies and outsiders" do
    movie = group.watchlist_items.create!(title: "Heat", tmdb_id: 949, media_type: "movie")
    sign_in(member)
    put group_watchlist_item_pace_path(group, movie), params: { episodes_per_week: "2" }
    expect(response).to have_http_status(:not_found)

    sign_in(outsider)
    put path, params: { episodes_per_week: "2" }
    expect(response).to have_http_status(:not_found)
    expect(show.reload.pace_episodes_per_week).to be_nil
  end
end
