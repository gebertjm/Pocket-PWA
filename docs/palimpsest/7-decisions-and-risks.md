# G. Decisions and risks

*Recommended* means I would do it unless told otherwise. Only section 1 is
decided.

## 1. Decisions needed before stage 1

**Decided 2026-12-25:** the owner accepted the recommended answer to all four.

| # | Question | Recommended (accepted) | Alternative | Cost of changing later |
|---|---|---|---|---|
| **D1** | Is the drafting system right: shaped plates, a tray of three, any open doorway? | Yes; test it in stage 1 | One-cell rooms, which are simpler and look more alike | High after stage 2 |
| **D4** | Where are saves kept? | `localStorage`, as in the other games, within 300 KB | IndexedDB, as `ARCHITECTURE.md` says: more room, more code, less certain when the app is suspended | Medium |
| **D5** | How do you get into a fourth game? | Make the Play tab a list of games | A strip that scrolls sideways, which hides games | Low |
| **D6** | Where does unfinished work live? | Merged to `main` behind a Preview switch, off by default | One long branch until the slice is done; no effect on the app, but hard merges and no testing on your phone | Medium |

## 2. Decisions that can wait

| # | Question | Needed by | Recommended |
|---|---|---|---|
| D2 | Art direction: pencil and ink, blueprint in the dark theme, drawn as SVG | 2.1 | **Decided 2026-12-25: yes.** The owner approved the Vestibule in 1.29.0 |
| D3 | The title, the Institute's name and the draft names | 2.1 | **Decided 2026-12-25: keep them all.** The names are in the spoiler file |
| D7 | Can you test without spoiling it for yourself? | 2.3 | Leave the spoiler file closed, and ask one other person to play at gate 2 |
| D8 | Three sheets, or stop at two? | Gate 3 | Decide after the slice |
| D9 | Floors | 8.1 | **Decided: none** (1.45.0). They would take the space of another sheet and add no new kind of choice |
| D10 | Help for stuck players | 4.3 | An optional letter, off by default (done in 1.38.0) |
| D11 | An easier setting (more coherence) | Gate 3 | Not in the slice; the budget matters less than knowledge |
| D12 | Sound | Gate 3 | Not in the slice |
| D13 | Where do Act I's other rooms go? | 6.1 | A second ground, opened by the first story's end (1.42.0). The first is full, and its story depends on it |
| D14 | How large may the game's files be? | 6.1 | 500 KB, up from the slice's 400 (1.42.0). Both grounds come to about 400 KB; an update downloads only what changed |
| D15 | What gives control over the cabinet? | 6.3 | Two more tools, a stamp that withdraws two plates and a card index that shows the next three, and two tools at a time once the second story is told (1.43.0) |
| D16 | How do two sheets work together? | 7.1 | Shared coherence and slips, a cabinet each, 24 to start; pipes and hollows come up, nothing goes down; 1941's Passages carry nothing there (1.44.0). The paper test is in [9-act-two.md](9-act-two.md) |
| D17 | How is the 1937 sheet reached? | 7.2 | A third ground of two sheets, opened by the second story's end. The first two are as they were (1.44.0) |
| D18 | Old doorways that show through | 7.1 | Left out: a third thing to look for on a small screen, and not needed |
| D19 | The size limit, for stage 8 | 8.1 | 600 KB (1.45.0); the files come to about 590. Loading a ground's files only when it is found would have broken playing offline |
| D20 | What does the sheet of 1924 add? | 8.2 | Chimneys, which warm what stands over them, and the condition cold. A fourth ground of two sheets, opened by the third story's end (1.45.0) |
| D21 | What is the last ground? | 8.3 | One sheet where nothing ever stood: no wrong places, and a list of what seven people would like (1.45.0). See [10-act-three.md](10-act-three.md) |
| D22 | Can a lay be undone? | 8.3 | On the last ground only, for ◇1. Elsewhere what was learned makes up for a bad expedition; there, only luck would |
| D23 | What happens after the end? | 8.4 | Everything stays open, and the last sheet can be drawn and signed again. No endless modes |
| D24 | An epilogue? | E1, on paper, now. The rest after the owner has played | **All of it asked for and done** (25 December 2026; built in 1.46.0 and 1.47.0 behind a Preview switch, released in 1.48.0 without one). The size limit went to 700 KB, and the files come to just under it. See [11-epilogue.md](11-epilogue.md), which has no spoilers |
| D25 | A second way through, the other way round? | B1 and B2, on paper. Nothing built until the owner has played the first game | **B1 and B2 asked for and done** (25 December 2026), **and then B3**, its first building, behind a Preview switch that does nothing before the first ending (26 December 2026, 1.49.0). The size limit went to 800 KB. **B4 was asked for before B3 had been played,** so it was built: the other three buildings in 1.50.0, and the end in 1.51.0, out of Preview. The size limit went to 820 KB. See [12-bare-ground.md](12-bare-ground.md), which has no spoilers |

