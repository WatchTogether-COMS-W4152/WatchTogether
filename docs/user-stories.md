# User stories

WatchTogether delivers thirty-eight web application stories: group management (US01–US11, US32), group voting (US12–US15, US33), a shared watchlist with watched/unwatched status (US16–US18), TMDB discovery, metadata, transfers, and recovery (US19–US22), episode progress tracking (US23–US26, US34), spoiler-safe episode discussion (US27–US30), streaming availability (US31), choosing titles everyone can watch without paying extra (US35–US37), and keeping a group on pace with a show (US38). Each story has a stable Cucumber tag so it can be demonstrated and tested independently.

| Story                                        | User need and acceptance criteria                                                                                                                                                                                                                                                                                                                                  | Executable coverage                                                                                                                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **US01 — Create my profile**                 | As a new viewer, I can register with my display name, email, and password so friends can recognize me. Registration signs me in. Invalid fields are explained, and differently cased versions of an existing email cannot create another account.                                                                                                                  | `@US01`, [accounts.feature](../features/accounts.feature); User and registration RSpec coverage.                                                     |
| **US02 — Sign in and out**                   | As a registered viewer, I can sign in and sign out so my account stays private. Incorrect credentials fail. Logout revokes the session on the server, and expired or missing sessions return to sign-in.                                                                                                                                                           | `@US02`, [accounts.feature](../features/accounts.feature); Session and authentication RSpec coverage.                                                |
| **US03 — Change my display name**            | As a viewer, I can update the name shown to friends. The change persists and appears in member lists. A rejected name leaves the previous name intact.                                                                                                                                                                                                             | `@US03`, [accounts.feature](../features/accounts.feature); profile request specs and frontend form tests.                                            |
| **US04 — Create a private group**            | As a viewer, I can name a group and automatically become its first owner and member. A blank group name creates neither a group nor a membership.                                                                                                                                                                                                                  | `@US04`, [groups.feature](../features/groups.feature); Group/Membership model and creation request specs.                                            |
| **US05 — View my groups and members**        | As a member, I can see the groups I belong to and their members' display names. My list excludes other groups, and knowing an unrelated group's URL grants no access.                                                                                                                                                                                              | `@US05`, [groups.feature](../features/groups.feature), [invitations.feature](../features/invitations.feature); group request specs.                  |
| **US06 — Invite friends and replace a code** | As an owner, I can share a reusable code and replace it when necessary. Multiple friends can use the same current code. Old codes stop working immediately after replacement, and existing members remain.                                                                                                                                                         | `@US06`, [invitations.feature](../features/invitations.feature); invitation request specs and owner-control frontend tests.                          |
| **US07 — Join through an invitation**        | As an invited viewer, I can paste a code to join. Whitespace and letter case are tolerated. Invalid codes grant no access. Repeated joins, including the owner's own code, do not duplicate membership. I must sign in first.                                                                                                                                      | `@US07`, [invitations.feature](../features/invitations.feature); joining request specs and frontend form tests.                                      |
| **US08 — Protect private group information** | As a member, I can trust that other members cannot read my email, and only owners can see or replace invitation codes. Outsiders cannot read group details or change invitations.                                                                                                                                                                                  | `@US08`, [groups.feature](../features/groups.feature), [invitations.feature](../features/invitations.feature); privacy and permission request specs. |
| **US09 — Delete a group I own**              | As an owner, I can delete a group I no longer need. The web interface asks for confirmation and lets me cancel. Deletion removes the group for everyone and disables its invitation, while keeping member accounts and other groups. Members and outsiders cannot delete it.                                                                                       | `@US09`, [groups.feature](../features/groups.feature); deletion request specs and frontend confirmation/cancellation tests.                          |
| **US10 — Share ownership with a member**     | As an owner, I can make an existing member another owner so we can share responsibility. Confirmation explains that all owners can invite, manage members, and delete the group. Existing owners keep their roles, repeat promotion is harmless, and ordinary members and outsiders cannot promote anyone.                                                         | `@US10`, [memberships.feature](../features/memberships.feature); membership request specs and frontend management/confirmation tests.                |
| **US11 — Remove someone from my group**      | As an owner, I can remove another member, including another owner, after a named confirmation. Their access ends and the invitation changes; accounts, other groups, and remaining memberships are kept. I cannot remove myself, so the group keeps an owner. Ordinary members and outsiders cannot remove anyone.                                                 | `@US11`, [memberships.feature](../features/memberships.feature); membership request specs and frontend removal/cancellation tests.                   |
| **US12 — Suggest a title**                   | As a member, I can suggest a title for my group to consider. Extra spaces are trimmed. A blank title is explained, and a plain-text title already suggested manually in the group (ignoring letter case and spacing) is rejected. Outsiders cannot see or add suggestions, and visitors must sign in.                                                              | `@US12`, [voting.feature](../features/voting.feature); Suggestion model and suggestion request specs, suggest-form frontend tests.                   |
| **US13 — Rate a suggestion privately**       | As a member, I can rate each title Love it, Maybe, or Not interested, and change my mind later. I have at most one rating per title, and no other option is accepted. Other members see how many people rated a title and its total, but never my individual rating. Outsiders cannot rate.                                                                        | `@US13`, [voting.feature](../features/voting.feature); Vote model and vote request specs, rating-button frontend tests.                              |
| **US14 — See the group's ranked picks**      | As a member, I can see titles ranked by what the whole group is happy with: Love it adds 2, Maybe adds 1, and Not interested subtracts 2. Ties go to more Loves, then the older suggestion. A dislike lowers a title without vetoing it. Ratings from people no longer in the group stop counting.                                                                 | `@US14`, [voting.feature](../features/voting.feature); `Suggestion.ranked_for` model specs and ranking frontend tests.                               |
| **US15 — Remove a suggestion**               | As the person who suggested a title, or as an owner, I can remove it after confirming, and its ratings go with it. Other members can remove only their own suggestions, and outsiders cannot remove any.                                                                                                                                                           | `@US15`, [voting.feature](../features/voting.feature); suggestion request specs and removal confirmation/cancellation frontend tests.                |
| **US16 — Keep a shared watchlist**           | As a group member, I can add movies and shows to a shared list so we remember what we want to watch. Plain-text titles must be nonblank and at most 120 characters; new entries start unwatched. Owners and ordinary members can add and view entries, and the list persists when either returns. Visitors must sign in, and outsiders cannot read or add entries. | `@US16`, [watchlist.feature](../features/watchlist.feature); WatchlistItem model, watchlist request specs, and watchlist frontend tests.             |
| **US17 — Track what we have watched**        | As a group member, I can mark any title watched or unwatched so everyone sees our shared progress. The status persists and appears for other members. I can reverse a change. Outsiders, removed members, and signed-out visitors cannot change it; a title cannot be changed through another group's URL.                                                         | `@US17`, [watchlist.feature](../features/watchlist.feature); watchlist request specs and status-control frontend tests.                              |
| **US18 — Remove a watchlist entry**          | As a group member, I can remove any watchlist entry so our list stays useful. The interface asks for confirmation and allows cancellation. Removal affects the whole group while retaining other entries and other groups' lists. Unauthorized viewers cannot remove entries. Deleting a group removes its watchlist too.                                          | `@US18`, [watchlist.feature](../features/watchlist.feature); watchlist request/model specs and removal confirmation/cancellation frontend tests.     |

