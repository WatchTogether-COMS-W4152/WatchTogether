require "rails_helper"

RSpec.describe "HTTP isolation" do
  it "blocks class and instance HTTP connections before any request is sent" do
    expect { Net::HTTP.start("example.com", 443, use_ssl: true) }
      .to raise_error(SpecNetworkGuard::UnexpectedRequest, /Stub the external response/)
    expect { Net::HTTP.new("example.com", 443).get("/") }
      .to raise_error(SpecNetworkGuard::UnexpectedRequest)
  end

  it "uses a fake default credential and fails an unstubbed provider lookup instead of hiding it as an outage" do
    expect(ENV["TMDB_API_KEY"]).to eq("rspec-tmdb-key")
    expect { TmdbClient.new.watch_providers("movie", 11) }
      .to raise_error(SpecNetworkGuard::UnexpectedRequest)
  end
end