## 3. Where I departed from the brief

| The brief suggested | I recommend | Why |
|---|---|---|
| Four interacting periods | Three drafted sheets, two at a time; the Present is the hub | Four plans don't fit a phone or a player's head |
| Weighing stamina, stability, power and tokens | Two currencies: coherence and slips | Steps tax thinking; power works better as a condition |
| Multiple floors | Left out for now | They use the same screen space as periods |
| 50 to 70 rooms, 20 to 40 hours | A ceiling, not a goal | Content is the main cost, and filler would show |
| Rarity | One copy of each special room, and tools to find it | Rarity alone is only bad luck |

## 4. Gameplay risks

| Risk | Likelihood | Sign | Response |
|---|---|---|---|
| Drafting is a chore, not a pleasure | **Unknown; the biggest risk** | The owner doesn't start a sixth expedition | Gate 1 exists for this. Change the rules or stop |
| New players find conditions confusing | Medium | Rooms laid that never work | Say why in words before each lay; add one condition at a time |
| Nobody notices ink | Medium | Testers never mention it | The guarantee; stronger contrast; a document that comments on it |
| Once the plan is known, there's nothing left | Medium | Expeditions become a formula | Accept it in the slice, which has an ending. Later acts have new sheets |
| Repeated rooms grow dull | High in a long game | Testers skip scenes | Mark read rooms; vary small contents; keep walking instant |
| Two sheets confuse more than they deepen | **Unknown** | Players forget which sheet they are on, or can't say what will carry | The two questions in 9-act-two.md. If so, 1937 becomes a ground with one sheet |
| Clues seem arbitrary | Medium | "How was I meant to know?" | Two sources for each; watch a new player |
| Too much like Blue Prince | Low to medium | Testers say so | No door-by-door choice of three, no steps, no day; a different setting, look and long goal |

## 5. Technical risks

| Risk | Response |
|---|---|
| Updates grow heavy with art | A cap, 400 KB for the slice 500 KB from 1.42.0 600 KB from 1.45.0 700 KB from 1.46.0 800 KB from 1.49.0 and 820 KB since 1.51.0; since 1.40.0 an update downloads only the files that changed |
| CI passes its time limit | Split the browser tests in stage 1.0 |
| A content change breaks an expedition in progress | Bring it up to date or close it kindly; evidence is always kept |
| The rules grow special cases | One registry of special functions; review it at each gate |
| The answer is readable in the source | Accept it, with a warning in the file |

## 6. How far to trust the numbers

The paper model was a throwaway script. It covered drafting, conditions, the
tray, slips, pins and true places. It had no documents, puzzles or people.

- Each figure comes from 120 to 200 seeded expeditions (900 for the ink
  figures). Treat differences under about 10 points as noise. That includes
  the two best tray rules, and shaped against one-cell rooms.
- The "skilled" bot looks two lays ahead. A good player will plan further, and
  a new one much less.
- The "careless" bot ignores conditions entirely, so real beginners should do
  better than its 0 to 3%.
- A result such as "72% powered the Laboratory" says the rules allow skill. It
  doesn't say anyone will enjoy it.

## 7. Assumptions

1. One owner, who also plays. No accounts, no analytics.
2. English only.
3. Portrait phones first; a tablet or computer gets the same layout, centred.
4. No new outside services or dependencies.
5. All text and art are original and made for this game.
6. The slice is worth finishing even if nothing follows it.