## TMDB user stories

| Story                                               | User need                                                                                                                                                              | Executable coverage                                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **US19 — Find the right movie or TV show**          | As a group member, I can search and choose a specific movie or TV show so we discuss and save the correct title, including remakes and shows with the same name.       | `@US19`, [tmdb.feature](../features/tmdb.feature); [catalogue requests](../spec/requests/catalog_spec.rb), [creation requests](../spec/requests/catalog_integration_spec.rb), [identity constraints](../spec/models/catalog_metadata_spec.rb), [autocomplete component tests](../app/frontend/test/catalog.test.tsx).        |
| **US20 — Make informed viewing choices**            | As a member, I can see a selected title's poster, description, release year, TMDB audience score, and US age certification so I can decide whether it suits our group. | `@US20`, [tmdb.feature](../features/tmdb.feature); [TMDB service](../spec/services/tmdb_client_spec.rb), [metadata persistence](../spec/requests/catalog_integration_spec.rb), [migration preservation](../spec/migrations/add_catalog_metadata_spec.rb), [metadata component tests](../app/frontend/test/catalog.test.tsx). |
| **US21 — Keep a voted suggestion on our watchlist** | As a member, I can add a suggestion to our watchlist without losing the group's votes so we can keep track of a title we want to watch.                                | `@US21`, [tmdb.feature](../features/tmdb.feature); [transfer requests](../spec/requests/catalog_integration_spec.rb), [watchlist button tests](../app/frontend/test/catalog.test.tsx).                                                                                                                                       |
| **US22 — Keep planning when the catalogue fails**   | As a member, I can understand a search failure, keep using saved titles, and add a plain-text title so an external outage does not stop our group from planning.       | `@US22`, [tmdb.feature](../features/tmdb.feature); [service failure and cache tests](../spec/services/tmdb_client_spec.rb), [creation failures](../spec/requests/catalog_integration_spec.rb), [search feedback tests](../app/frontend/test/catalog.test.tsx).                                                               |

Acceptance criteria for **US19**:

