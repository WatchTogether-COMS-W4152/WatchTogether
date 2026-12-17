Given("today is {string}") do |date|
  travel_to Time.zone.parse("#{date} 12:00")
end

When("I set a pace of {string} episodes a week for {string} in {string}") do |count, title, group_name|
  visit_page(:put, "#{watchlist_item_path(title, group_name)}/pace", episodes_per_week: count)
end

When("I stop pacing {string} in {string}") do |title, group_name|
  visit_page(:delete, "#{watchlist_item_path(title, group_name)}/pace")
end

Then("I am told {string}") do |message|
  expect(props.dig("flash", "notice")).to eq(message)
end

Then("the group can set a pace for {string} in {string}") do |title, group_name|
  expect_watchlist_item_page(title, group_name)
  expect(props.fetch("group_pace")).to eq("available" => true, "active" => false)
end

Then("pacing is not offered for {string} in {string}") do |title, group_name|
  expect_watchlist_item_page(title, group_name)
  expect(props.fetch("group_pace")).to eq("available" => false)
end

Then("the week {int} pace goal for {string} in {string} is {string}") do |week, title, group_name, position|
  expect_watchlist_item_page(title, group_name)
  pace = props.fetch("group_pace")
  expect(pace.fetch("week")).to eq(week)
  expect(format_position(pace.fetch("goal"))).to eq(position)
end

Then("the pace for {string} in {string} shows:") do |title, group_name, table|
  expect_watchlist_item_page(title, group_name)
  names = props.fetch("episode_progress").fetch("members").to_h { |member| [ member.fetch("id"), member.fetch("display_name") ] }
  rows = props.fetch("group_pace").fetch("members").map do |member|
    count = member.fetch("difference").abs
    label = case member.fetch("status")
    when "on_pace" then "On pace"
    when "ahead" then "Ahead by #{count} #{"episode".pluralize(count)}"
    else "Behind by #{count} #{"episode".pluralize(count)}"
    end
    [ names.fetch(member.fetch("id")), label ]
  end
  expect(rows).to eq(table.raw)
end
