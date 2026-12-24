# DutySched dev-tools (not published)

Separate orphan branch so these never ship with the site. Restore next to a checkout of `main`:

    git clone --depth 1 https://github.com/isaymotion/DutySched dutysched
    git clone --depth 1 -b dev-tools https://github.com/isaymotion/DutySched ds-dev

| File | Purpose |
|---|---|
| `qa/screens_test.py <checkout>` | Playwright test of roster, leave, email, holidays, month, search (desk + phone). Screenshots to `$QA_OUT` (default /tmp/qa). Seeds made-up residents, because the app ships with no names. |
| `qa/cloud_test.py <checkout>` | Cloud sync with an owner, a chief and a resident on separate devices against a mock cloud. Does not test the real Firestore rules. |
| `qa/make_icon_from_image.py <image> <checkout> <design-skill dir>` | Rebuild the icon set from her pixel-art image (re-attach it). Needs Pillow, cairosvg. |
| `qa/grid_test.py <checkout>` | Duty grid: warnings, assigning, rules editor, tally (desk + phone). |
| `HANDOFF.md` | Copy of the project handoff doc. |

Also run the design skill's checks on every change: `check_sw.py <checkout>` and `check_design.py <checkout> [--browser]`.
