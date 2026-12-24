# Handoff — DutySched (resident duty scheduler)

Updated 2026-12-24. Repo `isaymotion/DutySched` (main = **v1.8.0**; tools on the `dev-tools` branch). Status: the duty grid, rules editor and publishing are built and tested against a mock cloud. They wait on the 1.8.0 Firebase rules and on the chief resident's real rules.

## 1. Project and audience
- Monthly duty-scheduling web app for the psychiatry residents of Mariveles Mental Wellness and General Hospital. Live: https://isaymotion.github.io/DutySched/ (Pages is on).
- **Primary user:** the chief resident, chief from 1 Jan 2027. The chief takes no duties.
- **Builder:** Dr. Ma. Isabella P. Navarro (incoming first year).
- **Target:** the January 2027 schedule.

## 2. Fixed rules
- Load the skills `isaymotion-app-design` and `isaymotion-study-app` before building.
- Hue violet; storage prefix `duty:v1:`; cache prefix `dutysched-`; attribution exactly `App created by Isabella Navarro, MD. Latest version <Month YYYY>. isaymotion@gmail.com`.
- "First year / second year / third year", never "PGY".
- **No resident names in any public file, test, commit message or branch, dev-tools included.** Main's files and history were clean on 24 Dec. Tests use made-up names.
- No post-duty rest day: overnight duty runs into the next day until 5 pm.
- Rules warn; they never block an assignment.
- Every release bumps `data/app-meta.js`, `data/changelog.js` and `sw.js` together, then `make_offline_list.py`; `check_sw.py` must PASS.
- **Other chats push to these repos too.** `git fetch` before starting and before every push.

## 3. Architecture and data
Plain HTML/CSS/ES5 JS, no build step. All screens are in `js/app.js` (`VIEWS`, `AFTER`). `js/cloud.js` is the Firebase adapter (`window.DS_CLOUD`), `data/cloud.js` its settings, `js/vendor/firebase.js` the SDK.

On the device, under `duty:v1:`
```
roster, unavail, hol          as before (hol = holiday changes)
rules    {confirmed, minGap, maxNights, slots:[{id, post, type:'night|day|24h', start, end, need, needOff, years}]}
duty     {'YYYY-MM': {a:{'<slot id>|<date>':[resident ids]}, pub:{at, sum}|null}}     drafts
pubs     {'YYYY-MM': published month}                                               what residents read
cloud, cloudBase, planBase    sync state; not in backups
```
Firebase project `batch-tickler`, space `duty/{code}`
```
members, requests    Google sign-in + join code + approval
private/main         everything, admins only          shared/main   residents' copy: no emails, notes or reasons
drafts/rules, drafts/YYYY-MM   admins only (1.8.0)    months/YYYY-MM   published, all members (1.8.0)
```
Published month: `{v:1, month, published, by, note, slots, people:[{key,name,short,year}], shifts:[{date,slot,post,type,start,end,who:[keys]}]}`. It differs from the old Tickler contract: **no emails**, so a reader app must match people another way.

Merging is three-way: per resident, per leave, per duty cell. Edits made during a sync are kept.

## 4. Rules defaults (NOT confirmed by the chief resident)
One overnight row per post (MW, FW, GND, ACIU1, ACIU2, ER, OPU), 17:00-08:00, 1 resident, all year levels, 2 free nights between overnights, no monthly limit. The app says they are unconfirmed until someone taps Save and confirm.

## 5. Commands
```
git clone https://github.com/isaymotion/DutySched dutysched
git clone --depth 1 -b dev-tools https://github.com/isaymotion/DutySched ds-dev
python3 ds-dev/qa/screens_test.py dutysched    # ERRORS []
python3 ds-dev/qa/grid_test.py dutysched       # FAILED [] ERRORS []
python3 ds-dev/qa/cloud_test.py dutysched      # FAILED [] ERRORS []
S=$(ls -d /root/.claude/skills/synced/*/isaymotion-app-design | head -1)
python3 $S/scripts/check_sw.py dutysched; python3 $S/scripts/check_design.py dutysched --browser
```
All pass on v1.8.0, 24 Dec 2026.

## 6. Next steps
1. **Dr. Navarro:** publish DutySched's `firestore.rules` (1.8.0) in the Firebase console. She published the 1.7.0 version on 24 Dec; until the new one is in, the grid stays on the device and the month page says so.
2. **Live test with two Google accounts** (never done; the rules have only been read and mocked): create the space, join, approve, make the chief an editor, publish a month, read it as a resident.
3. Get the chief resident's answers and enter them in Posts and rules.
4. Enter the roster, including year levels for 2027 and the incoming first years.
5. Build: auto-draft, print/PDF, .ics per resident, Viber text, "my duties". Then Batch Tickler and Psych Tickler read `duty/{code}/months`.
6. Copy the 1.8.0 `firestore.rules` into MMWGHmanual, tickler and psychtickler. On 24 Dec the Manual had the 1.7.0 file and both Ticklers a two-app file. **Paste only DutySched's file into Firebase until then.**
7. Tagalog for Cloud sync is a draft for her review; the duty grid is English only.

## 7. Names in the sibling repos (24 Dec)
- **MMWGHmanual 1.23.1:** `data/named.json` removed from the site. The admin adds the private file "MMWGH Manual named pages (private).json" on Members' pages, then Send to the cloud. Names remain in its git history and in `dev-tools` (HANDOFF.md, content/batch*.json, tools/qa15.py).
- **psychtickler:** `data/dept-events.js` lists attendee surnames, README names the two chiefs, `dev-tools` HANDOFF.md has names. Not changed.

## 8. Pitfalls
- The Firestore emulator cannot be downloaded in the session, so rules need the live test.
- `gh api` writes and branch deletion are blocked; `curl` to github.io is blocked (use WebFetch).
- All her apps share one origin: never reuse another app's storage or cache prefix.
- Branches `cloud` and `howto` here, and `dutysched-link` in tickler, are leftovers she can delete on GitHub.
