# fitness: redesign spec

Scope: elevate Progress and the path, refine Today, Library and Plan. Keep everything that already works.
This is a design document. No app code has changed.

## 0. Where the app stands

Grounded in the current code and the live site at phone and desktop widths.

**Already there, so keep it rather than rebuild it**

| Brief asks for | Already in the app |
|---|---|
| Tappable body diagram that filters | `BodyMap` in Library does this, with front/back and a highlighted area |
| Post-session note and "you showed up" | `Finish` screen: "You showed up.", Easy / Just right / Hard, optional note, then "Saved." with a session count |
| Suggestions to progress | Offered on Finish after two comfortable sessions, accepted or declined |
| Sessions with expandable exercises | `History` on Progress |
| Sound and haptics | `cues.ts`, switches in Settings |

**What actually feels thin**

- Progress, empty: four headings with one line of text each. No sense of what is coming.
- Library: the body map fills the whole first screen on a phone, so tapping a muscle shows no visible result without scrolling.
- The path: a list with dots at the bottom of Plan, below the whole week.
- Desktop: a 480px column in a very wide field of hill.

**Decisions needed where the brief and the app differ**

1. **"Missed" days.** The app deliberately has no "missed" (`domain/schedule.ts`): a past session not done is simply open, and a past week shows only what was done. The brief asks for completed / rest / missed. This spec shows all three, with the third drawn as a soft hollow ring and labelled **"Open"**. Recommendation: keep the word "missed" out of the interface, since it is the likeliest thing here to discourage someone coming back after a break.
2. **Only Foundation is published.** Build, Whole body and Strong are drafts until their figures are checked. The path must look good with three phases marked "Coming later".
3. **Only 5 of 18 movements are form-checked.** Only those can be added or recommended.
4. **Progress through phases is earned, not calendar based** (`phaseReady`). "Week 2 of 4" is shown as information, never as a countdown that completes by itself.
5. **"Something feels off" records nothing.** No session starts, so Progress can only show Good or Tired. This spec keeps it that way.

## 1. Information architecture

```
Today
  Greeting + settings
  Sky (sun height = this week's progress)
  Session card
    How are you today?   Good / Tired / Something feels off
    Session title, focus, context line (new)
    Length
    Start
    Week strip (refined)
  One quiet notice (plan update / next phase open / backup)

Plan
  Phase header: name, "Week 1 of 4", path ribbon (new)
  This week (primary)
    Day rows; session → session page
    "Change day" (move or swap)
  The path (expandable phases)

Library
  Filter bar (sticky): Muscle · Equipment · Position
  Body map (collapses once a muscle is chosen)
  Good for today (new, hidden while filtering)
  Move cards → detail; Preview / Add

Progress
  1 Your consistency
  2 Last 8 weeks
  3 Muscle balance
  4 Movements progressed
  5 Recent sessions
  6 Your notes
  Share with coach (kept)

Settings (unchanged structure)
  Your safety · How it looks and sounds · Your data · For the coach
  + "Show the welcome again" (new)
```

## 2. Wireframes

### 2.1 Progress

```
ProgressScreen
  ConsistencyCard          (on sky, above the sheet)
  Sheet
    HeatStrip
    MuscleBalance
    ProgressedList
    RecentSessions
    NotesArchive
    ShareButton
```

**ConsistencyCard**

```
┌──────────────────────────────┐
│ This month                   │
│ 7            sessions        │  serif, display size
│ Three weeks in motion        │
│ "Two this week. That’s a     │
│  steady rhythm."             │
│ ☀☀☀☀☀☀☀                      │  existing Suns, smaller
│ 23 sessions altogether       │
└──────────────────────────────┘
```

- "Month" is the calendar month. All-time total stays underneath so the number never appears to reset to nothing.
- "Weeks in motion": consecutive weeks with at least one session, counting stopped ones. The current week never breaks it while it is still running. After a gap, show "Welcome back" and no zero.
- Keep `Suns` here. It is the most distinctive thing on the screen today.

**HeatStrip** (8 rows of 7; 4 rows until there is more than 4 weeks of history)

```
         M  T  W  T  F  S  S
Nov 30   ●  ·  ●  ·  ○  ·  ·
Dec 7    ●  ·  ●  ·  ●  ·  ·
Legend: ● Done   · Rest   ○ Open   ◐ Stopped to take care
```

