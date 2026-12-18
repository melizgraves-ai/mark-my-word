# Mark My Word — Product Roadmap

A living plan. Phase 1 is what's shipped. Phase 2 is what's next. Phase 3 is the bigger swing.

---

## Phase 1 — shipped

Functional Bible reading tracker with local-only data and basic cloud auth.

### Tabs and core features
- **Home** with personalized greeting, daily rotating featured verse, continue-reading card, today's reflection, quick note, reading streak. Verse-of-day "Read in context" jumps to the actual passage in the user's selected version.
- **Read** with KJV (bundled) + ASV / WEB / BBE (via bible-api.com), version picker (abbreviated labels), book/chapter/verse selectors, prev/next chapter buttons (top + bottom), swipe-left/right gestures for chapter nav, "Mark read" button, verse-level notes inline, contextual heading + version label.
- **Track** with Bible coverage % headline, OT/NT/Whole-Bible progress rings, multi-tag book categorization (Studying, Memorizing, Favorite + custom), read/unread toggle, bulk update modal (scope by All/OT/NT and apply read/unread/tags), per-book progress cards with "x N" completion-count badges, last-12-weeks heatmap with day numbers visible on each cell, recent sessions list, themes-you-return-to chips, 15 achievement badges, collapsed "more stats" section.
- **Plans** with AI-assisted plan creation (reading, study, challenge), manual plan creation, plan detail view with progress tracking.
- **Notes** with verse notes, journal entries (with mood + tags), random thoughts.
- **Pray** with prayers (active, ongoing, answered), praise wall, prayed-today counter.
- **Reflect** with templated daily/weekly/monthly prompts derived from user data, optional AI generation (Anthropic Claude Haiku via Netlify Function proxy), Looking Back calendar with Week / Month / Year views, day-detail popups showing what was read and journaled, year view's mini-month cards drill into month view.

### Auth and identity
- Supabase magic-link cloud auth (email-only sign-in, session auto-refreshes forever).
- "Who's reading?" intake on Home for new users — captures display name to Supabase `user_metadata.full_name` AND localStorage, so the greeting works instantly and across devices.
- Multi-profile local auth (PIN-protected) for shared devices — used as a stopgap before full Supabase sync.
- Account icon in header: clean line-art person silhouette when not signed in, becomes the user's initial in a burgundy disc when signed in.

### UX and quality
- Reading Mode: auto-logs a chapter when the user flips to the next/prev chapter (button OR swipe). Once per chapter per day max. First-time consent prompt; toggleable in Settings.
- Styled in-app confirm dialogs (warm cream + burgundy aesthetic) replace all native `window.confirm()` calls — with optional "Don't ask me again" for non-destructive prompts.
- Styled in-app AI consent prompt (replaces native alert) shown the first time the user invokes any AI feature.
- Reading-font picker (Lora default, plus Fraunces / EB Garamond / Atkinson Hyperlegible) — applies to chapter heading + verse body + verse-hero quotes.
- Mobile-first **hamburger menu** with slide-in drawer; replaces the bottom tab bar on mobile. Top horizontal tab bar still used on desktop.
- Settings moved inside the Account overlay (no separate gear in the header) — keeps the header to title + search + theme toggle + person icon.
- Header search bar pops out as a fixed full-width panel on mobile so results have real room to breathe; **title and hamburger auto-hide while the user is searching** (local-only; not yet deployed at last update — push next time).
- Global search now covers the entire KJV Bible plus verse notes, journal entries, and random thoughts. Match is highlighted with `<mark>`. Tapping a Bible result jumps to that book/chapter in the user's currently-selected version.
- Sage-card buttons read clearly in both light and dark themes.
- Theme switcher: warm cream "Sanctuary" (light, default) + mulled-wine dark mode.
- Privacy Policy, Terms of Use, AI Notice, Credits pages — all consistently styled, linked from Settings, with proper LLC operator identity (MaryGoesGlobal LLC) and current contact email.
- Welcome screen on first-ever app open with privacy/terms link.
- PWA: web manifest, service worker, icons (bookmark ribbon brand mark), installable on Android Chrome and iOS Safari.
- Capacitor wrapper configured for Android (Google Play–ready), config in place for iOS once a Mac build environment is available.
- Rich seed data page at `/seed-demo.html` (Jan→May 2026, ~70 reading sessions, 10-day March streak, multiple completed books, journal + thoughts + prayers + plans + book tags + ~8 earned badges).