- Both add-title forms suggest movie and TV results from the current text. The dropdown identifies the title, type, year, poster, score, and description; unrelated people and adult results are excluded.
- Keyboard users can browse with arrow keys, select with Enter, and dismiss with Escape. Typing a new query cannot let an older response replace the new results or the selected title.
- Selecting a result saves its catalogue identity and canonical details. Editing the text clears the selection. Invalid selections and attempts to forge title metadata create no partial entry.
- Different adaptations and movie/TV namesakes can coexist. The same TMDB movie or TV show cannot be added twice to the same destination in one group; other groups can make their own choices.
- Signed-out visitors must sign in. Outsiders and removed members cannot search, preview, or add titles for the group, even by reusing a saved URL.

Acceptance criteria for **US20**:

- Selecting a search result previews its details; saved voting and watchlist entries retain them across requests and for other members.
- TMDB scores and private group voting scores have distinct labels. Age certifications identify the US region; missing age information is never inferred from the audience score or another country's certification.
- Missing posters, years, descriptions, and ratings have explicit fallback text. They do not prevent adding an otherwise valid title.
- Existing plain-text records, votes, and watched states survive the metadata migration. The app does not guess a TMDB identity for old titles.

Acceptance criteria for **US21**:

- Any current member can add any suggestion, including another member's plain-text suggestion, to the same group's watchlist. New entries start unwatched.
- Copying preserves metadata and leaves the suggestion, individual votes, total score, and rating count intact. It uses saved data even when TMDB is unavailable.
- Repeated clicks and concurrent duplicate additions leave one entry. A title already on the watchlist keeps its watched state, and voting shows **On watchlist**.
- Removing the suggestion preserves the watchlist entry. Removing the watchlist entry makes the still-existing suggestion available to add again.
- A suggestion cannot be copied through another group's URL; outsiders and removed members cannot transfer it.

Acceptance criteria for **US22**:

- Short queries make no external request; unmatched searches show no matches. Loading, no matches, and failures have distinct feedback.
- Authentication, rate-limit, network, malformed-response, and deleted-title failures produce useful feedback without exposing credentials or raw upstream errors.
- An unsuccessful selected-title addition creates no incomplete record. The member can retry after recovery or enter a plain-text title in either destination.
- Saved lists, voting, and suggestion transfers remain usable during a catalogue outage. Failed lookups are not cached as successful titles.

## Episode discussion user stories

Every comment belongs to one episode of a show on the watchlist. A member sees the text of a comment only when their own episode progress has reached that episode (or when they wrote it); for later episodes they see only how many comments are waiting. This rule is enforced on the server: hidden comment text and authors are never sent to the browser.

| Story                                            | User need                                                                                                                                                                           | Executable coverage                                                                                                                                                                                                                                                                   |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **US27 — Discuss an episode with my group**      | As a member, I can post a comment on a specific episode of a show so friends who have watched it can read my reaction. Comments are grouped by episode, oldest first, with my name. | `@US27`, [episode_discussion.feature](../features/episode_discussion.feature); [EpisodeComment model](../spec/models/episode_comment_spec.rb), [discussion requests](../spec/requests/episode_comments_spec.rb), [component tests](../app/frontend/test/episode-discussion.test.tsx). |
| **US28 — Read the discussion without spoilers**  | As a member who is behind, I see only comments on episodes I have watched, plus a count for later episodes, so I can join in without spoilers. Catching up unlocks them.            | `@US28`, [episode_discussion.feature](../features/episode_discussion.feature); visibility model specs and request specs asserting hidden text is absent from the response.                                                                                                            |
| **US29 — Only comment on episodes I've watched** | As a member, I can't post about an episode beyond my own progress, so I can't spoil it for others by mistake. The form starts at my current episode and explains any rejection.     | `@US29`, [episode_discussion.feature](../features/episode_discussion.feature); validation model specs, request specs, and form error component tests.                                                                                                                                 |
| **US30 — Remove a comment**                      | As the author of a comment, or as a group owner, I can delete it after confirming. Other members cannot delete someone else's comment.                                              | `@US30`, [episode_discussion.feature](../features/episode_discussion.feature); permission request specs and confirmation component tests.                                                                                                                                             |

Acceptance criteria for **US27**:

- Any current member can comment on an episode they have reached. Season and episode are whole numbers from 1 to 9999; the comment is trimmed and must contain 1–1000 characters.
- Episodes are ordered by season, then episode (S1 E10 comes before S2 E1). Comments within an episode are oldest first and show the author's display name, avatar, and a short time.
- Outsiders, removed members, and signed-out visitors cannot read or post comments, and a show cannot be reached through another group's URL. Movies have no episode discussion.

Acceptance criteria for **US28**:

- A member with no recorded progress sees no comment text, only counts. A member exactly on an episode can read that episode's comments.
- For each later episode the page shows "N comments on S2 E5, unlocked when you get there." It contains neither the text nor the author of those comments, in the HTML or the Inertia JSON.
- Moving progress forward unlocks the comments immediately. A member always sees their own comments.

Acceptance criteria for **US29**:

