# Acceptance scenarios use real Rails requests and independent browser cookies.
ENV["RAILS_ENV"] = "test"

require "simplecov"
SimpleCov.start "rails" do
  command_name "Cucumber"
  coverage_dir "coverage/cucumber"
  minimum_coverage line: 90
end

require_relative "../../config/environment"
require "rack/test"
require "rspec/expectations"
require "json"
require "uri"
require "active_support/testing/time_helpers"

World(RSpec::Matchers)
World(ActiveSupport::Testing::TimeHelpers)

Before do
  Rails.cache.clear
  ApplicationController::RATE_LIMIT_STORE.clear
  @browsers = {}
  @accounts = {}
  @groups = {}
  @invitation_codes = {}
  @previous_invitation_codes = {}
  ActiveRecord::Base.connection.begin_transaction(joinable: false)
end

After do
  travel_back
  ActiveRecord::Base.connection.rollback_transaction
end