---

## Phase 2 — next pass

### 1. Supabase data sync layer
**Why:** Right now Supabase only stores auth + the display name. Reading log, journal, prayers, plans, book tags, and settings all live in localStorage per device. Users who sign in on a second device see a blank app.

**What:**
- On sign-in, pull all rows from cloud and merge with local state (last-write-wins by `updated_at` timestamp).
- On every write to a sync-eligible key, push to the matching Supabase table in the background.
- Offline queue: writes while offline get replayed when the connection returns.
- Conflict resolution: stamp every record with `updated_at`. Newer wins on collision.
- Status indicator somewhere subtle so users know sync state ("synced" / "syncing..." / "offline, will sync").

**Prereq:** Mary needs to paste `supabase-schema.sql` into the Supabase SQL Editor and run it. One time, 30 seconds. Schema is already written.

**Estimate:** 2-3 focused hours.

---

### 2. Shareable stats — "Year in the Word"
**Why:** Spotify Wrapped, Strava year-in-review, etc. drive massive engagement. Bible apps don't have an equivalent. Mary's users would love something they can post.

**What:**
- An annual + monthly "stats card" generated as a shareable image (canvas to PNG).
- Includes: total chapters read, most-read book, longest streak, top journal themes, favorite verse (most-noted), Bible coverage percentage, days spent in the Word.
- Pre-built graphic templates with warm cream + burgundy aesthetic; tasteful, not gaudy.
- Share via Web Share API on mobile, copy-link or download-PNG on desktop.
- Triggers: end of month, end of year, on hitting milestones (50 chapters, finished a Testament, etc.).
- Maybe a "send to a friend" affordance — small share button on the Track tab.

**Variants to design:**
- "This month in the Word" — monthly summary
- "Year in the Word" — annual, the big one
- "I just finished [Book]" — single-book completion
- "30-day streak" — streak milestones
- "What I'm sitting with" — current studying/memorizing books

**Estimate:** 2-3 days for MVP (one solid template + share flow), ~1 week for the full set with end-of-month / end-of-year automation.

---

### 3. Shared plans and group challenges
**Why:** Mary's cousin mentioned wanting this for her youth ministry. Leader assigns a reading or study plan; group sees their own progress and (optionally) each other's. Massive retention driver for groups, small churches, family chains.

**What (MVP):**
- New "group plan" option in plan creator — generates an invite link.
- Anyone who clicks the link and signs in joins the group plan automatically.
- Group plan has a leader (creator) and members.
- Members see their own progress + a soft leaderboard / participation view ("8 of 10 friends read today").
- Optional comments / reactions on a verse (lower priority — keep simple first).
- Privacy: members opt in to sharing their progress with the group; can be anonymous or named.

**What (extended):**
- Group prayer wall — members add prayer requests visible to the group.
- Weekly group summary email (optional).
- Templates for common group plans (40-day Lent, summer Gospels, etc.).

**Schema additions:**
- `groups` table (id, name, leader_user_id, plan_template, invite_token, created_at)
- `group_members` (group_id, user_id, joined_at, share_progress boolean, anon boolean)
- `group_progress` (group_id, user_id, day_index, completed_at) — optional rollup table for fast queries

**Estimate:** ~1-2 weeks for MVP. Bigger swing because it needs invite flow, real-time progress, permission scoping, and a thoughtful UX for "without making people feel watched."

---

