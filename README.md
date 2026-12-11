# Sandset

Sandset is a React + TypeScript + Supabase project for organizing beach volleyball matches, open play sessions, player profiles, private access flows, and competitive tracking.

Live app:

- https://sandset.app/

## What The App Does

The current product focuses on two active event types:

- `match`: structured match flow with teams, results and validation
- `open_play`: flexible meetup flow with optional unlimited capacity

There is also future-facing support for:

- `tournament`: present in product planning and UI direction, but not fully active yet

## Current Features

### Events

- Create, edit and delete events
- Public and private visibility
- Match mode selection: `casual` or `competitive`
- Open play with flexible or unlimited spots
- Location picking from map search + map pinning
- Private event link sharing
- Private join requests
- Private invitations

### Match Flow

- Match creator joins automatically
- Team A / Team B assignment
- Result entry by sets
- Competitive matches fixed to best-of-3:
  - sets 1 and 2 to 21
  - set 3 to 15
  - win by 2
- Result validation by the opposing side
- Accepted results only count for rating and stats
- Stale unvalidated matches can be cancelled by SQL maintenance rule

### Competitive Rating

- Competitive rating on a `0.00 - 10.00` scale
- Individual per-player gain/loss logic
- Accepted competitive results only
- Rating history and backfill support
- Ranking views:
  - global
  - country
  - friends
- Competitive insights and rating evolution chart

### Profile

- Public profile with safe sharing
- Player preferences:
  - preferred hand
  - preferred court side
  - preferred match type
  - availability
  - preferred play days
- Recent match history
- Premium-history style section:
  - competitive / casual toggle
  - filters
  - full history page
- Equipment badges
- Private event invitations and join requests overview

### Discovery

- Events page
- Calendar page
- Map page
- Shared filters
- "My events" filtering
- Private events visible only to the right user contexts

### Admin

- User management
- Event management
- Search and pagination in admin events
- Admin analytics dashboard
- Mobile-friendly stats UI

### Auth And Account

- Email/password auth
- Google OAuth
- Forgot password flow
- Reset password flow
- Account settings and delete-account flow

### Localization

- English and Spanish
- Automatic defaulting based on browser/timezone heuristics
- User preference persisted in profile/settings

### Observability

- Vercel Analytics
- Vercel Speed Insights

## Tech Stack

### Frontend

- React 19
- TypeScript
- Vite
- Tailwind CSS
- React Router
- React i18next
- Recharts
- Leaflet / React Leaflet
- FullCalendar

### Backend / Platform

- Supabase Auth
- Supabase Postgres
- Supabase RLS

### Testing

- Vitest
- Testing Library

## Project Structure

The app uses a feature-based structure:

```text
src/
  app/
  config/
  features/
    admin/
    auth/
    calendar/
    event-invitations/
    event-join-requests/
    events/
    friends/
    home/
    map/
    match-players/
    match-results/
    players/
    profile/
    ratings/
    registrations/
    settings/
    stats/
  layouts/
  routes/
```

## Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
```

### 3. Run the app

```bash
npm run dev
```

### 4. Run tests

```bash
npm run test -- --run
```

### 5. Build

```bash
npm run build
```

## Mobile Phase 1

Capacitor is now wired into the project so Sandset can be packaged as a native app while keeping the current React + Vite codebase.

Current mobile setup:

- Android project scaffolded in `android/`
- Capacitor config at `capacitor.config.ts`
- Native-safe boot for Android back button handling
- Service worker disabled inside native builds to avoid app-shell cache conflicts

Useful commands:

```bash
npm run build:mobile
npm run cap:sync
npm run cap:android
```

Current assumptions:

- Temporary app id: `app.sandset.mobile`
- Android is the first target

## Mobile Phase 2

Native auth redirects are now wired for Android using the custom scheme:

- `app.sandset.mobile://auth/callback`
- `app.sandset.mobile://reset-password`

What this phase adds:

- Google OAuth opens in the native browser on mobile
- The app restores the Supabase session when it is reopened by a deep link
- Password reset and email confirmation redirects can return to the app

Supabase dashboard setup still required:

### Google sign-in

1. In Google Auth Platform, configure the consent screen and create an OAuth client
   of type **Web application**. If the Google app is in testing mode, add the Google
   accounts you will use as test users.