- Posting on an episode beyond the member's progress is rejected with an explanation naming their current episode; nothing is saved. A member with no progress is told to mark episodes as watched first.
- Blank and overly long comments are explained and not saved. Posting is rate-limited per member.

Acceptance criteria for **US30**:

- The author and any group owner see a delete control; deletion asks for confirmation and can be cancelled. Other members receive 403 and the comment remains.
- Deleting a show deletes its comments. If an author's account is deleted, their comments remain and appear as from a former member; if a member is removed from the group, their comments remain under their name.

Run all acceptance stories with `bundle exec cucumber`, one story with `bundle exec cucumber --tags @US19`, or all catalogue stories with `bundle exec cucumber --tags @tmdb`. Cucumber sends real HTTP requests into Rails using separate cookie jars for different viewers. Scenarios are isolated with database transactions and cleared rate-limit state. TMDB scenarios substitute only the external HTTP boundary with deterministic responses and a fake credential; the actual TMDB client, application controllers, and models run normally. No live TMDB account or network is needed. These service acceptance scenarios do not execute JavaScript. React component tests and the manual browser demonstration cover the dropdown, keyboard handling, stale responses, confirmation, and cancellation separately.

RSpec also checks details that are not useful as user-facing story steps: database uniqueness, role constraints and foreign keys, rollback of failed group creation, password/session digests, cookie settings, CSRF handling, throttling, and excluded sensitive fields. The corresponding request suites are [authentication](../spec/requests/authentication_spec.rb), [profiles](../spec/requests/profiles_spec.rb), [groups and invitations](../spec/requests/groups_spec.rb), [membership management](../spec/requests/memberships_spec.rb), [suggestions](../spec/requests/suggestions_spec.rb), [ratings](../spec/requests/votes_spec.rb), and [watchlists](../spec/requests/watchlist_items_spec.rb); model constraints and the voting ranking are tested under [spec/models](../spec/models). TMDB-specific RSpec tests additionally check canonical identities, database constraints independent of validation, safe network failures, cache isolation and expiry, credential non-disclosure, and duplicate transfer races. SimpleCov includes every application controller, model, and service, including unloaded files, and enforces at least 90% line coverage independently for RSpec and Cucumber. Separate reports live in `coverage/rspec/index.html` and `coverage/cucumber/index.html`; [verification.md](verification.md) records measured runs and their scope.

## Episode progress user stories

| Story                                                  | User need                                                                                                                                                              | Executable coverage                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **US23 — Record where I am in a show**                 | As a member, I can record the last season and episode I watched of a show on our watchlist, or move on one episode with a single click, so the group knows where I am. | `@US23`, [episode_progress.feature](../features/episode_progress.feature); [progress requests](../spec/requests/episode_progresses_spec.rb), [EpisodeProgress model](../spec/models/episode_progress_spec.rb), [progress component tests](../app/frontend/test/episode-progress.test.tsx). |
| **US24 — See who is caught up**                        | As a member, I can see every member's progress, furthest ahead first, and who is caught up, so we know who needs to catch up before the next watch.                    | `@US24`, [episode_progress.feature](../features/episode_progress.feature); [GroupProgress model](../spec/models/group_progress_spec.rb), [progress requests](../spec/requests/episode_progresses_spec.rb), [progress component tests](../app/frontend/test/episode-progress.test.tsx).     |
| **US25 — Know the next episode we can watch together** | As a member, I can see the next episode the whole group can watch together, on the title page and in the watchlist, so nobody watches ahead of a friend.               | `@US25`, [episode_progress.feature](../features/episode_progress.feature); [GroupProgress model](../spec/models/group_progress_spec.rb), [watchlist hint requests](../spec/requests/episode_progresses_spec.rb).                                                                           |
| **US26 — Clear my progress**                           | As a member, I can clear my recorded progress, for example after starting a show over, without changing anyone else's.                                                 | `@US26`, [episode_progress.feature](../features/episode_progress.feature); [progress requests](../spec/requests/episode_progresses_spec.rb), [progress component tests](../app/frontend/test/episode-progress.test.tsx).                                                                   |

Acceptance criteria for **US23**:

- Season and episode must be whole numbers from 1 to 9999. Missing, zero, negative, decimal, or non-numeric values are explained next to the field and leave my previous progress unchanged.
- Saving again replaces my position, including moving backwards; each member has one position per show.
- **Watched next episode** moves me on one episode, or to S1 E1 if I had not started. US34 covers moving between seasons.
- Progress persists and is visible to other members. Movies have no episode progress.

Acceptance criteria for **US24**:

- Every current member appears once, furthest ahead first (season before episode, so S2 E1 is ahead of S1 E10). Members who have not started appear last as **Not started**. Ties are ordered by name.
- Everyone at the furthest recorded position is marked **Caught up**. Nobody is caught up before anyone has started.
- Member emails and invitation codes are never included.

Acceptance criteria for **US25**:

