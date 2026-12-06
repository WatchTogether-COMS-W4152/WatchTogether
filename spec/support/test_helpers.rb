module TestHelpers
  def user_attributes(**overrides)
    {
      display_name: "Alex",
      email: "alex-#{SecureRandom.hex(4)}@example.com",
      password: "password123",
      password_confirmation: "password123"
    }.merge(overrides)
  end

  def create_user(**overrides)
    User.create!(user_attributes(**overrides))
  end

  def sign_in(user)
    post sign_in_path, params: { email: user.email, password: "password123" }
    expect(response).to have_http_status(:see_other)
    expect(user.sessions).to exist
  end

  def page_props
    inertia.props.deep_stringify_keys
  end

  def stub_empty_watch_providers(media_type, tmdb_id)
    client = instance_double(TmdbClient)
    allow(TmdbClient).to receive(:new).and_return(client)
    allow(client).to receive(:watch_providers).with(media_type, tmdb_id).and_return(
      region: "US", provider_logos: {},
      streaming: [], streaming_ids: [], rent: [], rent_ids: [], buy: [], buy_ids: [],
      free: [], free_ids: [], ads: [], ads_ids: []
    )
  end
end
