# apselog preview

**What this is:** a public preview link for apselog.com, hosted free on GitHub Pages so it can be opened on a phone. Not the real site, and hidden from search engines.

## What's inside
- `index.html`, `art\`, `assets\` - a copy of the preview build in `Projects\apselog\site\` (v38: the two cats now breathe, blink and move their ears and tails; the live full day, sea light that follows the real sun and moon all day in all three arches, sharper mug, plus the art gallery)
- `versions\` - older design versions for comparing; open /versions/
- `_old\` - earlier copies of index.html
- `.nojekyll` - tells GitHub Pages to serve the files as they are

## How to use / open it
Open https://robricola95-droid.github.io/apselog-preview/ on any phone or computer. To see another time of day add `?time=12:00` (or 16:15, 17:00, 23:00) to the address.

To update it: run `node build.mjs --preview` in `Projects\apselog\site`, copy everything in `dist-preview` here, commit and push (or ask Claude). To go back to v37.3 (still cats): `git revert` the v38 commit. To go back to v35: copy `_old\index_v35_before_v37.html` over `index.html`. To go back to v33: copy `_old\index_v33_before_v34.html` over `index.html`. To go back to v32.2: copy `_old\index_v32_2_before_v33.html` over `index.html`. To go back to v31.1: `git revert` the v32 commit (its page is also kept as `_old\index_v31_1_before_v32.html`). To go back to v28d: copy `_old\index_v28d_before_v31.html` over `index.html`.

## Status
Active. Last active: 2026-12-22
