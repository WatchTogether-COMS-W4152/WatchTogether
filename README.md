# WatchTogether

WatchTogether helps friends decide what to watch together and keep watching at the same pace. Members create private groups and invite friends with a link. On the **Picks** tab they suggest movies and shows from TMDB, privately rate each one, and see what the whole group is happiest to watch. Members list the streaming services they pay for, and the group can filter its lists to titles **everyone can watch** without paying extra. The shared **Watchlist** keeps the titles the group has chosen. Each show's page tracks every member's episode progress and the next episode for everyone, sets a weekly **group pace** with who is ahead or behind, and hosts a spoiler-safe discussion that hides comments on episodes you haven't reached.

## Team

| Name                  | UNI     |
| --------------------- | ------- |
| Alex Foster           | amf2346 |
| David Nguyen          | dn2620  |
| Larissa Silva Martins | ls4270  |
| Yuqi Lu               | yl6408  |

**Live app:** https://watchtogether-w4152-0a83ade2e0ae.herokuapp.com/.

Rails serves React + TypeScript pages through [Inertia](https://inertia-rails.dev). Vite builds the frontend. The application uses Ruby 4.0.10, Rails 8.1, Node 24, SQLite for development/tests, and PostgreSQL in production. Ruby and JavaScript dependencies have committed lockfiles.

## Run locally

With Ruby and Node installed at the versions in `.ruby-version` and `.nvmrc`:

```sh
bin/setup
```

This installs dependencies, prepares the database, and starts Rails and Vite. On subsequent runs, use `bin/dev`. Open [localhost:3000](http://localhost:3000).

For Windows, or to avoid installing Ruby locally, start Docker Desktop and run:

```sh
docker compose up --build
```

Open [localhost:3000](http://localhost:3000). The container installs dependencies and prepares SQLite automatically. Rails builds Vite assets on request in this workflow; the native `bin/dev` workflow also provides Vite hot reloading. Stop the container with `docker compose down`.

Create an account, create a group, and copy its invite link from the **Members** tab. Use a second browser profile or private window to register a friend and join. See the [complete two-user demonstration](docs/user-stories.md#two-user-demonstration).

### TMDB configuration

Copy `.env.example` to `.env` and set `TMDB_API_KEY` to your TMDB API key. Docker Compose and `bin/dev` read this local file. For standalone Rails commands, export `TMDB_API_KEY` in the server's environment, or store it as `tmdb.api_key` in encrypted Rails credentials. Restart the server after changing credentials. Never put the key in a `VITE_` variable: those values can become public browser code.

`.env` is ignored by Git and excluded from Docker builds. Only the blank `.env.example` belongs in source control. In production, configure `TMDB_API_KEY` as a runtime secret (see [deployment](docs/deployment.md#tmdb-runtime-secret)); asset builds and automated tests do not need a real key.

Both voting and watchlist title fields search movies and TV shows as you type. Select a result to preview its poster, description, year, TMDB audience score, and US age certification when available. Arrow keys navigate results, Enter selects, and Escape dismisses the dropdown. You can also add a title as plain text, including when TMDB is unavailable. Existing titles are preserved without guessing which TMDB entry they represent.

Rails authenticates catalogue requests and fetches canonical details for selected IDs before saving them. Saved metadata remains available if TMDB is later offline. Movie and TV IDs are treated separately, and distinct adaptations with the same name can coexist. Search uses [TMDB multi-search](https://developer.themoviedb.org/reference/search-multi); age labels come from [movie certifications](https://developer.themoviedb.org/reference/movie-release-dates) or [TV content ratings](https://developer.themoviedb.org/reference/tv-series-content-ratings), not the audience score.

### Streaming availability

Open a catalogue-linked movie or TV show from the group's watchlist to see its **Where to watch** section.

Availability is specific to the United States and is grouped into streaming subscriptions, free viewing, free with ads, rental, and purchase. Empty categories are hidden. Provider data is supplied by JustWatch via TMDB and cached for 12 hours.

Manually added titles, titles without listed providers, and temporary TMDB outages display appropriate fallback messages without preventing access to the title page.

This feature uses the existing `TMDB_API_KEY` configuration and requires no additional credentials or database migrations.

## Design and scope

The implementation uses ordinary Rails controllers, Inertia pages, and ten models:

| Model                   | Responsibility                                                                                      |
| ----------------------- | --------------------------------------------------------------------------------------------------- |
| `User`                  | Display name, normalized unique email, and bcrypt password digest.                                  |
| `Session`               | A hashed opaque session token, user, and 30-day expiry. Logout revokes the server session.          |
| `Group`                 | Name and cryptographically random reusable invitation code.                                         |
| `Membership`            | User/group relationship and member/owner role, with foreign keys and a unique pair constraint.      |
| `Suggestion`            | A title suggested to one group, unique per group ignoring case and spacing, and its suggester.      |
| `Vote`                  | One member's private rating of a suggestion: `love`, `maybe`, or `not_interested`, one per member.  |
| `WatchlistItem`         | A title on a group's shared watchlist, its watched/unwatched status, and its weekly group pace.     |
| `EpisodeProgress`       | The last season and episode one member has watched of a show on their group's watchlist.            |
| `EpisodeComment`        | A member's comment on one episode of a show, visible only to members who have reached that episode. |
| `StreamingSubscription` | One member's saved streaming service.                                                               |

`GroupProgress` (a plain Ruby object in `app/models`) combines current members' episode progress into the group view: who is furthest ahead, who is caught up, and the next episode everyone can watch. `GroupPace` compares each member's progress with the group's weekly goal. `StreamingService` is the fixed catalogue of US subscription services members can choose.

The browser receives its session token in a signed, HttpOnly, SameSite cookie, with the Secure flag in production. Rails protects form submissions against CSRF. Authentication and invitation attempts are throttled. Passwords and tokens are filtered from logs.

Group creation and the creator's owner membership are one transaction. Only members can view a group. Member lists contain display names and roles, not email addresses. All owners can see or reset the invitation code. Resetting invalidates the previous code while preserving existing members. Joining repeatedly, including joining your own group, does not duplicate membership or change an existing role. New members always join as ordinary members.

Owners can make existing members owners. Ownership is shared: the original owner remains an owner, and every owner has the same permissions to invite friends, manage members, and delete the group. On the **Members** tab, each other member's **Manage** control opens the available actions; promotion asks for confirmation and explains these permissions.

Owners can remove another member, including another owner. Removal asks for confirmation, removes access to that group, and replaces its invitation code in the same transaction so a saved code cannot restore access. Existing members stay in the group; member accounts and memberships in other groups are kept. An owner cannot remove themselves; they use **Leave group** instead. Removal is not a permanent ban: someone with a newly shared invitation can join again as an ordinary member.

Any member can leave a group from the bottom of its **Members** tab after confirming. Leaving ends their access, and their ratings and episode progress stop counting for the group; their discussion comments stay. The last owner must make someone else an owner first, and a group's only member is asked to delete the group instead, so every group always keeps an owner.

An owner can delete a group after confirming in the web interface. Deletion removes the group and all its memberships, invalidates its invitation code, and returns the owner to their group list. Member accounts and unrelated groups are kept. Ordinary members and outsiders cannot delete the group.

### Voting

Any member can suggest a title from the group's **Picks** tab. Blank titles and duplicates (ignoring letter case and extra spaces) are rejected. Each member privately rates each title with exactly one of three options: **Love it** (+2), **Maybe** (+1), or **Not interested** (−2). A member can change their rating at any time, or clear it by choosing their current rating again.

The group ranking orders titles by total score, then by number of Love it ratings, then by the oldest suggestion. Unrated titles score 0, so one dislike cancels one Love without acting as a veto. Only current members' ratings count: when someone is removed from the group, their ratings stop affecting the ranking. Members see each title's total score, how many members have rated it, and their own rating, but never who chose which rating. The suggester or any owner can remove a title, which deletes its ratings. Deleting a group deletes its suggestions and ratings; deleting an account deletes that person's ratings and keeps their suggestions.

### Watchlist

Opening a group shows its **Watchlist** tab. Every current member, including ordinary members, can add a title, mark any item watched or unwatched, and remove any item after confirmation. Typed-in titles must contain 1–120 characters and be marked as a movie or a TV show; blank or whitespace-only titles are rejected. Items start unwatched and appear newest first. Plain-text duplicates are allowed, while the same TMDB movie or show is kept once per group. Changes persist and are shared with the group. In voting, **Add to watchlist** copies a suggestion and its saved metadata without deleting it or changing anyone's votes. Repeating that action does not create another item.

Visitors must sign in, and outsiders or removed members cannot view or change the list. An item's ID only works within its own group. Deleting a group deletes its watchlist while preserving other groups and their items.

### Episode progress

Each watchlist title has its own page. For TV shows, including typed-in titles marked as TV shows, every member can record the last episode they watched with **Choose episode**, move on one episode with **Watched next episode**, or clear their progress. The picker offers a season menu and episode tiles when episode counts are available, with checkmarks for saved progress. Choosing a tile previews the change; **Save progress** applies it, and **Cancel** discards the selection. Shows without episode counts use plus/minus controls with direct entry; numbers must be whole numbers from 1 to 9999. The page lists every current member furthest ahead first, with **Not started** for anyone who has not recorded progress, and marks the members at the furthest position as **Caught up**.

The group's next episode is the one after the position of whoever is furthest behind; while anyone has not started, it is S1 E1. For shows picked from TMDB, the app stores each season's episode count and refreshes it daily. **Watched next episode** moves from a season's last episode to the next season, positions past the end of the show are rejected, and once everyone has watched the final episode the page says the group has finished the show. Typed-in shows have no episode counts, so their next episode stays in the same season. Once someone has started a show, the watchlist shows its next episode under the title. Progress from people who have left the group stops counting immediately. Movies have no episode progress.

### Group pacing

On a TV show picked from TMDB, any member can set a group pace of 1 to 50 episodes a week. The pace starts from the episode the member furthest behind has reached, and runs in seven-day weeks from the day it is set. Each week the goal moves on by that many episodes, counting across seasons and stopping at the final episode. The show's page shows this week's goal. A member is **Ahead** once they pass it, **On pace** while they have reached last week's goal, and **Behind** if they have not, with how many episodes. Any member can change the pace, which starts it again from where the group is now, or stop pacing. Typed-in shows have no episode counts, so they cannot be paced.

### Where can we all watch

Members choose the US streaming services they pay for on their profile, and the same list applies in every group. A catalogue title is on everyone's services when every current member can stream it on a service they chose, or it is free or free with ads. Renting or buying never counts. The watchlist and ranked picks label each title and name anyone who would need to rent it or cannot watch it. **Everyone can watch** hides every other title, and **All titles** shows the full lists again.

### Spoiler-safe episode discussion

Each show on the watchlist has its own page with a **Discussion** section. Every comment is tied to a season and episode. A member reads only the comments on episodes they have already watched (according to their episode progress) plus their own; for later episodes they see a count such as "3 comments on S2 E5, unlocked when you get there." The filtering happens in Rails (`EpisodeComment.visible_to` / `.hidden_counts_for`), so hidden comment text and authors never reach the browser. Members can only post about episodes they have reached. The author or any owner can delete a comment. Comments are deleted with their show; if an account is deleted, its comments stay and show as from a former member.

The discussion shows your current spoiler boundary and links back to episode progress. The composer appears above the threads and uses the same episode picker, limited to watched episodes. **Comment on S1 E2** (for example) selects that episode and focuses your draft. Changing seasons starts at episode 1; long seasons have an episode-range menu. Keep spoilers within the selected episode and earlier. The form shows a character count, checks episode limits before posting, and confirms which episode received your comment. Drafts stay in place when progress changes, including when progress is cleared; you must have watched the selected episode before posting. An empty composer follows your latest progress.

There is no separate mobile client or public JSON API. A future mobile client can share these models and rules through additional API controllers. Avatars, social login, email verification, password-reset delivery, group editing, owner demotion, exclusive ownership transfer, and pace reminders by email or notification are outside the project's scope.

## Tests and grading

Prepare the test database, then run the checks:

```sh
RAILS_ENV=test bin/rails db:prepare
bin/rspec
bundle exec cucumber
npm test
npm run typecheck
npm run lint
npm run fmt:check
bin/rubocop
bin/brakeman
bin/bundler-audit
```

On Windows with Docker Compose:

```sh
docker compose exec -e RAILS_ENV=test web bin/rails db:prepare
docker compose exec -e RAILS_ENV=test web bundle exec rspec
docker compose exec -e RAILS_ENV=test web bundle exec cucumber
docker compose exec web npm test
docker compose exec web npm run typecheck
docker compose exec web npm run lint
docker compose exec web npm run fmt:check
docker compose exec web bin/rubocop
docker compose exec web bin/brakeman
docker compose exec web bin/bundler-audit
```

- [Thirty-eight user stories](docs/user-stories.md) map to tagged executable Cucumber scenarios. Run a story with `bundle exec cucumber --tags @US19`, just the voting stories with `bundle exec cucumber features/voting.feature`, the watchlist stories with `bundle exec cucumber features/watchlist.feature`, the episode progress stories with `bundle exec cucumber features/episode_progress.feature`, the discussion stories with `bundle exec cucumber features/episode_discussion.feature`, the pacing story with `bundle exec cucumber features/group_pacing.feature`, or all TMDB stories with `bundle exec cucumber --tags @tmdb`.
- RSpec checks models, services, constraints, authentication, permissions, privacy, and failure paths. SimpleCov tracks all application controller/model/service files, including files never loaded by a suite, and enforces at least **90% line coverage independently for RSpec and Cucumber**. Reports are written to `coverage/rspec/index.html` and `coverage/cucumber/index.html`, so one suite cannot mask gaps in the other. The latest measured figures, including combined coverage across both suites, are in [verification.md](docs/verification.md). TMDB tests use fake credentials and deterministic HTTP responses; no real key or live service is needed.
- Cucumber uses real Rails/Inertia requests and separate browser cookie jars against the test database. These are service acceptance tests; they do not execute React in a browser.
- React Testing Library tests cover web forms and controls. TypeScript, linting, security scans, and the production asset build complement the behavioral suites.
- GitHub Actions is configured to run the checks when the branch is pushed or opened as a pull request. A local run does not imply a remote workflow has run.

Measured results and their scope are recorded in [verification.md](docs/verification.md).

## Main web routes

| Route                                           | Purpose                                                                               |
| ----------------------------------------------- | ------------------------------------------------------------------------------------- |
| `GET/POST /sign-up`                             | Registration; automatically signs in.                                                 |
| `GET/POST /sign-in`                             | Sign-in form and authentication.                                                      |
| `DELETE /session`                               | Revoke the current session and sign out.                                              |
| `GET/PATCH /profile`                            | Read profile and update display name.                                                 |
| `GET /`, `GET /groups`                          | List the current user's groups.                                                       |
| `GET /groups/new`, `POST /groups`               | Create a private group.                                                               |
| `GET/POST /groups/join`                         | Paste an invitation code and join.                                                    |
| `GET /join/:code`                               | Invite link; opens the join form with the code filled in.                             |
| `GET /groups/:id`                               | Opens the group's watchlist.                                                          |
| `GET /groups/:id/members`                       | Members, with owner-only invitation and management controls.                          |
| `DELETE /groups/:id`                            | Owner-only deletion of the group and its memberships.                                 |
| `POST /groups/:id/invitation/reset`             | Replace the owner's invitation code.                                                  |
| `POST /groups/:id/members/:user_id/promote`     | Make an existing member another owner.                                                |
| `DELETE /groups/:id/members/:user_id`           | Remove another member and replace the invitation code.                                |
| `DELETE /groups/:id/membership`                 | Leave the group.                                                                      |
| `GET /groups/:id/picks`                         | Member-only ranked suggestions with the viewer's ratings.                             |
| `POST /groups/:id/picks`                        | Suggest a title to the group.                                                         |
| `POST /groups/:id/picks/:id/watchlist`          | Copy a suggestion to the watchlist without changing votes.                            |
| `DELETE /groups/:id/picks/:id`                  | Remove a title (its suggester or any owner).                                          |
| `PUT /groups/:id/picks/:id/vote`                | Set or change your rating for a title.                                                |
| `DELETE /groups/:id/picks/:id/vote`             | Clear your rating for a title.                                                        |
| `GET /groups/:id/watchlist`                     | View the group's shared watchlist (members only).                                     |
| `POST /groups/:id/watchlist`                    | Add a title to the group's watchlist.                                                 |
| `PATCH /groups/:id/watchlist/:id`               | Toggle an item between watched and unwatched.                                         |
| `DELETE /groups/:id/watchlist/:id`              | Remove an item from the group's watchlist.                                            |
| `GET /groups/:id/watchlist/:id`                 | A title's page: streaming availability, episode progress and spoiler-safe discussion. |
| `PUT /groups/:id/watchlist/:id/progress`        | Set your last watched episode, or advance with `next=1`.                              |
| `DELETE /groups/:id/watchlist/:id/progress`     | Clear your episode progress for a show.                                               |
| `PUT /groups/:id/watchlist/:id/pace`            | Set or restart the group's weekly pace for a show.                                    |
| `DELETE /groups/:id/watchlist/:id/pace`         | Stop pacing a show.                                                                   |
| `POST /groups/:id/watchlist/:id/comments`       | Comment on an episode you have watched.                                               |
| `DELETE /groups/:id/watchlist/:id/comments/:id` | Delete a comment (its author or any owner).                                           |
| `GET /groups/:id/catalog/search?q=...`          | Member-only movie and TV autocomplete.                                                |
| `GET /groups/:id/catalog/:media_type/:tmdb_id`  | Member-only canonical title preview and age certification.                            |
| `GET /up`                                       | Public Rails health endpoint.                                                         |

Successful form submissions redirect to a page. Validation errors return through Inertia to their form fields. Signed-out or expired sessions return to sign-in, inaccessible groups return 404, and a member attempting an owner-only action receives 403.

The shared-ownership migration preserves existing data: each group's previous owner becomes an owner-role member before the old single-owner column is removed. Run `bin/rails db:prepare` when updating an existing checkout, then `bin/rails restart` if the development server is already running so it reloads the schema. Docker startup and the production release phase already run database preparation.

## Production

The [deployment guide](docs/deployment.md) covers the production Docker image and Heroku configuration. The frontend is compiled during Rails asset precompilation, and Puma serves the application.

The existing live app is at **https://watchtogether-w4152-0a83ade2e0ae.herokuapp.com/**.
