# Dice & Dominate

> **Roll it. Do it. Own it.**
> A multiplayer mobile game that turns household chores into a live territory battle.

**12 AM Club Hackathon** | Theme: **Turn a chore into a game**

---

## Table of contents

1. [Abstract](#1-abstract)
2. [The problem](#2-the-problem)
3. [The solution](#3-the-solution)
4. [Core game loop](#4-core-game-loop)
5. [Rules (official)](#5-rules-official)
6. [Scoring system](#6-scoring-system)
7. [Tile state machine](#7-tile-state-machine)
8. [AI photo verification](#8-ai-photo-verification)
9. [Tech architecture](#9-tech-architecture)
10. [Firebase data model](#10-firebase-data-model)
11. [Critical engineering decisions](#11-critical-engineering-decisions)
12. [Screens and UX](#12-screens-and-ux)
13. [Team roles](#13-team-roles)
14. [Build timeline](#14-build-timeline)
15. [Demo script](#15-demo-script-3-minutes)
16. [Pitch outline](#16-pitch-outline)
17. [Judge Q&A prep](#17-judge-qa-prep)
18. [Risks and fallbacks](#18-risks-and-fallbacks)
19. [Roadmap](#19-roadmap)
20. [Copy-paste AI build prompts](#20-copy-paste-ai-build-prompts)
21. [Final checklist](#21-final-checklist)

---

## 1. Abstract

Household chores often go undone because they are dull and unevenly shared. **Dice & Dominate** is a multiplayer mobile game that turns your home into a map of tiles, where each tile is a chore such as washing the dishes, taking out the bin or folding laundry.

Players **roll a die** to get their chores, and the same person can't get the same chore twice in a day. To claim a tile, a player completes the chore and uploads a photo, which **AI checks** before the tile turns their colour. Unfinished chores can be **stolen** by other players for bonus points. A **live map and leaderboard** show who controls the most territory, and the **weekly winner** earns a reward the household chooses.

By making effort visible and competitive, Dice & Dominate turns "whose turn is it?" into a race everyone can see.

---

## 2. The problem

| Pain point | What happens at home |
|---|---|
| Chores are boring | They get delayed, skipped or done badly. |
| Chores are unevenly shared | One person ends up doing most of the work and resentment builds. |
| Effort is invisible | Nobody sees who did what, so arguments start ("I always do the dishes!"). |
| Choosing chores is political | The easy jobs get grabbed and the worst ones are left behind. |

**Core insight:** the argument is rarely about the chore itself. It is about **fairness** and **recognition**. Dice & Dominate fixes both.

---

## 3. The solution

| Mechanic | Problem it solves |
|---|---|
| **Dice roll** | Removes arguing and bias. Chance decides, not the loudest person. |
| **No repeat chore per day** | Forces rotation, so nobody gets stuck with the bin every time. |
| **AI photo check** | Proof that the chore is actually done. No fake ticks. |
| **Tile turns your colour** | Effort becomes visible to the whole house. |
| **Stealing** | Creates urgency. Delay and someone else takes your points. |
| **Weekly reward** | A real-world prize the household agrees on keeps people playing. |

### What makes it rare

- It is a **board game, not a to-do list.** Dice, territory and stealing come from games like Ludo, Monopoly and Risk that every Indian household already knows.
- **Randomness creates fairness.** Most chore apps assign tasks manually. We let the die decide and guard it with rotation rules.
- **Real-world proof.** AI vision makes the game honest, which no tick-box app can do.

---

## 4. Core game loop

```
 JOIN ROOM ──► ROLL DIE ──► GET CHORE ──► DO CHORE ──► UPLOAD PHOTO
                  ▲                                       │
                  │                                       ▼
          NEXT PLAYER'S TURN ◄── TILE TURNS YOUR ◄── AI APPROVES
                                  COLOUR + SCORE
                                       │
             Deadline missed? ──► TILE BECOMES STEALABLE ──► Others can steal
```

**Session flow (one day):**

1. Players join a room with a **6-character code** and a **nickname**.
2. Each player gets a **colour** (Red, Blue, Green, Yellow, Purple, Orange).
3. Turn order is set when the room starts (join order, or a starting roll).
4. Players take turns rolling. Each roll assigns one open tile.
5. Players do their chore in real life, take a photo and submit it.
6. AI approves and the tile is claimed. AI rejects and the player can retry.
7. At the **daily reset** all tiles return to open. Weekly scores carry over.

---

## 5. Rules (official)

### 5.1 The map

- The map has **6 tiles**, numbered **1 to 6**, one per die face.
- Each tile holds **one chore**. The household can edit chore names in settings.

| Die | Chore | Effort level |
|---|---|---|
| 1 | Wash the dishes | High |
| 2 | Take out the bin | Low |
| 3 | Fold the laundry | Medium |
| 4 | Sweep the floor | Medium |
| 5 | Clear the table | Low |
| 6 | Make the bed | Low |

### 5.2 Dice rules

1. **No repeats:** you can't get a chore you have already had **that day**. Roll again.
2. **Taken tiles:** if the tile is already assigned or claimed, roll again.
3. **No open tiles:** if no tile is available to you, your turn passes.
4. **One active chore:** a player can hold only one unfinished chore at a time. This stops hoarding.

### 5.3 Deadline and stealing

1. Each assigned chore has a **deadline** (default **30 minutes**, changeable in settings).
2. When the deadline passes, the tile becomes **stealable** and flashes on the map.
3. Any other player can steal it, **except** a player who has already had that chore today.
4. The stealer must complete the chore and pass the AI check to claim it.
5. A successful steal earns **bonus points**. The original player gets a **small penalty**.

### 5.4 Reset and seasons

- **Tiles reset daily** at a fixed time (default midnight, fitting for the 12 AM Club).
- The **weekly leaderboard** keeps scores. The week's winner gets the household reward (for example, picks the Sunday movie or skips one chore next week).

### 5.5 Edge cases (decided in advance)

| Situation | Ruling |
|---|---|
| Two players roll the same tile at the same moment | A server transaction decides. The first write wins and the other player rolls again automatically. |
| AI rejects the photo | The player can resubmit until the deadline. After 3 rejections the house can vote to override. |
| A player leaves mid-game | Their active chore becomes stealable immediately. |
| Only one player in the room | Solo mode: no stealing, beat your personal best score. |
| A player is away all day | No penalty for not playing. They just score nothing that day. |

---

## 6. Scoring system

Points reward **effort**, not just speed, so the hard chores are worth fighting for.

| Event | Points |
|---|---|
| Claim a Low effort tile | **+10** |
| Claim a Medium effort tile | **+15** |
| Claim a High effort tile | **+20** |
| Finished in under half the deadline (speed bonus) | **+5** |
| Successful steal | **Tile value + 50%** |
| Your chore was stolen | **-5** |
| Most tiles owned at daily reset ("Daily Dominator") | **+10** |
| Played every day this week (streak) | **+25** at week end |

**Weekly score** = sum of daily points. Ties are broken by the most High effort tiles claimed.

### Fairness meter (optional but powerful in the pitch)

Show each player's **share of total effort** this week as a bar. Because of the dice and the no-repeat rule, the bars should stay roughly level over time. This is visible proof to judges that the game makes chores fairer.

---

## 7. Tile state machine

Every tile is always in exactly one state. This keeps both phones in sync and makes the logic easy to test.

```
             daily reset
   ┌──────────────────────────────────────────┐
   ▼                                          │
 OPEN ──roll──► ASSIGNED ──photo──► PENDING_REVIEW ──AI approves──► CLAIMED
                  │   ▲                   │
                  │   └──AI rejects───────┘
                  │
            deadline passes
                  ▼
              STEALABLE ──steal──► ASSIGNED (to the new player)
```

| State | Map colour | Who can act |
|---|---|---|
| `OPEN` | Grey | Anyone rolling |
| `ASSIGNED` | Player colour, outlined, timer visible | The assignee |
| `PENDING_REVIEW` | Player colour, pulsing | Nobody (waiting for AI) |
| `CLAIMED` | Player colour, solid with a flag | Nobody until reset |
| `STEALABLE` | Flashing red border | Any eligible player except the assignee |

---

## 8. AI photo verification

**Model:** Gemini Flash through **Firebase AI Logic**, called from the Android app.

### 8.1 How it works

1. The player takes a photo with the **in-app camera** (gallery upload is turned off to prevent old photos).
2. The app compresses the image (max 1024 px, JPEG) and sends it with the chore name to Gemini.
3. Gemini returns **structured JSON**.
4. If `approved` is true and `confidence` is at least **0.7**, the tile is claimed.
5. The reason is shown to the player either way, so a rejection feels fair and funny, not random.

### 8.2 Verification prompt (system instruction)

```text
You are the referee of a household chore game called Dice & Dominate.
You will receive ONE photo and the name of ONE chore.
Decide whether the photo shows that chore has been completed.

Reply with JSON only, in exactly this shape:
{
  "approved": true or false,
  "confidence": a number from 0.0 to 1.0,
  "reason": "one short, friendly, game-style sentence (max 20 words)"
}

Guidelines per chore:
- Wash the dishes: clean dishes on a rack or shelf, empty or clean sink.
- Take out the bin: empty bin, fresh liner, or bag placed outside.
- Fold the laundry: neatly folded clothes in a stack or drawer.
- Sweep the floor: clear, clean floor with no visible dirt or clutter.
- Clear the table: empty or wiped table surface.
- Make the bed: sheets straightened, pillows arranged, blanket laid flat.

Rules:
- If the photo does not show the chore at all, approved = false.
- If the photo looks like a screenshot, a photo of a screen, or a stock image,
  approved = false and say so.
- Be fair but strict. Partly done chores are not approved.
- Never be rude to the player.
```

### 8.3 Anti-cheat layers

| Layer | MVP | Later |
|---|---|---|
| In-app camera only, no gallery | Yes | Yes |
| AI checks chore matches the photo | Yes | Yes |
| Screenshot or screen-photo detection in the prompt | Yes | Yes |
| Before and after photo comparison | No | Yes |
| Random "proof pose" (for example, a thumbs up in the frame) | No | Yes |
| House vote to override a wrong AI decision | Yes | Yes |

### 8.4 Privacy

- Photos are stored only until the **daily reset**, then deleted.
- Only players in the same room can see photos.
- This answers the "photos of my home" question judges often ask.

---

## 9. Tech architecture

| Layer | Choice | Why |
|---|---|---|
| App | **Android Studio**, Kotlin + Jetpack Compose | Native, fast animations, camera access |
| Auth | Firebase **Anonymous Auth** | No signup. Join with a code and a nickname. |
| Live sync | **Cloud Firestore** with snapshot listeners | The map updates on every phone instantly |
| Photos | **Cloud Storage for Firebase** | Simple upload, auto-delete at reset |
| AI | **Gemini Flash via Firebase AI Logic** | Multimodal photo check from the app, no custom backend |
| Camera | CameraX | Reliable in-app camera, blocks gallery uploads |

```
 ┌──────────────┐     snapshot listeners     ┌────────────────────┐
 │  Phone A     │ ◄────────────────────────► │                    │
 │  (Compose UI)│                            │  Cloud Firestore   │
 └──────┬───────┘                            │  rooms / tiles /   │
        │ photo                              │  players / events  │
        ▼                                    └────────────────────┘
 ┌──────────────┐   image + chore name       ┌────────────────────┐
 │ Cloud Storage│ ─────────────────────────► │  Gemini Flash      │
 └──────────────┘                            │ (Firebase AI Logic)│
                                             └─────────┬──────────┘
 ┌──────────────┐     snapshot listeners               │ JSON verdict
 │  Phone B     │ ◄────────── tile turns colour ◄──────┘
 └──────────────┘
```

---

## 10. Firebase data model

```
rooms/{roomCode}
  hostUid:          string
  status:           "lobby" | "playing"
  dayKey:           "2026-12-14"          // used for the daily reset
  turnOrder:        [uid, uid, ...]
  currentTurn:      number                 // index into turnOrder
  settings: {
    deadlineMinutes: 30,
    stealBonusPct:   50,
    weeklyReward:    "Pick the Sunday movie"
  }

rooms/{roomCode}/players/{uid}
  nickname:         string
  color:            "#E53935"
  choresToday:      [1, 4]                 // tile numbers already had today
  activeTile:       number | null
  dailyScore:       number
  weeklyScore:      number
  streakDays:       number

rooms/{roomCode}/tiles/{1..6}
  chore:            "Wash the dishes"
  effort:           "low" | "medium" | "high"
  state:            "OPEN" | "ASSIGNED" | "PENDING_REVIEW" | "CLAIMED" | "STEALABLE"
  assigneeUid:      string | null
  ownerUid:         string | null
  assignedAt:       timestamp
  deadline:         timestamp
  photoUrl:         string | null
  aiVerdict:        { approved, confidence, reason } | null
  rejectCount:      number

rooms/{roomCode}/events/{autoId}           // feeds the live activity log
  type:             "roll" | "claim" | "reject" | "steal" | "reset"
  uid:              string
  tile:             number
  at:               timestamp
```

---

## 11. Critical engineering decisions

These are the details that separate a winning build from a buggy demo.

1. **Smart roll, real animation.** "Roll again" in a loop can spin forever. Instead, the app works out the list of tiles you're allowed, picks one at random, then plays the die animation so it lands on that number. It is still fair and random, and it never gets stuck.
2. **Transactions for every roll and steal.** Use a Firestore `runTransaction` so two phones can never grab the same tile. This is the bug most likely to break a two-phone demo.
3. **Deadlines without a server.** When any phone reads a tile whose deadline has passed, it moves the tile to `STEALABLE` inside a transaction. No Cloud Functions needed for the hackathon.
4. **Daily reset without a server.** On app open, compare the room's `dayKey` with today's date. If different, the first phone to notice resets the tiles in one transaction.
5. **Offline-safe demo mode.** A hidden toggle returns a pre-written "approved" verdict, so slow Wi-Fi at the venue can't kill the demo.
6. **Image compression.** Resize to about 1024 px before upload. That makes the AI check fast enough to feel live on stage.

---

## 12. Screens and UX

| # | Screen | Key elements |
|---|---|---|
| 1 | **Home** | Create room, join room (code + nickname) |
| 2 | **Lobby** | Room code in big text, QR code, player list with colours, Start button |
| 3 | **Map** | 2 × 3 tile grid, owner colours, timers, whose turn it is, live activity feed |
| 4 | **Roll** | 3D or animated die, haptic buzz, chore card revealed with effort level |
| 5 | **Chore card** | Chore name, countdown timer, "Take proof photo" button |
| 6 | **Camera** | In-app camera, retake option, submit |
| 7 | **Verdict** | AI reason, approve (tile fills with colour + confetti) or reject (retry) |
| 8 | **Steal alert** | Push-style banner: "Tile 1 is up for grabs! Steal it?" |
| 9 | **Leaderboard** | Daily and weekly ranking, fairness meter, weekly reward |
| 10 | **Settings** | Edit chores, deadline, steal bonus, weekly reward |

### Game feel checklist

- Die roll with haptic feedback and a sound.
- Tile "paint fill" animation when claimed.
- Flashing red border and a siren sound on stealable tiles.
- Confetti and a crown for the Daily Dominator.
- Playful AI lines ("Those dishes are sparkling. Tile 1 is yours!").

---

## 13. Team roles

| Role | Owns | Deliverable |
|---|---|---|
| **Android lead** | Compose UI, navigation, die animation, camera | Smooth app flow on two phones |
| **Firebase lead** | Data model, transactions, live listeners, reset logic | No sync bugs in the two-phone demo |
| **AI lead** | Gemini prompt, JSON parsing, confidence threshold, demo mode | Fast, reliable verdicts |
| **Design + pitch lead** | Colours, icons, tile art, slides, demo script, backup video | A 3 minute pitch that runs on time |

If the team is smaller, merge Firebase + AI and Design + pitch.

---

## 14. Build timeline

Shown as a share of total hackathon time. For a 24 hour event, 10% is about 2.5 hours.

| Phase | Time | Goal | Done when |
|---|---|---|---|
| Setup | 0 to 10% | Firebase project, Android project, Gemini access, repo, roles | App opens and connects to Firestore |
| Core | 10 to 45% | Join room, map, roll with transaction, tile states sync | Two phones see the same roll live |
| AI | 45 to 60% | Camera, upload, Gemini verdict, claim tile | Real photo turns a tile your colour |
| Game rules | 60 to 75% | Deadline, stealing, scoring, daily reset, leaderboard | Full rules playable |
| Polish | 75 to 88% | Animations, sounds, haptics, demo mode | Looks great on stage |
| Freeze | 88 to 100% | Bug fixes only, rehearse 3 times, record backup video | Pitch runs under time twice in a row |

**Golden rule:** after the freeze, no new features. Only fixes.

---

## 15. Demo script (3 minutes)

| Time | Say / do |
|---|---|
| 0:00 to 0:20 | **Hook:** "In every home, there's one question that starts a fight: whose turn is it?" |
| 0:20 to 0:45 | **Problem:** chores are boring, unevenly shared and invisible. |
| 0:45 to 2:05 | **Live demo with two phones mirrored on the projector:** both join with a code. Phone A rolls a 5 (Clear the table). Clear a real table on stage, take the photo, AI approves and the tile turns red on **both** phones. Phone B rolls, lets the timer run out, and Phone A steals it for bonus points. Show the leaderboard. |
| 2:05 to 2:30 | **How it works:** dice + no-repeat rule for fairness, Gemini Flash for proof, Firebase for live sync. |
| 2:30 to 3:00 | **Impact and next steps:** families, hostels, flatmates. Close with: "Dice & Dominate. Roll it. Do it. Own it." |

**Stage props:** a small table with a few cups and papers to clear, so the AI check happens live.

---

## 16. Pitch outline

| Slide | Title | Content |
|---|---|---|
| 1 | Hook | "Whose turn is it?" plus a photo of a messy shared kitchen |
| 2 | Problem | Dull, uneven, invisible chores, and the arguments they cause |
| 3 | Solution | Dice & Dominate in one sentence, plus the map screenshot |
| 4 | Live demo | Cue the two-phone demo |
| 5 | How it works | Dice fairness, AI proof, live territory map |
| 6 | Why it's different | A board game, not a to-do list. Randomness for fairness. Real proof. |
| 7 | What's next | Custom maps, hostel leagues, smart home triggers |
| 8 | Team | Names, roles, and the tagline |

---

## 17. Judge Q&A prep

| Question | Answer |
|---|---|
| **Can't people cheat with old photos?** | Uploads use the in-app camera only, so gallery photos are blocked. The AI also rejects screenshots and photos of screens, and the house can vote to overturn a decision. |
| **What if the AI is wrong?** | Every verdict comes with a reason, the player can retry, and after three rejections the household can override. The AI is a referee, not a dictator. |
| **Is it fair if the die is random?** | Over a week, the dice plus the no-repeat rule spread chores evenly. The fairness meter shows this live. |
| **Why would anyone keep playing?** | Stealing creates daily tension, streaks reward consistency, and the weekly reward is something the family actually wants. |
| **What about privacy of home photos?** | Photos are visible only to the room and are deleted at every daily reset. |
| **Why Android and not cross-platform?** | For a hackathon, native Android with Firebase gave us the fastest camera and live sync. Firebase also supports iOS, so it is the next step. |
| **How does it make money?** | Free for households. A premium tier adds custom maps, more players and seasons. Hostels and co-living spaces can pay for a group version. |
| **Why only 6 tiles?** | It matches one die, keeps the game simple to learn, and fits the daily chores of most homes. More tiles come with a second die later. |

---

## 18. Risks and fallbacks

| Risk | Fallback |
|---|---|
| Venue Wi-Fi is slow | Phone hotspot plus demo mode with a pre-written AI verdict |
| Gemini takes too long or errors | 8 second timeout, then demo verdict and a retry button |
| Two phones fall out of sync | Firestore transactions, plus a manual refresh button |
| App crashes on stage | Backup demo video ready on the laptop |
| AI rejects the live photo | Rehearse with the exact props, and keep house override ready |

---

## 19. Roadmap

- **Custom house maps:** draw your real floor plan and place chores in rooms.
- **Zone control:** own every tile in a room for a bonus, like the board game Risk.
- **Two dice mode:** 12 tiles for bigger homes and hostels.
- **Hostel and flatmate leagues:** floors compete against each other.
- **Before and after photo checks** for stronger anti-cheat.
- **iOS version** using the same Firebase backend.
- **Smart home triggers:** for example, the washing machine finishing unlocks the laundry tile.

---

## 20. Copy-paste AI build prompts

Use these in Gemini in Android Studio, ChatGPT, Claude or Cursor. Replace anything in `[BRACKETS]` first.

### Prompt 1: Project setup

```text
I am building an Android app called "Dice & Dominate" in Android Studio
using Kotlin and Jetpack Compose. It is a multiplayer chore game.

Set up the project with:
- Firebase Anonymous Auth, Cloud Firestore, Cloud Storage
- Firebase AI Logic with the Gemini Flash model
- CameraX for an in-app camera
- Navigation Compose with these screens: Home, Lobby, Map, Roll,
  ChoreCard, Camera, Verdict, Leaderboard, Settings
- MVVM architecture with a repository layer for Firestore

Give me the exact Gradle dependencies, the google-services setup
steps, the package structure, and starter code for MainActivity
and the navigation graph.
```

### Prompt 2: Rooms and live sync

```text
In my Dice & Dominate Android app (Kotlin, Compose, Firestore),
implement rooms:
- Create room: generate a 6-character code, create rooms/{code}
  with hostUid, status "lobby", dayKey (today as yyyy-MM-dd),
  turnOrder, currentTurn, and settings (deadlineMinutes 30,
  stealBonusPct 50, weeklyReward).
- Create 6 tile documents rooms/{code}/tiles/1..6 with chore,
  effort, and state "OPEN".
- Join room: enter code + nickname, assign a free colour from
  [Red, Blue, Green, Yellow, Purple, Orange], add to turnOrder.
- Lobby screen: big room code, QR code, live player list using
  snapshot listeners, Start button for the host.
Give full Kotlin code for the repository, ViewModel and screens.
```

### Prompt 3: Smart dice roll with transaction

```text
Implement the dice roll for Dice & Dominate in Kotlin with Firestore.

Rules:
- A player may roll only on their turn and only if they have no
  active chore.
- Eligible tiles = tiles in state OPEN whose number is NOT in the
  player's choresToday list.
- If there are no eligible tiles, pass the turn to the next player.
- Otherwise pick one eligible tile at random.

Do this inside a Firestore runTransaction so two phones can never
claim the same tile. In the transaction: set the tile to ASSIGNED
with assigneeUid, assignedAt, deadline (now + deadlineMinutes),
add the tile number to choresToday, set activeTile, advance
currentTurn, and write a "roll" event.

Then, in Compose, play a die animation (about 1.2 seconds of
random faces with haptic feedback) that lands on the chosen number
before revealing the chore card.
```

### Prompt 4: Camera and Gemini verification

```text
In my Dice & Dominate Android app, implement photo proof:
1. CameraX screen with capture and retake. No gallery access.
2. Compress the photo to max 1024 px JPEG.
3. Upload to Cloud Storage at rooms/{code}/photos/{tile}_{uid}.jpg
   and set the tile state to PENDING_REVIEW.
4. Call Gemini Flash through Firebase AI Logic with the image,
   the chore name, and this system instruction:
   [PASTE THE VERIFICATION PROMPT FROM SECTION 8.2]
   Request JSON output and parse it into
   data class Verdict(val approved: Boolean, val confidence: Double,
   val reason: String).
5. If approved and confidence >= 0.7: in a transaction set the tile
   to CLAIMED, ownerUid = uid, add points by effort
   (low 10, medium 15, high 20, +5 if done in under half the
   deadline), clear activeTile, write a "claim" event.
6. Otherwise: set state back to ASSIGNED, increase rejectCount,
   show the reason, and allow retry.
7. Add an 8 second timeout and a hidden "demo mode" setting that
   returns an approved verdict without calling the API.
```

### Prompt 5: Deadlines, stealing and daily reset

```text
Add these rules to Dice & Dominate (Kotlin, Firestore, no Cloud
Functions):

Deadlines: whenever the map loads or a tile updates, if a tile is
ASSIGNED and now > deadline, move it to STEALABLE in a transaction.

Stealing: any player who is not the assignee, has no active chore,
and does NOT have this tile in choresToday can tap "Steal". In a
transaction: subtract 5 points from the original assignee, assign
the tile to the stealer with a new deadline, add it to their
choresToday, and mark it as a steal so the claim pays tile value
+ 50%.

Daily reset: when the app opens, if rooms/{code}.dayKey is not
today, in one transaction reset all tiles to OPEN, clear
choresToday and activeTile for all players, give +10 to the player
who owned the most tiles, delete yesterday's photos, and update
dayKey.

Show flashing red borders on STEALABLE tiles and a banner
"Tile X is up for grabs!".
```

### Prompt 6: Map, leaderboard and game feel

```text
Build the Map and Leaderboard screens for Dice & Dominate in
Jetpack Compose.

Map: a 2 x 3 grid of tiles. Each tile shows its number, chore,
effort icon and state:
- OPEN grey, ASSIGNED outlined in player colour with a countdown,
  PENDING_REVIEW pulsing, CLAIMED solid player colour with a flag,
  STEALABLE flashing red border.
Show whose turn it is and a live activity feed from the events
collection.

Leaderboard: daily and weekly tabs, player colour, score, tiles
owned, streak, a crown for the leader, and a fairness meter showing
each player's share of total effort points this week.

Game feel: paint-fill animation when a tile is claimed, confetti
on claims, haptics on roll and steal. Dark theme, bold rounded
cards, chunky buttons, playful board game style.
```

### Prompt 7: Pitch deck

```text
Write an 8 slide, 3 minute hackathon pitch for "Dice & Dominate",
a multiplayer Android game for the theme "Turn a chore into a game".
Players roll a die to get chores on a 6-tile map, can't get the same
chore twice a day, prove completion with a photo checked by Gemini
Flash, and steal unfinished chores for bonus points. A live map and
weekly leaderboard show who dominates the house.

Slides: Hook, Problem, Solution, Live demo cue, How it works,
Why it's different, What's next, Team. For each slide give the
title, at most 3 bullets, and the exact words the speaker says.
Open with: "In every home, there's one question that starts a
fight: whose turn is it?"
Close with: "Dice & Dominate. Roll it. Do it. Own it."
```

### Prompt 8: Judge Q&A practice

```text
Act as a tough hackathon judge. Ask me the 10 hardest questions
about "Dice & Dominate" (a dice-based multiplayer chore game with
AI photo verification using Gemini Flash and Firebase live sync).
Cover cheating, AI mistakes, fairness of randomness, privacy of home
photos, retention, business model and tech choices. After each
question, give a strong 2 sentence answer I can memorise.
```

---

## 21. Final checklist

- [ ] Two phones tested on the same room, rolls sync instantly
- [ ] No double-claim bug (test both phones tapping roll at once)
- [ ] AI approves the exact stage props reliably
- [ ] Demo mode works with Wi-Fi off
- [ ] Phone hotspot ready as backup internet
- [ ] Backup demo video saved offline on the laptop
- [ ] Phone screens mirrored to the projector and tested
- [ ] Pitch rehearsed 3 times, under 3 minutes
- [ ] Every teammate knows the top 5 judge answers
- [ ] README with screenshots, tech stack and how to run

---

**Dice & Dominate. Roll it. Do it. Own it.**
