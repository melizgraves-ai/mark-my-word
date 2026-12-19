# Pending deploy — local changes not yet live

Changes that are done and tested on localhost but **not yet pushed to production**.
Mary is batching these with future changes before deploying.

**Nothing pending right now. Everything below is live as of 2026-12-19.**

**When ready, deploy with:**
```
netlify deploy --prod --dir=www --functions=netlify/functions
```
(from `Personal/bible-tracker-deploy/`)

---

## Deployed 2026-12-19: animated app tour

- Nine-step animated tour, one step per section (Home, Read, Track, Plans, Notes, Pray, Reflect, account sync).
- Opens for new users after Begin. Also from the ? button, Profile ("Take the app tour") and Settings.
- First step shows the hamburger menu and drawer (Mary prefers hamburger, not tabs across).
- Respects reduced motion. Works in light and dark mode.
- Service worker cache bumped to mmw-v4. Backups: index.backup-before-tour.html, service-worker.backup-before-tour.js (project root, not published).

## Deployed 2026-12-18: sync merges edits from devices open at the same time

- Fixes: with the app open on two devices, a save on one could overwrite entries added on the other.
- Each device now keeps a "base" per key (`bt_meta_sync_base_<uid>:<key>`), the version it and the cloud last agreed on. Pushes and pulls do a three-way merge against it (`syncMerge3`): adds from both sides kept, deletes stick, edits beat untouched copies. Same setting changed on both: the newer device wins.
- Saves are compare-and-swap on `updated_at`. If another device saved in between, it merges again (up to 5 tries, then retries on the next sync).
- Also keeps edits made while signed out, and uploads never-synced keys on any sync, not just the first.
- The screen redraws after merged-in changes, except while someone is typing.
- Erase also clears the bases. Service worker cache bumped to `mmw-v3`.
- Tested with a two-device simulation of the real sync code against a fake table (simultaneous saves, deletes, signed-out edits, edits during a save). The old code lost entries in that test; the new code lost none.
- Pre-fix copies kept locally (not in git): `index.backup-before-merge-fix.html`, `service-worker.backup-before-merge-fix.js`.

## Deployed 2026-12-17: account sync

- Everything saved through `lsSet()` now also saves to the Supabase `user_data` table for signed-in users, so entries follow them across devices.
- First sign-in on a device merges local and cloud data. Nothing is lost.
- Returning visitors see a one-time popup about signing in to sync.
- Erase all data now also clears the account's cloud copy.
- Service worker cache bumped `mmw-v1` to `mmw-v2`.
- Pre-sync copies kept locally (not in git): `index.backup-before-sync.html`, `service-worker.backup-before-sync.js` in the project root.

## Deployed 2026-07-17 (was: tested on localhost 2026-05-30)

### Verse highlighting — Word/Kindle-style marker
- Highlight now paints **behind the verse text** as an inline marker that wraps line-by-line, instead of as a band behind the whole row.
- Fixes the two reported issues: the highlight **no longer shifts down when the note box opens**, and it **stays aligned to the letters** across line-heights.
- Files: `www/index.html` — CSS `.verse-line.verse-highlighted .verse-text` (uses `box-decoration-break: clone`), and the verse markup now wraps text in `<span class="verse-text">`.

### Note box + small alignment fixes
- The verse **note editor is now a clean bordered card** (no more big block wrapping the verse + note).
- Row hover shading now only fires on real pointer devices (`@media (hover: hover)`), so a tap on mobile no longer leaves a stuck highlighted block behind the note.
- The ✎ pencil is anchored to the top of the verse so it doesn't drift to the middle when the note expands.

### Highlight color picker
- The verse menu (long-press / click-and-hold) now has a **row of color swatches**: yellow, green, **blue**, **pink**, purple, orange.
- Tap a swatch to highlight or change color; the active color shows a ring; the ✕ removes the highlight.
- Per-verse color is stored in `verse_highlights` (`{ color, at }`) and rendered via a `--hl-color` CSS variable. Colors are translucent so they read on both light and dark themes.
- Files: `www/index.html` — `HL_ORDER` / `HL_COLORS` / `HL_SOLID` / `hlColorName()` maps, the swatch UI + wiring in `openVerseMenu()`, and the color applied in the chapter render loop.

---

## Deployed 2026-07-17 (bug-fix + tutorial batch)

### Long-press verse menu — wrong verse + stacked popups (bug fix)
- Root cause: `loadChapter()` re-wired `setupVerseLongPress` on the persistent `#readContent` node on **every chapter change**, stacking duplicate listeners that each held the OLD chapter in their closure. Long-press then opened several menus at once, labeled with the wrong reference.
- Fixed with a `dataset.lpWired` guard, the menu now reads `currentBook`/`currentChapter` globals, and `openVerseMenu` refuses to open a second `.verse-menu-overlay`.
- Also added a sequence token to `loadChapter()` so a slow fetch can't render a stale chapter over a newer one.

### Highlight sits on the text (bug fix)
- Marker band vertical padding raised from `0.05em` to `0.16em` so it covers ascenders/descenders instead of striping through the middle.

### Prayer archive (new)
- Every prayer card now has **Archive** instead of the destructive Remove. Archived prayers are hidden from the main list but viewable via the status filter's new **Archived** option, with **Restore** and **Delete** (confirmed) available there.
- Answered+archived prayers stay on the Praise Wall.

### "How did God answer it?" box (bug fix)
- The answer form existed but was destroyed by the re-render the instant a prayer became Answered, so it never appeared. It now renders open on any Answered prayer without an answer note, with the prompt "How did God answer it? It may not be the way you expected."
- Prayers now stamp `answeredAt`; the Praise Wall shows "Answered <date>".

### In-app tutorial (new)
- **?** button in the header + "How to use this app" in Settings open a Help overlay walking through every tab (including how to long-press to highlight, status-pill cycling, archive, backups).
- Auto-opens once right after the first-visit welcome screen.

### Backup + clear-data gaps (bug fix)
- Export now includes `verse_highlights`, `book_tags`, `book_tags_migrated`, `bible_version`, `reading_font`, `display_name`, `verse_theme`, `reading_mode` — previously highlights and book tags were silently LOST on backup/restore.
- "Clear all data" now also wipes `verse_highlights`, `display_name`, `verse_theme`, `share_nudge_snooze_until`, `acct_dismissed_for` — previously highlights and the greeting name survived a full erase.

### HTML-escaping of user text (bug fix / hardening)
- User-entered text (prayer titles/descriptions/answers, verse notes incl. the edit textareas, journal entries/tags, random thoughts, reading-log notes, plan title in the accountability overlay, display name in the greeting) is now passed through the existing `escapeHTML()` before rendering, so `<`, `>`, `"` can no longer corrupt cards or break out of edit boxes.

---

## Already deployed (for reference, not pending)
- AI-assisted plan fix (two-step generation + salvage parser), proxy token cap 8000
- `keep-supabase-alive.js` daily ping + `@daily` schedule in `netlify.toml`
- (Magic-link/Resend fix was config-side in Supabase/Resend/DNS, no app deploy needed)

## Non-deploy housekeeping (optional)
- The old send-only Resend key is still in `.env`. Cosmetic only — login uses the full-access key stored in Supabase SMTP, not `.env`. Swap it in `.env` for tidiness whenever.