- Reuse `DaySun` shapes at 20px so meaning never depends on color.
- Days before the first session, and future days, are blank.
- Past planned days come from the sessions' usual days plus moves. Past plan versions are not stored, so after a coach update older "Open" marks can be approximate. If the recommendation in 0.1 is taken one step further (no open marks in past weeks), this problem disappears.
- Tapping a day shows one line under the grid: "Mon, Dec 14: Breath and bridge".

**MuscleBalance**

```
[ Front | Back ]
   body map, 3 soft fill steps
Legend: ▢ Not yet  ▢ Some  ▢ A good share  ▢ Most
"Glutes: you’ve been giving this area attention. 18 sets."
> See as a list          → existing MuscleBars
```

- Reuse `BodyMap` with a `levels` prop. Levels are relative to the most-worked area: up to 1/3, up to 2/3, above.
- Data: existing `muscleBalance` over the last 28 days.
- Use a single-hue ramp of sky to hill green. Never coral, which the tokens reserve for effort.
- Do not list areas with no sets by default. The current "No sets yet for …" line reads as a to-do list; move it inside "See as a list".

**ProgressedList**

```
☀ Glute bridge                      Dec 14
  Glute bridge  →  <harder variation name>
  "A new version, on your terms."
```

- A step up gets a small sun and the line above. A step to easier is listed plainly: "Chose <name>". Listening to your body is never shown as going backwards.
- `progressions()` needs to return `from` as well as `to`.

**RecentSessions** (5, then "Show more")

```
┌──────────────────────────────┐
│ Mon, Dec 14 · 14 min      ⌄  │
│ Breath and bridge            │
│ (Good)  (Just right)         │  mood chip, rating chip
├ expanded ────────────────────┤
│ Glute bridge     2 sets of 10│
│ Bird dog         2 sets of 6 │
│ Note: "Back felt looser."    │
└──────────────────────────────┘
```

- Duration = finished minus started. A paused and resumed session can span hours, so hide duration when it is more than twice the estimate.

**NotesArchive**

```
[ Search your notes            ]
[ All | Easy | Just right | Hard ]
"Back felt looser."   Breath and bridge · Dec 14
```

- Search appears at 5 or more notes.
- "No notes match that." with a Clear button.

**Empty state:** the same five-section skeleton, in order. Each card has a faint static picture of its future self (hollow grid, pale body, two grey lines) plus one sentence. No shimmer, which reads as loading. Skeleton art is `aria-hidden`.

### 2.2 The path

Vertical, because four phases with real descriptions do not fit a horizontal row on a 375px screen.

```
PathSection
  PhaseNode × 4  (on a connecting line)
    marker: filled sun = done, half sun = here, ring = next, cloud = coming later
    header button: name · state · chevron
    here only: progress bar + "Week 2 of 4 · 5 sessions so far"
    expanded: focus, weeks, sessions per week, typical length,
              "What’s new next: …", sessions list (published only)
```

```
◓  Foundation            You’re here ⌄
│  ▓▓▓▓░░░░  Week 2 of 4
│  Breathing and gentle deep core, back, glutes and legs
│  4 weeks · 3 a week · about 15 minutes
│  Next: more range and single-side work
│
○  Build                 Coming later ⌄
│
○  Whole body            Coming later ⌄
│
○  Strong                Coming later ⌄
```

- The line fills softly up to the current position.
- After week 4: full bar, "Stay as long as you like."
- Keep the existing "Go back to …" and "Return to …" buttons inside the expanded phase.
- Session counts and lengths come from the plan data. Do not hard-code them.

**Compact form on Plan (top of screen)**

```
Foundation · Week 1 of 4
●━━○──○──○            → tap scrolls to The path
0 of 3 this week
```

### 2.3 Today

```
Good morning.                    [settings]
        (sky)
┌──────────────────────────────┐
│ How are you today?           │
│ [Good][Tired][Feels off]     │
│ Hinge and reach              │
│ Breath, hips and back        │
│ Part of Foundation, week 1   │  new
│ [ 15 minutes | 8 minutes ]   │
│ [          Start           ] │
│ Mo  Tu [We] Th  Fr  Sa  Su   │
└──────────────────────────────┘
```

