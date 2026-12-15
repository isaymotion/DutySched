# Handoff — DutySched (resident duty scheduler)

Updated 2026-12-15. Repo `isaymotion/DutySched` (main = v1.3.0; tools on the `dev-tools` branch). Status: groundwork built and tested. The duty grid is blocked on the chief resident's answers, and publishing is blocked on three decisions from Dr. Navarro.

## 1. Project and audience
- A monthly duty-scheduling web app for the psychiatry residents of Mariveles Mental Wellness and General Hospital.
- **Primary user: the chief resident.**
  - the chief resident (Resident 04, MD) is chief from **1 Jan 2027**.
  - the outgoing chief resident (Resident 16, MD) is chief until 31 Dec 2026.
  - The chief takes no duties.
- **Builder:** Dr. Ma. Isabella P. Navarro (incoming first year, starts 1 Jan 2027).
- **Live URL:** `https://isaymotion.github.io/DutySched/`. It did not load on 15 Dec, so GitHub Pages is probably not switched on yet. Ask her before assuming.
- **Target:** the chief resident drafts the **January 2027** schedule in it.

## 2. Fixed rules
- Design and structure come from the skills `isaymotion-app-design` (shell, tokens, QA scripts) and `isaymotion-study-app` (delivery, attribution, the sw rule). Load both before building.
- Fixed values:
  - hue **violet** (amber was rejected for button contrast);
  - storage prefix `duty:v1:`, cache prefix `dutysched-`;
  - attribution exactly `App created by Isabella Navarro, MD. Latest version <Month YYYY>. isaymotion@gmail.com`.
- Year levels are "first year / second year / third year". **Never "PGY".** The chief is "the chief resident" in anything he reads.
- **No post-duty rest day:** a resident on overnight duty works until 5 pm the next day. So the spacing rules are the key constraints.
- **Privacy:** never publish the schedule as a public file. Residents' Google emails are stored on the device and never printed.
- **Subagents:** use them (Sonnet) for mechanical work. Design, the rule engine and final review stay in the main chat.
- **Versions:** every release bumps the version in `data/app-meta.js`, `data/changelog.js` (newest first, ISO date) and `sw.js` VERSION; all three agree. `check_sw.py` must PASS before any push.
- **Branches:** the live Tickler is used by her batch. Never push to tickler `main` without her OK.

## 3. Architecture and data
Plain HTML/CSS/ES5 JS, no build step: `index.html`, `css/app.css`, `js/app.js` (all screens live in `VIEWS`), `js/skins.js`, `data/*.js`, `sw.js`, `manifest.webmanifest`, `icons/`.

**Built-in data**
- `data/hospital.js`: `window.HOSPITAL`, shared and copied from Tickler.
  - posts: MW, FW, GND, ACIU1, ACIU2, ER, OPU;
  - yearLevels: [1, 2, 3];
  - residencyStart: 2027-01-01.
- `data/roster-seed.js`: `window.ROSTER_SEED`, the July 2026 org chart (15 residents plus the outgoing chief resident).
  - ids are like `r-test`;
  - used only the first time the app opens on a device; after that the device's saved roster rules.
- `data/holidays.js`: `window.HOLIDAYS`, for Dec 2026 and 2027.
  - Sources: Proclamation No. 1006 s.2025 and No. 1427 s.2026.
  - Eid'l Fitr, Eid'l Adha and Bataan Day (Jan 11, RA 11138) are marked `tentative`.
  - Proclamation 1427 contradicts itself on whether Feb 6, Mar 27, Nov 2 and Dec 24 are special working or non-working days. They are listed as non-working.

**On-device store** (keys under `duty:v1:`, covered by the footer backup)
```
roster  [{id:'r-test', name:'Resident 10', short:'', email:'', year:1, activeFrom:'', activeUntil:'', chiefFrom:'', chiefUntil:'', note:''}]
unavail [{id, rid:'r-test', from:'2027-01-08', to:'2027-01-10', kind:'conference', note:''}]   kind: leave|conference|exam|request|other
hol     {added:[{date, name, kind:'local'}], hidden:['2027-01-01|New Year\'s Day']}
```
- the chief resident has `chiefFrom: 2027-01-01`. the outgoing chief resident has `chiefUntil` and `activeUntil` set to 2026-12-31; whether he takes duties from January is still to be confirmed.
- Pool for a month = active residents minus the chief.

**Screens**
- `#/` checklist
- `#/roster`
- `#/resident/<id>`: edit details, Google email (lowercase, unique), leave and requests
- `#/month/YYYY-MM`: calendar with weekends, holidays and who is unavailable
- `#/holidays/<year>`: hide built-in holidays or add local ones
- `#/rules`: posts, plus a "waiting for the chief resident" list

Versions 1.1–1.3 were added by other chats: full-screen sidebar button, keyboard shortcuts, Recently opened, and 12 colour themes in the Aa panel.