- The next episode is the one after the position of the member furthest behind. While any member has not started, it is S1 E1.
- When everyone is at the same episode, the page says everyone is caught up and names the following episode.
- For shows picked from TMDB the next episode can be in the following season (US34). Typed-in shows have no episode counts, so their next episode stays in the same season.
- When a member leaves or is removed, their progress no longer affects the list, caught-up status, or next episode.
- The watchlist shows **Next together** for shows someone has started.

Acceptance criteria for **US26**:

- Clearing removes only my progress for that show; other members and other shows are unchanged. Clearing when I have no progress is harmless.

For US23–US26, signed-out visitors must sign in, outsiders and removed members receive not found, and a show cannot be reached through another group's URL.

## Streaming availability user story

| Story                                  | User need                                                                                                                     | Executable coverage                                                                                                                                                                                                                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **US31 — Find where to watch a title** | As a group member, I can see where a movie or TV show is available to watch so that my group can plan our next watch session. | `@US31`, [watch_providers.feature](../features/watch_providers.feature); [TMDB service tests](../spec/services/tmdb_client_spec.rb), [watchlist detail request tests](../spec/requests/watchlist_item_show_spec.rb), [provider component tests](../app/frontend/test/watch-providers.test.tsx). |

Acceptance criteria for **US31**:

- A group member can open a catalogue-linked movie or TV show from the watchlist and see its available US watch providers.
- Providers are grouped by streaming subscription, free, free with ads, rental, and purchase. Empty categories are not displayed.
- Each provider keeps its readable name alongside its logo when available. Missing or failed logos use a placeholder without hiding the name or changing its accessible label.
- Provider information is specific to the United States and includes JustWatch attribution via TMDB.
- Titles with no listed providers display an explicit message instead of guessing availability.
- Manually added titles explain why streaming information is not available.
- During a TMDB outage, the title page remains accessible and displays a temporary availability message.
- Provider results are cached for 12 hours to reduce external requests.
- Outsiders cannot access another group's title page or trigger its provider lookup.

Run this story independently with `bundle exec cucumber --tags @US31`.

## Where can we all watch

Members record the US streaming services they pay for on their profile. Watchlist and Picks compare those services with each catalogue title's US availability. A title is included when every current member is covered by a service they listed, or by a free or free-with-ads provider. Renting or buying does not count. The same list applies in every group.

| Story                                             | User need                                                                                                                                          | Executable coverage                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **US35 — List the services I pay for**            | As a member, I can record the streaming services I pay for, change them, and clear them, so my groups know where I can watch without paying extra. | `@US35`, [watchability.feature](../features/watchability.feature); [subscription model specs](../spec/models/streaming_subscription_spec.rb), [profile request specs](../spec/requests/profiles_spec.rb), [profile form tests](../app/frontend/test/profile-services.test.tsx).                                                                   |
| **US36 — See who can watch without paying extra** | As a member, I can see whether a watchlist or ranked title is on everyone's services, or which friends would have to rent or cannot watch it.      | `@US36`, [watchability.feature](../features/watchability.feature); [group watchability specs](../spec/services/group_watchability_spec.rb), [watchlist](../spec/requests/watchlist_items_spec.rb) and [picks](../spec/requests/suggestions_spec.rb) request specs.                                                                                |
| **US37 — Filter to what we can all watch**        | As a member, I can hide watchlist titles and ranked picks that someone would have to pay extra for, then show the full lists again.                | `@US37`, [watchability.feature](../features/watchability.feature); [filter navigation request specs](../spec/requests/availability_filtering_spec.rb), [watchlist](../spec/requests/watchlist_items_spec.rb) and [picks](../spec/requests/suggestions_spec.rb) request specs, [filter control tests](../app/frontend/test/watchability.test.tsx). |

Acceptance criteria for **US35**:

- The profile lists a fixed set of US subscription services. Checking services and saving persists them, and saving again replaces the previous set.
- Profile choices and member service badges pair each service name with its corresponding logo. Names and checkbox labels remain usable if an image cannot load.
- Saving with nothing checked clears the list. An id outside the catalogue is ignored and is not stored.
- The list belongs to the member, so it is the same in every group. Another member cannot change it, and saving services does not change the display name, email, or password.
- On the members page, each member's saved services appear by name in catalogue order. A member with none saved is shown as having no services. The page does not include provider ids.

Acceptance criteria for **US36**:

- On the watchlist and on ranked picks, a catalogue title says **On everyone's services** when every current member is covered.
- A member is covered by a service they saved when that service streams the title, or when the title is free or free with ads. Rent and buy never cover a member.
- Members may use different services to watch the same title. Changing a member's services updates coverage on the next list visit and names that member if they are no longer covered.
- Otherwise the title names the uncovered members in display-name order: **Sam needs a rental** when it can be rented or bought, and **Not available for Sam** when it cannot.
- A manually added title, a title with no US providers, and a title whose availability cannot be loaded each explain that, and are not described as on everyone's services.
- Someone outside the group cannot see the labels. Group pages do not include other members' service ids.

