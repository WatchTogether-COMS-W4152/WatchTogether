require "net/http"

# Block the connection itself so both Net::HTTP.start and instance requests are
# covered. HTTP response doubles never open a connection and still work normally.
module SpecNetworkGuard
  class UnexpectedRequest < StandardError; end

  private

  def connect
    raise UnexpectedRequest, "HTTP connections are disabled in RSpec. Stub the external response explicitly."
  end
end

Net::HTTP.prepend(SpecNetworkGuard)

RSpec.configure do |config|
  config.before do
    allow(ENV).to receive(:[]).and_call_original
    allow(ENV).to receive(:[]).with("TMDB_API_KEY").and_return("rspec-tmdb-key")
  end
end
