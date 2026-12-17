Feature: Keeping a group on pace with a show
  As a member of a group watching a show together, I want us to agree on how
  many episodes to watch each week and see who is ahead or behind, so that
  nobody falls so far behind that the group can't keep watching together.

  Background:
    Given "Alice" has an account
    And "Bob" has an account
    And "Alice" owns a group named "Friday Night"
    And "Bob" joined "Friday Night" using an invitation
    And the TMDB catalogue is available
    And today is "2026-12-01"
    And I am signed in as "Alice"
    And I add catalogue TV show 63639 to the watchlist for "Friday Night"

  @US38 @tmdb
  Scenario: A member sets a weekly pace and everyone sees who is ahead and behind
    When I view "The Expanse" in "Friday Night"
    Then the group can set a pace for "The Expanse" in "Friday Night"
    When I set a pace of "2" episodes a week for "The Expanse" in "Friday Night"
    Then I am told "Pace set to 2 episodes a week."
    And the week 1 pace goal for "The Expanse" in "Friday Night" is "S1 E2"
    And the pace for "The Expanse" in "Friday Night" shows:
      | Alice | On pace |
      | Bob   | On pace |
    Given "Alice" has watched "The Expanse" up to season 1 episode 5 in "Friday Night"
    And "Bob" has watched "The Expanse" up to season 1 episode 4 in "Friday Night"
    And today is "2026-12-09"
    When I am signed in as "Bob"
    And I view "The Expanse" in "Friday Night"
    Then the week 2 pace goal for "The Expanse" in "Friday Night" is "S1 E4"
    And the pace for "The Expanse" in "Friday Night" shows:
      | Alice | Ahead by 1 episode |
      | Bob   | On pace            |
    Given today is "2026-12-22"
    When I view "The Expanse" in "Friday Night"
    Then the week 4 pace goal for "The Expanse" in "Friday Night" is "S1 E8"
    And the pace for "The Expanse" in "Friday Night" shows:
      | Alice | Behind by 1 episode  |
      | Bob   | Behind by 2 episodes |

  @US38 @tmdb
  Scenario: A pace set partway through a show starts from the member furthest behind
    Given "Alice" has watched "The Expanse" up to season 2 episode 3 in "Friday Night"
    And "Bob" has watched "The Expanse" up to season 1 episode 8 in "Friday Night"
    When I set a pace of "2" episodes a week for "The Expanse" in "Friday Night"
    Then the week 1 pace goal for "The Expanse" in "Friday Night" is "S1 E10"
    And the pace for "The Expanse" in "Friday Night" shows:
      | Alice | Ahead by 3 episodes |
      | Bob   | On pace             |

  @US38 @tmdb
  Scenario: The goal carries into the next season and stops at the finale
    When I set a pace of "6" episodes a week for "The Expanse" in "Friday Night"
    And today is "2026-12-08"
    And I view "The Expanse" in "Friday Night"
    Then the week 2 pace goal for "The Expanse" in "Friday Night" is "S2 E2"
    Given today is "2026-12-22"
    When I view "The Expanse" in "Friday Night"
    Then the week 4 pace goal for "The Expanse" in "Friday Night" is "S2 E13"

  @US38 @tmdb
  Scenario: Members can change or stop the pace, and invalid paces are rejected
    When I set a pace of "0" episodes a week for "The Expanse" in "Friday Night"
    Then I see the error "Enter a whole number of episodes from 1 to 50." for "episodes_per_week"
    And the group can set a pace for "The Expanse" in "Friday Night"
    When I set a pace of "3" episodes a week for "The Expanse" in "Friday Night"
    And today is "2026-12-09"
    And I set a pace of "1" episodes a week for "The Expanse" in "Friday Night"
    Then I am told "Pace set to 1 episode a week."
    And the week 1 pace goal for "The Expanse" in "Friday Night" is "S1 E1"
    When I stop pacing "The Expanse" in "Friday Night"
    Then I am told "Pace removed."
    And the group can set a pace for "The Expanse" in "Friday Night"

  @US38
  Scenario: Typed-in shows have no episode counts, so they cannot be paced
    Given "Alice" added the TV show "Severance" to the watchlist for "Friday Night"
    When I view "Severance" in "Friday Night"
    Then pacing is not offered for "Severance" in "Friday Night"
    When I set a pace of "2" episodes a week for "Severance" in "Friday Night"
    Then I see the error "Pacing needs this show's episode counts from the catalogue." for "episodes_per_week"
