# fitness

A calm, coached strength plan that runs on a phone. The coach writes plans as JSON in this repo. The athlete follows them, adjusts anything, and keeps her history on her own device. There is no server, account, analytics or tracking.

This app is a tracker, not medical advice. Before anyone uses it, have a qualified professional review [src/safety/copy.ts](src/safety/copy.ts), which holds all of the safety wording.

## Run it

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Local app at http://localhost:5173/fitness/ |
| `npm test` | Unit tests: progression rules, plan merging, workout state, backups |
| `npm run validate` | Checks the plan and exercise files |
| `npm run build` | Validates, type-checks, then builds to `dist/` |
| `npm run e2e` | Drives a full session in Chrome, including offline. Run `npm run build` first |

### Try it on a phone before publishing

```bash
npm run dev -- --host
```

Open the Network address it prints, on a phone on the same Wi-Fi. Offline use, installing and keeping the screen awake need https, so test those on the published site.

## Put it on GitHub Pages

1. Create a GitHub repository and push this folder to its `main` branch.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main`. The workflow tests, validates, builds and deploys.

The app's base path follows the repository name automatically. On a free GitHub plan, Pages needs a public repository, so keep names and health details out of commits, plan names and change notes.

## Publish a new plan

1. Open the app and go to `#/coach`, or use **Settings → For the coach**. This tool is a convenience. Anyone with the address can open it, but nothing changes for the athlete until you commit a file.
2. Edit the plan. The checks panel says what is wrong in plain words.
3. Write a change note. She sees it once, along with a list of what changed.
4. Export, and replace `public/data/plans/main.json`.
5. Commit and push. When the deploy finishes, she sees "Update ready", never during a workout.

You can also edit the JSON by hand. Add one to `version`, then run `npm run validate`.

**Keep ids stable.** Her edits and history are keyed to phase, session, item and exercise ids. Rename titles freely, but never rename or reuse an id. Her edits stay on top of your new version. If you remove something she edited, her edit goes quiet instead of breaking anything.

### Check a figure before using it

Five figures were supplied and are marked as checked: belly breathing, glute bridge, bird dog, sit to stand and hip hinge. The other thirteen have `"formChecked": false`.

1. Open `#/coach/figures` and look at the start, middle and end frames, then play the movement.
2. Turn on **Form checked** and export `exercises.json`.

A published phase can only use checked figures, and the build fails otherwise. That is why Build, Whole body and Strong are drafts: she sees them as coming later. To open one, check its figures, review the placeholder doses, then set its `status` to `"published"`.

### Add a video

In `#/coach/exercises`, paste a YouTube link. The app takes the id and start time from it. Watch the video first. Until you add one, `video` stays `null` and the control is hidden. Nothing loads from YouTube until she taps play.

## How it fits together

| Folder | What is there |
|---|---|
| `public/data` | Exercises and plans, the coach's files |
| `src/types.ts` | The whole data model |
| `src/domain` | Rules as plain functions: merging, progression, workout state, backups |
| `src/figure` | The moving figure; one small pose module per movement |
| `src/safety/copy.ts` | All safety wording |
| `src/app` | Store, routing, theme |
| `src/screens`, `src/components` | The interface |
| `reference` | The original figure code |

**Adding a figure.** Add its id to `FIGURES` in `src/types.ts`, write a pose in `src/figure/moves`, then render its frames:

```bash
npx tsx scripts/figure-sheet.ts frames.png squat step-up
```

**Rules worth knowing**

- A harder version is suggested only after two sessions in a row that contained the movement, finished in full, rated Easy or Just right, with no symptoms. She accepts or declines.
- Anything marked `impact` or `coreLoad: high` is never suggested. Only the coach can add it.
- Her logs, notes, symptoms and edits stay in IndexedDB on her device. Clearing the browser's site data erases them, so the app suggests a backup about once a month.

## Licenses

Newsreader and Figtree are self-hosted under the SIL Open Font License. The license texts are in `public/licenses`.
