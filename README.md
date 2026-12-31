# DutySched

Monthly posts and overnight duties for the psychiatry residents: assign, check the spacing rules, balance the load and share the schedule. It runs in the browser, works offline after the first visit, and can be installed on phones and desktops.

**Live site:** https://isaymotion.github.io/DutySched/

## Features

**For the chief resident:**

- **Roster** (`#/roster`): residents grouped by year level. The app ships with no names: the roster is entered or imported on the device. Each resident has a short name for the schedule, year level, the dates they are in the program, and chief-resident dates. The chief resident is left out of the duty pool for those months.
- **Leave and day-off requests** on each resident's page (`#/resident/<id>`): leave, conference, exam, day-off request or other, for one day or a range.
- **Rules model (1.10.0)**: duty rows belong to a calendar (24-hour duty or OPU), have weekday and weekend/holiday hours and headcount, and can run on chosen weekdays only. Starting rows: JROD 1, JROD 2, SROD; Senior Screener, Junior Screener, Teleconsult. Posts of the month are a list in the rules; who holds each post is saved with the month (whole month, 1-15, or 16-end) and is published inside the month's `shifts` list as `type: 'post'`, so `firestore.rules` did not change.
- **Added in 1.11.0**: My duties on Home (the resident picks a name once per device; `me` stays on the device), paste from Google Sheets (`#/import/YYYY-MM`: the hand-made calendar is read by its weekday header, day-number rows and row names, and names are matched to the roster), the hospital Work Schedule form (`#/form/YYYY-MM`: 24 on a duty day, 8 on a working day, X on a free weekend or holiday; a cell changed by hand is stored in the month draft as `f-<CODE>|date`, so the security rules are unchanged and nothing of it is published), and adding several residents at once on Roster. On 1 Jan 2027 Dr. Navarro confirmed the year levels per row (JROD: first and second years; SROD and Senior Screener: second and third years) and that the second weekday JROD is a new first year paired with another JROD.
- **Month** (`#/month/YYYY-MM`): the duty grid (duty rows by days; on phones, a day-by-day list). Tap a duty to assign residents; broken rules give a warning, never a block. Below it: calendar, tally (overnights, weekends, holidays, ACIU), duty pool and leave list. **Publish** makes the month visible to residents. **Auto-draft the open duties** fills what is open without breaking a rule (with Undo and Clear the month). **By resident** shows one line per resident; **Send, save or print** gives text for Viber, a calendar file (.ics) and a one-page print, for everyone or one resident.
- **Holidays** (`#/holidays`): Philippine regular holidays and special non-working days for December 2026 and 2027 (`data/holidays.js`, from Proclamation No. 1006, s. 2025 and No. 1427, s. 2026); Eid'l Fitr and Eid'l Adha are marked "date not yet declared". Hide one or add Bataan / Mariveles local holidays.
- **Posts and rules** (`#/rules`): the duty rows (post, shift, times, headcount on weekdays and on weekends or holidays, year levels) and spacing (free nights between overnights, most overnights a month). They start as unconfirmed defaults until the chief resident saves and confirms them.
- **Google email per resident**: the account each resident signs in with. Cloud sync shows whether a join request matches one. Seen by admins only.
- **How to Use** (menu > How to Use): short guides to each part of the app, with a guided tour on the real screens. The words and steps are in `data/howto.js`; `js/tour.js` is the shared engine and is the same file in every app.
- **Batch Tickler link** in the menu.
- **Cloud sync** (`#/sync`, 1.7.0): Google sign-in, a join code and approval by an admin. Admins (the chief resident) edit; residents read a copy that never contains emails, notes or reasons for leave. Code: `js/cloud.js` (adapter), the CLOUD SYNC part of `js/app.js`, `data/cloud.js` (settings) and `firestore.rules`. It uses the Firebase project "batch-tickler" under its own space, `duty/{code}`.
- **`firestore.rules` is one file for four apps** (Batch Tickler, Psych Tickler, DutySched, MMWGH Manual). After any change, copy it to all four repos and paste the whole file in Firebase console > Firestore > Rules > Publish.
- Coming next: auto-draft, and the printable, calendar (.ics) and Viber outputs.

**Shared with the other isaymotion apps:**