Acceptance criteria for **US37**:

- **Everyone can watch** on the watchlist and ranked picks shows only included titles; **All titles** restores the full list. Both choices show counts, and changing the filter announces loading and the resulting count.
- Rent-only titles, titles missing from someone's services, manual titles, and titles whose availability cannot be loaded are hidden.
- Turning the filter off shows the full list again. Remaining picks keep their score order and display consecutive ranks while the filter is on.
- The filter stays active when rating, adding or removing titles, moving between group tabs, and opening a title to update progress or discussion.
- An empty filtered list offers **Show all titles** and a link to service settings without opening the add-title form. Service settings show selected and unsaved choices, and **Save and return** goes back to the same list and filter.
- A signed-out visitor is sent to sign in, and an outsider receives not found.

Run these stories with `bundle exec cucumber --tags @US35`, `@US36`, or `@US37`.

React regression coverage additionally checks [service logos and bundled assets](../app/frontend/test/streaming-service-logo.test.tsx), [provider logos](../app/frontend/test/watch-providers.test.tsx), [watchlist mutations](../app/frontend/test/watchlist.test.tsx), [episode progress](../app/frontend/test/episode-progress.test.tsx), [discussion](../app/frontend/test/episode-discussion.test.tsx), [member actions](../app/frontend/test/pages.test.tsx), and [filtered rank numbers](../app/frontend/test/suggestions.test.tsx). Mutation tests exercise the actual form handlers with filtering both enabled and disabled, asserting the outgoing request URLs.

## Iteration 2 additions

| Story                                   | User need                                                                                                                                                           | Executable coverage                                                                                                                                                                                                                                              |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **US32 — Leave a group**                | As a member, I can leave a group I no longer want to be part of, so it stops appearing for me and my ratings and progress stop affecting the group.                 | `@US32`, [memberships.feature](../features/memberships.feature); [membership requests](../spec/requests/memberships_spec.rb), [group page component tests](../app/frontend/test/pages.test.tsx).                                                                 |
| **US33 — Take back my rating**          | As a member, I can clear my rating for a title, so a title I no longer have an opinion on is scored as if I had not rated it.                                       | `@US33`, [voting.feature](../features/voting.feature); [rating requests](../spec/requests/votes_spec.rb), [rating-button tests](../app/frontend/test/suggestions.test.tsx).                                                                                      |
| **US34 — Follow a show across seasons** | As a member watching a show picked from TMDB, I can move from a season's finale to the next season in one click and see when the whole group has finished the show. | `@US34`, [episode_progress.feature](../features/episode_progress.feature); [WatchlistItem model](../spec/models/watchlist_item_spec.rb), [TMDB service](../spec/services/tmdb_client_spec.rb), [progress requests](../spec/requests/episode_progresses_spec.rb). |

Acceptance criteria for **US32**:

- Any member can leave from the group's **Members** tab after confirming. They are returned to their group list, and the group's page is no longer available to them.
- Their ratings and episode progress in that group are removed, so rankings, caught-up status, and the next episode reflect only current members. Their discussion comments remain under their name.
- The last owner is told to make someone else an owner before leaving. The only member of a group is told to delete the group instead. A group therefore always keeps an owner.
- Owners cannot use member removal on themselves; they are pointed to **Leave group**. Visitors must sign in.

Acceptance criteria for **US33**:

- Choosing my highlighted rating again clears it. The title's score and rating count drop accordingly, and my rating shows as unrated.
- Clearing a rating I don't have is harmless. Other members' ratings are unchanged.
- Outsiders cannot clear ratings in a group they don't belong to.

Acceptance criteria for **US34**:

- For a TV show picked from TMDB, the app stores the episode count of each regular season (specials are ignored) and refreshes it at most daily.
- **Watched next episode** on a season's last episode moves to episode 1 of the next season. On the show's last episode it reports that every episode has been watched and keeps the position.
- A season beyond the show's last season, or an episode beyond its season's length, is rejected with a message giving the real count, and previous progress is kept.
- When every current member has watched the final episode, the page says the group has finished the show.
- Typed-in shows and shows whose counts are unavailable keep the earlier behaviour: the next episode stays in the same season.

## Final launch additions

| Story                             | User need                                                                                                                                                                                  | Executable coverage                                                                                                                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **US38 — Keep the group on pace** | As a member watching a show with my group, I can set how many episodes we aim to watch each week and see who is ahead or behind, so nobody falls too far behind to keep watching together. | `@US38`, [group_pacing.feature](../features/group_pacing.feature); [GroupPace model](../spec/models/group_pace_spec.rb), [pacing requests](../spec/requests/group_paces_spec.rb), [pace panel tests](../app/frontend/test/group-pace.test.tsx). |

