require "rails_helper"

RSpec.describe "Streaming filter navigation", type: :request do
  let(:user) { create_user }
  let(:group) { Group.create_with_owner!(owner: user, name: "Movie night") }
  let(:client) { instance_double(TmdbClient) }

  before do
    user.replace_streaming_services!([ 8 ])
    allow(TmdbClient).to receive(:new).and_return(client)
    allow(client).to receive(:watch_providers).and_return(
      region: "US", streaming: [ "Netflix" ], streaming_ids: [ 8 ], rent: [], buy: [], free: [], ads: []
    )
    sign_in(user)
  end

  it "reports total and matching counts before filtering either list" do
    group.watchlist_items.create!(title: "Arrival", tmdb_id: 11, media_type: "movie")
    group.watchlist_items.create!(title: "Home movie", manual_media_type: "movie")
    Suggestion.create!(group: group, suggested_by: user, title: "Arrival", tmdb_id: 11, media_type: "movie")
    Suggestion.create!(group: group, suggested_by: user, title: "Home movie", manual_media_type: "movie")

    [ [ group_watchlist_items_path(group), "watchlist_items" ], [ group_suggestions_path(group), "suggestions" ] ].each do |path, key|
      get path, params: { where: "everyone" }

      expect(page_props["availability_summary"]).to eq(
        "total_count" => 2, "included_count" => 1, "services_selected" => true
      )
      expect(page_props[key].map { |item| item["title"] }).to eq([ "Arrival" ])
      expect(page_props["filtering"]).to be(true)
    end
  end

  it "reports when services have not been selected, including on empty lists" do
    user.replace_streaming_services!([])

    [ group_watchlist_items_path(group), group_suggestions_path(group) ].each do |path|
      get path

      expect(page_props["availability_summary"]).to eq(
        "total_count" => 0, "included_count" => 0, "services_selected" => false
      )
    end
  end

  it "keeps excluded picks hidden after rating, unrating, and rating errors" do
    suggestion = Suggestion.create!(group: group, suggested_by: user, title: "Arrival", tmdb_id: 11, media_type: "movie")
    Suggestion.create!(group: group, suggested_by: user, title: "Home movie", manual_media_type: "movie")
    vote_path = group_suggestion_vote_path(group, suggestion, where: "everyone")

    put vote_path, params: { rating: "love" }
    expect(response).to redirect_to(group_suggestions_path(group, where: "everyone"))
    follow_redirect!
    expect(page_props["filtering"]).to be(true)
    expect(page_props["suggestions"].map { |item| item["title"] }).to eq([ "Arrival" ])
    expect(page_props["suggestions"].sole["my_rating"]).to eq("love")

    delete vote_path
    expect(response).to redirect_to(group_suggestions_path(group, where: "everyone"))
    follow_redirect!
    expect(page_props["suggestions"].sole["my_rating"]).to be_nil

    put vote_path, params: { rating: "invalid" }
    expect(response).to redirect_to(group_suggestions_path(group, where: "everyone"))
    follow_redirect!
    expect(page_props.dig("errors", "rating")).to be_present
    expect(page_props["filtering"]).to be(true)
  end

  it "preserves the filter when adding, copying, or removing picks" do
    filtered_path = group_suggestions_path(group, where: "everyone")
    post filtered_path, params: { title: "Home movie", manual_media_type: "movie" }
    expect(response).to redirect_to(filtered_path)
    suggestion = Suggestion.find_by!(group: group, title: "Home movie")

    post watchlist_group_suggestion_path(group, suggestion, where: "everyone")
    expect(response).to redirect_to(filtered_path)
    expect(group.watchlist_items.find_by!(source_suggestion: suggestion).title).to eq("Home movie")

    delete group_suggestion_path(group, suggestion, where: "everyone")
    expect(response).to redirect_to(filtered_path)

    post filtered_path, params: { title: "" }
    expect(response).to redirect_to(filtered_path)
    follow_redirect!
    expect(page_props.dig("errors", "title")).to be_present
  end

  it "keeps the filter while viewing, updating, and removing a watchlist title" do
    filtered_path = group_watchlist_items_path(group, where: "everyone")
    post filtered_path, params: { title: "Home movie", manual_media_type: "movie" }
    expect(response).to redirect_to(filtered_path)
    item = group.watchlist_items.find_by!(title: "Home movie")
    item_path = group_watchlist_item_path(group, item, where: "everyone")

    get item_path
    expect(page_props["filtering"]).to be(true)

    patch item_path, params: { watched: true }
    expect(response).to redirect_to(filtered_path)
    expect(item.reload).to be_watched

    delete item_path
    expect(response).to redirect_to(filtered_path)

    post filtered_path, params: { title: "" }
    expect(response).to redirect_to(filtered_path)
    follow_redirect!
    expect(page_props.dig("errors", "title")).to be_present
  end

  it "drops unsupported filter values from redirects" do
    post group_watchlist_items_path(group, where: "invalid"), params: { title: "Home movie", manual_media_type: "movie" }
    expect(response).to redirect_to(group_watchlist_items_path(group))

    post group_suggestions_path(group, where: "invalid"), params: { title: "Home movie", manual_media_type: "movie" }
    expect(response).to redirect_to(group_suggestions_path(group))
  end

  it "retains the filter while updating progress and posting episode comments" do
    item = group.watchlist_items.create!(title: "Home show", manual_media_type: "tv")
    item_path = group_watchlist_item_path(group, item, where: "everyone")
    progress_path = group_watchlist_item_progress_path(group, item, where: "everyone")
    comments_path = group_watchlist_item_comments_path(group, item, where: "everyone")

    put progress_path, params: { season: 1, episode: 2 }
    expect(response).to redirect_to(item_path)

    post comments_path, params: { season: 1, episode: 1, body: "A promising start." }
    expect(response).to redirect_to(item_path)
    comment = item.episode_comments.sole

    delete group_watchlist_item_comment_path(group, item, comment, where: "everyone")
    expect(response).to redirect_to(item_path)

    post comments_path, params: { season: 1, episode: 1, body: "" }
    expect(response).to redirect_to(item_path)
    follow_redirect!
    expect(page_props.dig("errors", "body")).to be_present

    delete progress_path
    expect(response).to redirect_to(item_path)
    follow_redirect!
    expect(page_props["filtering"]).to be(true)
  end

  it "retains the filter while reviewing and managing group members" do
    friend = create_user(display_name: "Sam")
    group.memberships.create!(user: friend)
    members_path = group_members_path(group, where: "everyone")
    get members_path
    expect(page_props["filtering"]).to be(true)

    post group_reset_invitation_path(group, where: "everyone")
    expect(response).to redirect_to(members_path)

    post group_member_promote_path(group, friend, where: "everyone")
    expect(response).to redirect_to(members_path)

    delete group_member_path(group, friend, where: "everyone")
    expect(response).to redirect_to(members_path)

    delete group_leave_path(group, where: "everyone")
    expect(response).to redirect_to(members_path)
  end
end