- Home screen with a hero, tiles for every screen, and a What's new strip.
- Menu: docked sidebar on desktop (with a hide/show button), slide-in drawer on phones, plus a bottom tab bar (Home, Menu, What's new, About).
- Search from the top bar (press `/`), with suggestions and a full results page at `#/search/<query>`.
- Back and forward buttons in the top bar, `Alt+Left` / `Alt+Right`, and scroll position restored when you go back.
- Light, dark or match-device theme, a text-size control (Aa), and an English / Tagalog language setting. All are remembered on the device and can be changed in **About > Settings**.
- An "Other apps" group at the end of the menu linking to the other isaymotion apps (opens in a new tab).
- What's new page with a "new" badge for entries you have not seen.
- Backup: export everything the app saves on this device to a file, import it elsewhere, and undo the last import.
- Accessible by default: skip link, visible focus, reduced-motion support, safe-area padding for notched phones.
- No build step. The only bundled library is the Firebase SDK (`js/vendor/firebase.js`), loaded only by people who use Cloud sync.

## Files to upload

Upload everything in this folder to the root of the repository, keeping the folder structure:

```
.nojekyll               (empty file; tells GitHub Pages not to run Jekyll)
README.md
index.html              App shell (top bar, sidebar menu, footer, bottom tabs)
css/app.css             Styles (light and dark themes)
js/app.js               Router, menu, views (VIEWS), navigation (NAV), search, theme, backup
data/app-meta.js        App name, version, attribution (window.APP_META), menu links (window.APP_LINKS)
                        and the commented MIGRATE_KEYS example
data/changelog.js       What's new entries (window.APP_CHANGELOG)
data/hospital.js        Hospital, program, posts and year levels (window.HOSPITAL), shared across apps
data/strings.js         Shell UI strings in English and Tagalog (window.STRINGS)
data/cloud.js           Cloud sync settings (Firebase web config, owner account)
data/holidays.js        Philippine holidays Dec 2026 and 2027 (window.HOLIDAYS), with sources
icons/                  icon-192.png, icon-512.png, icon-maskable-512.png (required),
                        favicon-32.png, favicon-64.png, apple-touch-icon.png (recommended)
manifest.webmanifest    Install metadata
sw.js                   Offline cache
```

The `icons/` folder ships empty (`.gitkeep`). Add the PNG icons before publishing; the header logo uses `icons/icon-192.png`.

## Publish on GitHub Pages

1. Create a new repository named `dutysched` on GitHub and upload all files in this folder, keeping the folder structure.
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save.
4. After a minute the site is live at `https://isaymotion.github.io/DutySched/`.
5. On a phone, open that link, then use **Add to Home Screen** (iPhone Safari) or **Install app** (Android Chrome).

There is no build step and no dependencies. To preview locally, run `python3 -m http.server` in this folder and visit `http://localhost:8000`.

## Adding a screen

1. In `js/app.js`, inside the `APP VIEWS` section, add `VIEWS.myscreen = function (arg) { return '<div class="wrap page">...</div>'; };` (use `esc()` on any data).
2. Add one entry to the `NAV` array: `{ label: 'My screen', href: '#/myscreen', icon: 'star', group: 'Screens' }`. That adds it to the sidebar, the drawer and the home tiles.
3. Optional: add rows to `SEARCH_INDEX` (`{title, text, href, kind}`) so the screen shows up in search.
4. Add an entry to the top of `data/changelog.js` and bump the version (below).

Reusable CSS classes are in `css/app.css`: `btn`, `btn--solid`, `link-btn`, `filters`/`filter`, `seg`, `card`, `row`, `callout`, `table-wrap`, `page`/`page__head`, `crumb`, `empty`, `badge`, `meter`. The `#/example` screen shows them. Flashcards, quizzes and spaced repetition are not included; copy them from the Stahl or DSMVapp repos if a study app needs them.

## Shared data, languages and other apps

- `data/hospital.js` defines `window.HOSPITAL` (hospital name, program, province, posts, year levels, form prefix). It is shared across the apps: edit it in one place and copy the file to the others instead of hardcoding these values.
- `data/strings.js` defines `window.STRINGS = { en, tl }` for the shell's own UI text. Use `t('key')` in `js/app.js`; it falls back to English, then to the key. The Tagalog values are a draft until Dr. Navarro reviews them. Add the same key to both languages when you add shell text.
- `window.APP_LINKS` (in `data/app-meta.js`) feeds the "Other apps" menu group. The entry matching this app's own repo slug is skipped, so the same list works in every app. These links never appear in the home tiles, search or tab bar.
- `window.MIGRATE_KEYS` (optional; a commented example is in `data/app-meta.js`) is for a restyled app whose storage prefix changed: at startup each saved key under an old prefix is copied under the new prefix and the old key removed, so saved progress survives.

## Version and What's new

- The app version is a semantic version string (for example `1.0.0`). It lives in `data/app-meta.js` (`version`), in the first entry of `data/changelog.js`, and in `sw.js` (`VERSION`).
- `data/changelog.js` is newest first. Each entry is `{version, date, title, items:[{type, text}]}` where `date` is ISO `YYYY-MM-DD` and `type` is `feature`, `update`, `correction` or `content`. Write plain sentences, sentence-case titles, no emoji, and start an item with the feature name and a colon.
- For every release: add the changelog entry at the top, update `version` in `data/app-meta.js`, set `VERSION` in `sw.js` to the same version (this makes returning users get the new files), and update "Latest version January 2027" in `index.html`, `data/app-meta.js` and this README.
- The unseen badge is keyed on the version string: visitors see a count of entries newer than the last version they opened on the What's new page.
- Storage keys start with `duty:v1:`, and cache names start with `dutysched-`. All isaymotion apps share one origin (`isaymotion.github.io`), so keep both unique per app. Do not change them after release, or saved data will be lost.

## Attribution

App created by Isabella Navarro, MD. Latest version January 2027. isaymotion@gmail.com

A tool for the Psychiatry and Public Mental Health Residency Training Program, Mariveles Mental Wellness and General Hospital. What you enter stays on this device unless you export it or join your program in Cloud sync, where only approved members can read it.