Acceptance criteria for **US38**:

- On a TV show picked from TMDB, any member can set a pace of 1 to 50 episodes a week. Blank, zero, decimal, and out-of-range values are rejected with a message and leave the pace unchanged.
- The pace starts from the episode reached by the member furthest behind (members who have not started count as 0) and runs in seven-day weeks from the day it is set. In week _n_ the goal is that starting episode plus _n_ × the pace, counted across seasons, capped at the show's final episode, and shown as a season and episode.
- Every current member is shown as **Ahead by** the episodes they are past this week's goal, **On pace** while they have reached last week's goal, or **Behind by** the episodes they are short of it. Members who have not started count as having watched nothing, and progress past the final episode counts as the final episode.
- Any member can change the pace, which starts it again from where the group is now, or stop pacing after confirming. An invalid change keeps the existing pace.
- Typed-in shows have no episode counts, so pacing is not offered and attempts to set a pace are rejected. Movies and outsiders receive not found.

## Two-user demonstration

To demonstrate US35–US37, set up the two accounts and shared group below, then use catalogue titles whose current US providers are shown on their detail pages:

1. **Alice and Bob:** Open **Profile**, choose the services each person pays for, and save. Confirm selected counts, unsaved/saved feedback, readable service names, and corresponding logos. On the group's **Members** tab, confirm both service lists appear.
2. Add two catalogue titles everyone can watch, one that a member would need to pay extra for, and a manual title to the watchlist and picks. Rate the picks differently. Check the named coverage labels, then choose **Everyone can watch**. Confirm the count matches the remaining titles, the manual title is hidden, and the remaining picks retain score order with consecutive ranks.
3. While filtered, rate a pick, move between group tabs, and open a watchlist title. Return to the list and confirm the filter is still selected. **All titles** should restore the complete list.
4. From a filtered list, open service settings, change a service, and choose **Save and return**. Confirm the same group list and filter return with updated counts and coverage. Check the empty-state recovery controls if no titles match, including that the add-title form remains closed until requested.

Live provider availability can change. The tagged scenarios use fixed responses to verify members using different services, a member losing coverage, rental-only exclusions, and the order of multiple surviving ranked picks.

To demonstrate US19–US22, follow the account/group setup below and complete these checks before deleting the temporary group:

1. With TMDB configured locally, type **Interstellar** in voting. Observe search feedback and the poster, year, score, and movie/TV labels. Use the arrow keys and Enter to select the 2014 movie, then check the selected details and US certification before adding it.
2. Rate that suggestion **Love it** and choose **Add to watchlist**. Confirm it remains ranked with the same score and rating count, and its button now reads **On watchlist**. The other member should see the same watchlist metadata without seeing who voted which way.
3. In the watchlist, search **Severance** and distinguish the TV show from the same-named movie. Select the TV show, add it, and confirm both the series and movie are present after refreshing. Mark one watched and check the other member sees the new state.
4. Remove the copied Interstellar suggestion and confirm its watchlist entry and watched state remain. On a second suggestion, remove only its watchlist entry and confirm the voting page offers **Add to watchlist** again.
5. Edit an input quickly, including trailing spaces, and confirm its dropdown follows the latest text. Check Escape dismissal, missing-poster fallbacks when present, and narrow-screen usability. No-match and outage recovery are deterministic in the tagged acceptance and component tests; the live catalogue's current results and ratings may vary.

To demonstrate US23–US26, type **Severance** in Friday Night's watchlist, mark it as a **TV show**, add it, and open its title:

1. **Bob:** Enter season 1, episode 3 and save. Choose **Watched next episode** and confirm Bob is at S1 E4. Try season 0 and confirm the error leaves S1 E4 in place.
2. **Alice:** Refresh the title. Bob is listed first as **Caught up** and Alice as **Not started**; the next episode for everyone is S1 E1. Record S1 E2 and confirm the next episode becomes S1 E3 and the watchlist shows **Next together: S1 E3**.
3. **Bob:** Choose **Clear my progress**. **Alice:** Refresh and confirm Bob is **Not started** and Alice is now caught up.

To demonstrate US32–US34 on Friday Night:

1. **Bob:** On **Picks**, rate a title **Love it**, then choose **Love it** again and confirm the rating clears and the score drops.
2. **Alice:** In the watchlist, search **Severance**, pick the TV series, and open it. Record the last episode of season 1, choose **Watched next episode**, and confirm progress moves to S2 E1. Enter a season past the end and read the error.
3. **Bob:** At the bottom of Friday Night, choose **Leave group** and confirm. Friday Night disappears from **My groups**. **Alice:** Refresh and confirm Bob's ratings and progress no longer count. As the last owner, try **Leave group** and read the message asking you to make someone else an owner first.

Use the running app in two separate browser profiles or one regular and one private window. Use temporary demo accounts with different email addresses. Do not use a production database for destructive testing.