### 4. Operational to-dos (manual setup Mary does, no code)
- **Verify `marybehindthesystems.com` in Resend** so magic-link emails come from `auth@marybehindthesystems.com` instead of the default Supabase / `onboarding@resend.dev` sender.
  - Namecheap → Domain List → marybehindthesystems.com → Manage → Advanced DNS
  - Add 4 records (all on the `send.` subdomain so Outlook keeps working): MX → Amazon SES, TXT SPF, TXT DKIM (`resend._domainkey`), TXT DMARC (`_dmarc`)
  - Resend dashboard → Verify
  - Supabase Auth → SMTP Settings → change Sender email to `auth@marybehindthesystems.com`
  - Currently using Supabase's default emailer (3 / hour rate limit). Fine for friends-and-family; needs to be done before any wider launch.
- **Run `supabase-schema.sql`** in Supabase Dashboard → SQL Editor → New query → paste → Run. One-time. Prerequisite for the sync layer.
- **Google Play Console account** ($25 one-time) when ready to submit Android build.

### 5. Tech debt / quality items (from honest review, May 2026)
- **Codebase split** — one 8,500-line `index.html` is hard to maintain. Split inline JS into a few `.js` files (auth, tracker, reflect, plans, etc.), split CSS out, optionally add a real `dist/` build step (Vite or Parcel) to template the manifest and icons.
- **Service worker update banner** — when a new version deploys, installed-PWA users may keep seeing the old version. Add an "App updated, tap to reload" toast that fires when the SW detects new files.
- **Cache API-served Bible versions** — WEB / ASV / BBE hit bible-api.com on every chapter load. Add localStorage caching keyed by `version:book:chapter` so a chapter loaded once stays fast.
- **Dwell-gate fairness on slow connections** — the 15s read-time gate currently includes API load time. Start the dwell timer AFTER the chapter renders, not when the user opens it.
- **Consistent action feedback** — some actions show a toast, others change state silently. Audit and add a toast for every meaningful state change (saved, deleted, tagged, marked read).
- **Clean up duplicate CSS rules** — there are two definitions for `.track-hero`, `.cov-rings`, `.recent-date`, etc. Browser uses the later one so no visible bug, but it's bloat.
- **Analytics (Plausible or Umami)** — basic, privacy-friendly. ~15 min to set up. Tells Mary what tabs people use, retention curves, drop-off points. Hard to plan Phase 2 well without it.
- **Verify Resend SMTP end-to-end** — once domain is verified at Namecheap, send a real magic link from production and confirm delivery + redirect.
- **Existing-user AI consent revocation path** — a clearer "I've changed my mind" path beyond just toggling Settings off. Small UX touch.
- **Day-of-week labels on the 12-week heatmap** — small column on the left showing S M T W T F S so users can read it spatially.
- **Hamburger drawer grouping** — visually group the 7 tabs (Home/Read, Track/Plans, Notes/Pray/Reflect) so they're not all equal weight.
- **Keyboard shortcuts on desktop** — J/K for next/prev chapter, like YouVersion. Small power-user delight.

### 6. Competitive features to consider (from app comparison)
- **Audio playback** of current chapter (TTS or audio Bible API). Dwell-like use case.
- **Curated plans library** — 10-15 templates (21-day Romans, Lent, summer Gospels) so users don't always have to write their own or use AI.
- **Verse image generator** — tap a verse, get a beautifully-formatted card to share. Massive engagement driver in other apps and pairs with the Spotify-Wrapped stats already planned.
- **Notifications / reminders** at a user-chosen time. Critical for retention.

### 7. Smaller wins to fold in
- **Memory verse tracker** — Track specific verses being memorized (not just whole books tagged). Spaced-repetition reminders.
- **Streak freeze** — One missed day in a 7-day window doesn't break the streak (only for cloud-synced users, to prevent local clock manipulation).
- **Reading reminders / push notifications** — Capacitor Local Notifications plugin.
- **Apple App Store submission** — Requires a Mac or cloud build service (CodeMagic, Bitrise). iOS build of the existing Capacitor project.
- **Data import** — Bring in reading history from YouVersion CSV export (if they expose one) or manual bulk import.
- **Delete-my-Supabase-account** RPC — Google Play compliance. Already planned in `supabase-schema.sql` as a future addition.
- **Daily verse of the day should respect the user's chosen Bible version.** Right now the Home tab's daily verse text always renders in KJV (since KJV is bundled locally). If a user picked WEB / ASV / BBE on the Read tab, the daily verse on Home stays KJV — small disconnect. Two options: (a) silently use whatever version they have selected on Read (fetch from bible-api.com for non-KJV), or (b) add a dedicated "Daily verse version" setting in Settings. Default would still be KJV for instant load. Adds ~30 min of code + a small loading state when version is non-KJV. The "Read in context" button already opens the verse in the user's current Read-tab version, which works correctly.