2. In Google, add the callback URL shown by the Google provider settings in the
   Supabase dashboard as an authorized redirect URI. It is normally
   `https://<project-ref>.supabase.co/auth/v1/callback`.
3. In Supabase Authentication, enable the Google provider and save the OAuth
   client ID and client secret there. Keep the secret out of frontend variables
   and version control.
4. In Supabase URL Configuration, allow the app's return URLs, including
   `https://sandset.app/auth/callback?redirect=**`,
   `http://localhost:5173/auth/callback?redirect=**` for local testing, and
   `app.sandset.mobile://auth/callback?redirect=**` for Android.
   The Google client redirects to Supabase, and Supabase redirects to Sandset.

See the [Supabase Google setup guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

### Other authentication redirects

1. Go to `Authentication > URL Configuration`
2. Add these redirect URLs:
   - `app.sandset.mobile://**`
   - `https://sandset.app/**`
   - your local preview URLs if needed
3. If you customized Supabase email templates, make sure links use `{{ .RedirectTo }}` where appropriate

Notes:

- Android deep links are configured in `android/app/src/main/AndroidManifest.xml`
- The same custom scheme should be reused on iOS when we add that platform

## SQL Notes

Before deploying chat moderation, apply
`sql/2026-12-11_chat_moderation.sql` once to the Supabase database with the existing
chat, friend request, event invitation and tournament tables. Test with two
players in the same event and an administrator: report a message, block and
unblock its author, verify that new invitations and friend requests are rejected
while blocked, and confirm the moderator's action in Admin → Chat moderation.

Then apply `sql/2026-12-11_content_review.sql`. Verify with the same accounts that
reported events and messages are hidden, dismissal makes content visible again
when no other report keeps it hidden, and temporary/permanent restrictions for
event creation and chat are enforced independently. Check the existing public
and private event detail flows after applying the migration.

### Temporary event photos

1. Apply `sql/2026-12-11_event_covers.sql` before enabling uploads. The private
   Storage bucket keeps the photo file; `events.image_url` stores its reference.
2. Set a random `EVENT_COVER_CLEANUP_SECRET` as an Edge Function secret.
   Deploy `cleanup-event-covers` with `--no-verify-jwt`; the function validates
   its own `x-cleanup-secret` header and uses the service role only on the server.
3. Use [Supabase Cron](https://supabase.com/docs/guides/functions/schedule-functions)
   to send a POST to `/functions/v1/cleanup-event-covers` every 15 minutes.
   Keep the header value in Vault if scheduling via SQL. Run the job once and
   check for HTTP 200 before publishing.
4. Verify that a public cover is viewable and a private cover is inaccessible
   to an unauthorized account. A finished event keeps its uploaded cover for
   24 hours after its scheduled end (`events.end_date`) and then falls back
   to a built-in cover. Existing signed links can last up to five minutes.
   Storage deletion occurs on the next successful job run after expiry;
   abandoned uploads are eligible after one hour.

This repo keeps project SQL that still needs to be applied manually in Supabase inside:

```text
sql/
```

Current SQL files include:

- `2026-05-19_profile_player_preferences.sql`
- `2026-05-19_stale_match_cancellation_rule.sql`
- `2026-06-04_feature_requests.sql`

Use these for:

- player preference columns on `profiles`
- stale unvalidated match cancellation helper

There is also a short note in:

- [sql/README.md](./sql/README.md)

## Product Rules Worth Remembering

- Private events are not public browseable by default
- Accepted competitive results are the source of truth for rating/stats
- A past match without an accepted result should not count as completed competitive history
- Open play is social/participation oriented, not rating oriented
- Country is intended to be public for ranking/local discovery

## Recommended QA Before Big New Features

Before adding chat or tournaments, it is worth re-checking:

- auth and password recovery
- private event access via shared links
- edit/delete flows
- competitive rating and accepted-result rules
- profile history and filters
- mobile UI for calendar, profile and admin stats
- all SQL applied in Supabase

## Near-Future Ideas

- friend chat with short retention
- tournament activation
- richer premium gating
- deeper competitive analytics
- stronger notifications / realtime

## Author

Eduard Goma