- **Context line:** "Part of <phase>, week <n>". Past the suggested weeks: "Part of <phase>". In the last week, when a published phase follows: "Builds toward <next phase>".
- **Week strip:** each day is a button of at least 44 × 56px; today gets a filled pill plus a dot; tapping a day shows that day's session or "Rest" in one line beneath. At 320px use two-letter day names.
- **Start** stays the only dark, full-width button. On short phones confirm it is visible without scrolling.
- **After a session** (extends the current Finish flow):

```
1  "You showed up."  How did that feel?  Note (optional)  [Save]
2  "Saved."  summary line · one sun rises into your row
   any suggestion (as now)
   [Back to Today]   See your progress
```

  - The mood confirmation is a quiet line in step 1: "You checked in as Tired. Thanks for listening to yourself."
  - A stopped session keeps its own screen. No celebration, no sun animation.

### 2.4 Library

```
[Muscle ▾][Equipment ▾][Position ▾]     sticky
body map (full until a muscle is picked, then collapses to
          "Glutes ×  · Show body map" so results are on screen)

Good for today                            1–3 cards
All moves (18)
┌──────────────────────────────┐
│ [figure]  Glute bridge       │
│           Glutes, hamstrings │
│           Mat · about 3 min  │
│           (Gentle)           │
│ [Preview]      [Add to today]│
└──────────────────────────────┘
```

- **Level chip**, derived from the first phase that uses the move: Foundation → Gentle, Build → Foundational, Whole body or Strong → Progressing. No new data.
- **Time:** `estimateMinutes` on the exercise's usual dose.
- **Preview:** a sheet with the moving figure and three cues. Tapping the card body still opens the full page.
- **Add to today:** today the app can only add to a session *every week*. A true one-off needs a new field in the overlay (and in the backup schema). Until then label the button **"Add to a session"**. Show it only for checked, low-impact, non-high-core moves; otherwise "Your coach is still checking this one."
- **Good for today:** up to two addable moves from the current phase. Ones not already in today’s session come first, then areas with the fewest recent sets. (Foundation sessions hold every checked move, so these are often already in today’s; the card says so.) Tired: low core load only. Something feels off: hide the section. The choice is held while the app is open and never saved.
- **No results:** pale figure, "Nothing fits all of those together.", one button per filter ("Remove Band"), then "Clear all".

### 2.5 Plan

```
Foundation                     Week 1 of 4
path ribbon
┌ This week ───────────────────┐
│ ○ Mon  Breath and bridge  ⋯  │
│ ☁ Tue  Rest                  │
│ ◓ Wed  Hinge and reach    ⋯  │
└──────────────────────────────┘
The path
```

- Replace the large "Move" pill with a small "⋯" button labelled "Change day for <session>".
- The sheet lists the week's days. A day with a session offers **Swap**; a rest day offers **Move here**. Swapping is two moves, so no data change.
- Sessions stay within their week. If it leaves two sessions on back-to-back days, say so once, gently: "That’s two days in a row. Fine if you feel good."
- Offer "Back to the usual days" when anything has moved.

### 2.6 Wide screens (900px and up)

```
|          main column 520px          |  side column 320px   |
|  the current tab                    |  path ribbon         |
|                                     |  this month + 2 last |
```

- The side column never repeats the main one: on Progress it shows only the path, and on Plan only recent sessions.
- Below 900px it is not rendered at all. Player and Finish stay single column.
- The hills stay full bleed behind both columns. The tab bar stays centered.

### 2.7 First run

One sheet on first open, two short panels, always skippable:

1. **"Start where you are."** "Your plan begins with Foundation: breathing and gentle strength. There’s no deadline." Under it, the existing safety timing line from `safety/copy.ts`.
2. **"How you are shapes the day."** "Tired? You can do the 8-minute version. Something feels off? Rest is the plan." → [Let’s begin]

Store a `welcomeSeen` flag. Add it to the backup schema as optional so old backups still restore.

## 3. Copy

All safety wording stays in `src/safety/copy.ts`, unchanged and still awaiting professional review.

**Consistency line** (first match wins)