---

## Phase 3 — bigger swings (later, if Phase 1 + 2 land well)

### Circles — the intimate connection layer (flagship Phase 3 feature)

**Vibe:** NOT a social platform. No public feed, no followers, no likes-chasing. A small, closed, invite-only circle of people who already know each other (family chain, small group, youth ministry, a few friends) doing the Word *together*. Every interaction is limited to people you are directly connected with. Think "the warmth of a group text" without operating a chat app. **Real-time chat is explicitly dropped** — everything here is asynchronous and structured (a feed of intentional posts, like a Venmo timeline of discrete events, not a messaging room).

**Connection model (the trust layer):**
- **Mutual consent only.** Adding someone is a request they must *accept* (friend-request handshake). Never auto-connect. This is what makes "only people I chose can see my stats and prayers" actually true.
- **Two ways to connect:**
  1. **By email** — invite is tied to that specific address; only that person can accept.
  2. **Invite link** — sent out-of-app (text, etc.). Must be **single-use + expiring**, and clicking it lands the recipient on a "*[Name] wants to connect — Accept?*" screen *after* they sign in. A bare link must never silently connect anyone (leaked links = strangers in the circle).
- **Two layers, kept separate:** **friends** = your 1:1 connections; **groups/challenges** = a named set of friends doing a plan together. The activity board is scoped to a **group (or just your connections)**, never a global all-users feed. That scoping is the guardrail that stops "social platform" creep.