1. **Alice:** Open the app and choose **Create account**. Register with a display name, email, and password. Confirm the groups page opens automatically and displays its empty state.
2. **Alice:** Open **Create group**, submit a blank name to see validation, then create **Friday Night**. Confirm Alice is the owner and appears once in the member list.
3. **Alice:** On the **Members** tab, note the invitation code and choose **Copy invite link**. Keep this original code for step 8.
4. **Bob:** In the second browser session, open Alice's invite link and register another account. Confirm the join form opens with the code filled in. Clear it, try an invalid code, then paste Alice's code. Confirm Friday Night opens on its **Watchlist** tab and its **Members** tab lists both names.
5. **Bob:** Return to **My groups** and reopen Friday Night. On **Members**, confirm Bob sees the member list but no invitation code or reset control. Join with the same code again and confirm Bob still appears once.
6. **Bob:** Open **Profile**, change the display name, refresh, and confirm the new name remains. Refresh Alice's **Members** tab and confirm the member list uses Bob's updated name.
7. **Bob:** Sign out. Confirm visiting `/groups` or `/profile` returns to sign-in. Sign in again and confirm the group membership remains.
8. **Alice:** Replace the invitation code. Confirm it changes and Bob remains a member. **Bob:** Try joining with the saved original code and confirm it is rejected; joining with the new code succeeds without a duplicate membership.
9. **Bob:** Create a separate group. Copy its URL. **Alice:** Open that URL while signed in and confirm a not-found page protects Bob's private group.
10. Refresh both sessions and inspect browser/server logs for unexpected errors. Confirm the layout remains usable at a narrow browser width.
11. **Alice:** Open **Manage** on Bob's row and choose **Make owner**. Read the permissions explanation and cancel; Bob should remain an ordinary member. Repeat and confirm. Both names should now have an **Owner** badge. **Bob:** Refresh Friday Night and confirm invitation and management controls appear. **Alice:** Confirm you remain an owner too.
12. **Alice:** Open **Manage** on Bob's row and choose **Remove from group**. Confirm the warning names Bob, identifies his owner role, and explains that the invitation will change. Cancel and verify both members remain. Save the current code, repeat, and confirm removal. Bob should disappear from Friday Night, and the code should change. There should be no **Manage** control on Alice's own row.
13. **Bob:** Refresh Friday Night and confirm access is denied. Confirm Friday Night is absent from **My groups**, Bob's separate group remains, and the saved code is rejected by **Join group**. **Alice:** Share the new code. **Bob:** Join again and confirm you return as an ordinary member without invitation or management controls.
14. **Alice:** Open the **Picks** tab on Friday Night. Submit a blank title to see validation, then suggest **Paddington** and **Cats**. Try suggesting **paddington** again and confirm it is rejected. Rate Paddington **Love it** and Cats **Maybe**. **Bob:** Open the same page, rate Paddington **Maybe** and Cats **Not interested**, then change Cats to **Maybe**. Confirm Paddington ranks first with +3 and Cats shows +2, each "2 of 2 rated", and that Bob's page highlights only Bob's own ratings. **Bob:** Confirm there is no **Remove** control on Alice's titles. **Alice:** Remove Cats, cancel once, then confirm, and check it disappears for both viewers.
15. **Bob:** Open Friday Night, which starts on its **Watchlist** tab. Submit a blank title and check the field error, then add **Paddington** and **Cats**. Confirm both start **Not watched**. Return to the group and reopen the watchlist; the entries should persist. **Alice:** Open the same watchlist and confirm both titles appear. **Bob:** Add a title to his separate group's watchlist. **Alice:** Try that watchlist URL and confirm access is denied.
16. **Bob:** Mark Paddington **Watched**. **Alice:** Refresh and confirm the shared status, then mark it **Unwatched**. **Bob:** Refresh and confirm it is back to **Not watched**. Both owners and ordinary members can update any watchlist entry.
17. **Bob:** Choose **Remove** for Cats and cancel; Cats should remain. Repeat and confirm. **Alice:** Refresh and confirm Cats is gone and Paddington remains. Watchlist removal is available to every member, including entries another member added.
18. **Alice:** On the temporary Friday Night group, choose **Delete group**, then cancel and confirm the group remains. Open the confirmation again and confirm deletion. Both viewers' group lists should lose Friday Night; its previous URL, watchlist URL, and invitation should no longer work. Both accounts and Bob's separate group and watchlist should remain available.

The account, group, membership, and watchlist changes persist in the configured database. Browser storage alone is not the source of truth. Session-expiry timing and replay of a revoked cookie are covered by automated tests rather than waiting 30 days during the demonstration.

Owners cannot remove themselves; they use **Leave group**, and the last owner must make someone else an owner first. There is no owner-demotion control in this iteration. Removing someone is not a permanent ban: sharing the replacement invitation allows them to join again as an ordinary member.