| Situation | Line |
|---|---|
| No sessions | "Your story starts with one session, whenever you’re ready." |
| Back after 14+ days | "Welcome back. Start as gently as you like." |
| First session ever | "You’ve begun. That’s often the hardest part." |
| Last session stopped | "You listened to your body. That counts." |
| Week is full | "A full week. Rest is part of it too." |
| Mostly short or tired | "Short sessions on tired days still add up." |
| 2+ this week | "A steady rhythm this week." |
| Otherwise | "Every session is one you gave yourself." |

**Empty states**

| Section | Copy |
|---|---|
| Consistency | "Your sessions will gather here, one sun at a time." |
| Calendar | "Your weeks will fill in here. Rest days belong on it too." |
| Muscle balance | "Areas you work will appear here." |
| Progressed | "When a movement gets a new version, the moment will be marked here." |
| Recent sessions | "Each session will be here, with how you felt and what you did." |
| Notes | "A few words after a session can help you notice change." |

**Muscle balance:** "You’ve been giving this area attention." / none yet: "No sets here in the last 4 weeks."

**Celebration**

| Moment | Copy |
|---|---|
| Finish | "You showed up." (keep) |
| Short version | "The short one counts just as much." |
| Saved | "That’s 7 sessions done." (keep) |
| Week complete | "Your week is full. Enjoy the rest." |
| New variation | "Ready for something new, and you chose it." |
| Phase open | "<Name> is open to you" (keep) |

## 4. Order of work

Effort is relative.

| # | Ship | Why first | Effort | New data? |
|---|---|---|---|---|
| 1 | Progress: consistency card, 8-week strip, skeletons | Biggest gap, uses existing logs | M | No |
| 2 | Progress: recent sessions with mood, duration, notes; notes search | Mostly reshaping `History` | S | No |
| 3 | The path + compact ribbon on Plan | Long-term motivation | M | No |
| 4 | Today context line and week strip; Finish mood line and sun | Seen every day | S | No |
| 5 | Muscle balance on the body map; progressed before → after | Reuses `BodyMap` | M | No |
| 6 | Library cards, collapsing map, Preview, empty results | Fixes the hidden results | M | No |
| 7 | Plan: change day and swap | Small refinement | S | No |
| 8 | Wide-screen side column | Phone is the main target | S | No |
| 9 | First-run sheet, Good for today, one-off "Add to today" | Need storage changes | M | Yes |

If only one thing from the Library section matters soon, do the collapsing map (a few lines) alongside step 1.

## 5. Accessibility and edge cases

**Low energy and pain**

- Start stays one tap from opening the app. Nothing new is inserted before it, apart from the first-run sheet once.
- No new notifications, badges or prompts. Keep "at most one notice" on Today.
- "Something feels off" hides recommendations and never leads to a lower-intensity workout.
- Never compare this month with last month. A recovery week should not look like a decline.
- Suggestions remain offers. Declining has equal visual dignity.

**Screen readers and input**

- Heat strip: a real table with row headers (week) and a text state per day, plus one summary sentence. Arrow keys move between days.
- Body map levels: the text list carries the same information. Fill steps also differ in outline, and need checking in the evening theme.
- Path nodes: `button` with `aria-expanded`; current phase has `aria-current="step"`.
- Targets at least 44px. Text survives 200% zoom; chips wrap rather than truncate.

**Motion, sound, touch**

- Every new animation needs both `[data-motion='reduced']` and `prefers-reduced-motion` handling, as `finish.css` does.
- `navigator.vibrate` does not exist in iOS Safari, so the haptics switch is already hidden there. Never make a buzz the only feedback.
- Celebrations play the existing soft end cue once, and respect the Sound switch.

**Data edge cases**

- Restored backups or a new phone: history arrives without a first-run flag; do not show the welcome if any logs exist.
- Going back to a phase restarts its week count. Say "Week 1 of 4 again. No rush."
- A session where everything was skipped is currently saved as done. Consider not counting logs with no finished sets.
- Extra sessions in a week count toward totals and show as Done on their day.
- Retired exercises keep the "A retired exercise" label and are left out of muscle balance.
- Week and month boundaries use local calendar dates (`domain/dates.ts`).
- Phone clearing site data erases everything, so keep the monthly backup reminder.

**Testing**

`e2e/run.ts` finds controls by their visible names ("Start", "Easier", "You showed up.", "Pick up where you left off"). Keep those, or update the script with the change.