**Features:**
1. **Interactive group plans / challenges** (extends Phase 2 §3). A shared plan where everyone participates: each member does the day's reflection, and there's a **rotating prompt** submitted by members. Each submission can be **anonymous or named (user's choice)**, and the app **mixes in its own generated prompt** so individual submitters can't be reverse-engineered (cover / plausible deniability).
2. **Prayer requests** to a group — **anonymous or named** depending on the group and the user's choice. (Extends the existing solo Pray tab.)
3. **Send a verse** to a connection or group.
4. **Share tracker stats as milestone *moments*, not a browsable profile.** Achievements post to the board as little celebrations ("Mary finished John 🎉", "30-day streak 🔥") rather than letting friends inspect a full stats page anytime. Plugs straight into the existing badges/achievements system. Cheering, not surveillance.
5. **The Venmo-style activity board.** A time-ordered feed of discrete events within a group/your connections: verse shared, prayer requested, milestone hit, challenge joined — with optional light reactions. **Every post is a deliberate action; nothing auto-broadcasts; private by default.**

**Design guardrails (locked decisions from the May 2026 design chat):**
- Connections are mutual-consent (invite → accept), never one-sided.
- Invite links are single-use, expiring, and require an explicit accept screen; email invites are bound to the address.
- No global feed — boards are group/connection-scoped to preserve intimacy.
- Everything is opt-in and intentional; default private; nothing is auto-published.
- Stats surface as milestone events, not a studyable profile.
- **Anonymity only holds at ~5+ members** — in a group of 2-3, even the app-generated decoy prompt won't fully hide authorship. Consider hiding the "anonymous" option until a group is large enough for it to actually protect people.
- Moderation surface is small but real: closed invite-only groups + a **host with remove/mute power + a report button** covers ~95% of it. Not a moderation department.

**Hard prerequisite:** the **cloud data sync layer (Phase 2 §1) must land first.** Groups, shared stats, prayer requests, and the board all need data in the cloud — none of this works on the current local-first storage.

**Schema sketch (Supabase, with row-level security so you only ever see your own circles' data):**
- `connections` (requester_id, recipient_id, status [pending/accepted], created_at) — the mutual friend graph
- `invites` (token, inviter_id, email?, single_use, expires_at, accepted_by?) — hardened invite links
- `groups` (id, name, host_user_id, plan_ref, created_at) + reuse Phase 2 `group_members` (adds `anon` + `share_progress` flags)
- `prompt_submissions` (challenge_id, day_index, author_id, body, is_anonymous, is_app_generated) — the rotating + decoy prompts
- `prayer_requests` (group_id, author_id, body, is_anonymous, status, created_at)
- `activity_board` (actor_id, group_id?, type [verse_shared/prayer/milestone/joined], ref, created_at) + `reactions` (board_item_id, user_id, emoji)

**Why this is a *lesser* build than it sounds:** async + structured + closed graph means no chat infrastructure, no real-time pressure, no per-user vendor fees, and a tiny moderation surface. And it rides on primitives that already exist (plans, reflections, prayers, badges). It's a "together" layer on top of what's built, not a new pillar.

**Open decisions (small, settle before building):** is there a single all-connections board *in addition to* per-group boards, or group-scoped only? Do milestones auto-suggest a post (still requiring a tap) or are they fully manual?

**Estimate:** ~2-4 weeks after sync lands, depending on how much of the board/reactions polish ships in v1.

---

- **Voice notes on verses** — record a 30-second reflection, transcribe via Anthropic.
- **AI-generated study guides** — given a passage, generate full study notes (background, themes, application questions).
- **Daily devotional email** — opt-in. Pulls from your last week of reading and writes a short devotional.
- **Cross-translation comparison view** — Side-by-side or stacked view of the same passage across KJV / ASV / WEB / BBE.
- **Public scripture journals** — Optionally make some of your verse notes public, like a personal blog. Pro-only or invite-only.

---

## Out of scope (probably forever)

- Modern licensed translations (NIV, ESV, NLT, CSB) — they require commercial licensing we don't want to take on for a free app.
- Audio Bible playback — there are dedicated apps that do this well; no need to compete.
- Original-language tools (Hebrew/Greek lexicons) — niche, complex, niche audience already has Logos/Blue Letter Bible.
- Heavy / *public* social features (open followers, a global discovery feed, like-chasing, virality mechanics) — works against the contemplative tone. Note: this does NOT rule out the **closed, invite-only "Circles"** layer in Phase 3, which is intentionally the opposite of a public social network (mutual-consent connections, group-scoped boards, intentional posts only).

---

## Operating principles

- **Reading is optional, tracking is the point.** Don't compete with YouVersion on reading UX. Win on the tracking and the looking-back.
- **Quiet over flashy.** Warm cream, deep burgundy, no gradients, no rocket emojis.
- **One codebase, three platforms.** Web + Capacitor Android + Capacitor iOS. Don't fragment.
- **Privacy by default.** Local-first, cloud-opt-in. Never sell data, never run ads.
- **Free forever.** No IAP, no subscriptions, no upsells. Anthropic API cost is Mary's, capped at 10 AI calls per user per day.

---

*Maintained by Mary Graves. Last reviewed: May 30, 2026.*

---

## Audit log

**May 30, 2026 — Phase 3 "Circles" spec added.** Captured the refined intimate-connection vision from a design session: interactive group plans/challenges (rotating member prompts + app-generated decoy for anonymity), anon-or-named prayer requests, verse sending, milestone stat sharing, and a Venmo-style group activity board. Real-time chat explicitly dropped. Locked five design guardrails (mutual-consent connections, hardened single-use/expiring invite links, group-scoped boards / no global feed, everything opt-in and private by default, stats as milestone moments not a browsable profile). Reconciled the "out of scope" social note to clarify that closed invite-only Circles are distinct from public social. Hard prerequisite: cloud sync (Phase 2 §1) must land first.

**May 17, 2026 — Date correction across legal pages.** Privacy, Terms, AI Notice, and Credits all said "Last updated: November 2026" — that was a generation error during the legal-docs pass. Corrected to "Last updated: May 2026" (the actual creation date). Note for the future: when these docs get updated, the `Last updated` line should reflect the *real* date of the change, not the AI's guess.