**Publishing (agreed, not built)**
- One **program-wide** space (all residents, not a batch). DutySched writes it; Batch Tickler and the planned PsychTickler only read it.
- Month document, as in the Tickler contract:
  - `{v:1, month, published, by, note, people:[{key,name,email,year}], shifts:[{date,post,type:'24h|day|night|oncall|off',start,end,who:[keys]}]}`
  - proposed path: `programs/{programId}/duty/{YYYY-MM}` in Firebase.
- Full proposal and rules sketch: project doc `claude/handoff-to-tickler-chat.md`.

## 4. Recipe for one feature
1. `git pull` main, and run the baseline tests (§5).
2. Add the view to `VIEWS` and `NAV`, its strings to `data/strings.js` (English; Tagalog drafts marked for her review) and its CSS to `css/app.css` using existing classes.
3. Bump the version in all three places and add a changelog entry.
4. Run all tests, and look at the screenshots.
5. Commit with the session attribution lines, then push main.
6. Update this doc (status, next steps) in the project and on dev-tools.

## 5. Commands
```
git clone --depth 20 https://github.com/isaymotion/DutySched dutysched
git clone --depth 1 -b dev-tools https://github.com/isaymotion/DutySched ds-dev
pip install playwright --break-system-packages && python3 -m playwright install chromium
python3 ds-dev/qa/screens_test.py dutysched            # pass = 'save: Saved.', 'dup email: Another resident…', overflow False, ERRORS []
S=$(ls -d /root/.claude/skills/synced/*/isaymotion-app-design | head -1)
python3 $S/scripts/check_sw.py dutysched               # PASS
python3 $S/scripts/check_design.py dutysched --browser # PASS — design contract met; delete _qa/ after looking
```
Baseline on 15 Dec 2026 (v1.3.0): all of these pass.

## 6. Status
| Item | Status |
|---|---|
| Shell, icon (her pixel-art image), themes | done (v1.0–1.3) |
| Roster, emails, leave/requests, month calendar, holidays, rules page | done, tested |
| GitHub Pages switched on | probably not — ask |
| the chief resident's answers (20 questions: posts/shifts/headcount, spacing, fairness, requests, output) | **not received** as of 15 Dec |
| Publishing to the program space (Firebase) | design agreed; blocked on 3 decisions |
| Duty grid, rule checks, tally, print/.ics/Viber outputs | not started (needs his answers) |
| Batch Tickler duty screen | Tickler chat's job; Tickler is now v1.27.0 |
| Stale branch `dutysched-link` in isaymotion/tickler | still there; she must delete it on GitHub (this session can't) |

## 7. Next steps
1. **Ask her:**
   - Has the chief resident answered? If yes, paste the answers and a photo of a past schedule, and save them as `claude/chief-answers.md`.
   - Is Pages on?
   - The 3 publishing decisions:
     - does PsychTickler exist, or should the program space be set up now in Firebase project `batch-tickler`;
     - who approves program members (proposed: the chief, with her as backup);
     - the publishers' Google emails.
2. **With his answers:**
   - write the posts, shifts and spacing config (`data/rules.js`, editable on the Rules screen);
   - then build the **duty grid** on `#/month`: rows = post × shift, columns = days, tap to assign;
   - give red warnings for broken rules (back-to-back overnights, too few nights between duties, leave or requests, wrong year level), but never block an assignment.
   - Next version: 1.4.0.
3. Then build the tally (nights, weekends, holidays, ACIU per resident), the auto-draft, and the outputs (print PDF, per-resident .ics, Viber text).
4. With the decisions: build the Publish and Members panels (Google sign-in, shared Firebase config from tickler `data/cloud.js`), and hand the Firestore rules to Dr. Navarro to paste.
5. Deadline: usable for the January schedule, about two weeks away, so the grid comes before publishing.

## 8. Pitfalls learned
- **Contrast:** warm hues (amber) give poor white-on-accent contrast. Check `palette.py` output contrast before choosing a hue.
- **Unclosed markup:** one stray `<div>` in a view template nested the two forms on the resident page. Test form submits in the browser, not just `node --check`.
- **Native validation:** `type=email` inputs are blocked by the browser before the JS check runs, so the status line stays empty. That's expected.
- **Fetching:** `gh api` writes and Pages endpoints are blocked by the session proxy, and branch deletion via `git push --delete` fails. Ask her to do these on GitHub. `curl` to github.io is blocked; use WebFetch.
- **Shared origin:** all her apps share isaymotion.github.io. Never reuse another app's storage or cache prefix.
- **Repo name casing:** the repo is `DutySched`. Pushing to the lowercase URL works but warns; use `https://github.com/isaymotion/DutySched.git`.
- **Year levels:** they may move up on 1 Jan. Ask, don't assume. Incoming first years (her batch) will need adding when they start duties.

## 9. Files to re-attach
- the chief resident's answers and a photo of a past schedule, when received (needed for step 2).
- Her icon image `Gemini_Generated_Image_56rt7o56rt7o56rt.png`, only if the icon needs rebuilding.
- The org chart image, only to verify spellings.
