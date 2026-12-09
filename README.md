# Kite: therapy worksheets for kids

Kite is a set of interactive worksheets that a therapist (or parent) and a child fill in together. You can type, draw and check boxes side by side on one screen, or live on two devices.

It's a static site with no build step and no server, so it runs on GitHub Pages as-is.

## What's inside

**39 worksheets and games in 11 topics, for ages 4 to 17.** Each one is an original digital version of a widely used child or teen therapy technique. Every worksheet has a "For the grown-up" note covering the approach, ages, time, why it helps and how to use it.

| Topic | Worksheets |
| --- | --- |
| Getting to know you | All About Me |
| Feelings and mood | Feelings Check-In (thermometer), Feelings Faces, Where Do I Feel It? (body map), My Feelings Heart, Mood Week, Activity and Mood Planner (behavioral activation) |
| Thoughts | Thoughts, Feelings, Actions (CBT triangle), Thought Detective / Thought Record, Helpful or Unhelpful? (self-talk sort), Problem Solver |
| Worries and bravery | Worry Monster / Talking Back to Worry, How Big Is My Problem?, Circles of Control, Brave Ladder (graded exposure) |
| Anger and big feelings | The Anger Iceberg, My Anger Volcano, Turtle Time (turtle technique), Wise Mind (DBT) |
| Calm and coping | My Stress Bucket, Coping Toolbox, Coping Skills Bingo, 5-4-3-2-1 Senses, Balloon / Paced Breathing, My Safe Place |
| Friends and relationships | Being a Good Friend / Green Flags, Red Flags, DEAR MAN (DBT interpersonal effectiveness) |
| Changes and loss | Changes in My Life, Remembering Someone Special (grief) |
| Safety and support | My Helping Hand, My Safety Plan (teens, Stanley-Brown structure, with 988 info) |
| Strengths and values | Strengths Shield, Three Good Things, Values Compass (ACT) |
| Play | **Draw & Guess** (Pictionary-style), **Talk Tower** (Jenga-style questions), **Feelings Match** (memory), Squiggle Game (Winnicott), Free Draw Board |

**Ways to answer:**
- Ruled writing lines and checkboxes with write-in options
- Emoji choice cards and statement sorting (helpful or unhelpful, green flag or red flag)
- Bingo cards, a feelings thermometer and 0–10 scales
- Tables, including a fear ladder, and a mood-week grid
- Drawing canvases with crayons, three brush sizes, an eraser, stickers, undo and clear, plus traced templates: body outline, iceberg, volcano, heart, hand, circles, shield, feeling faces, stress bucket and wise-mind circles.

### Age groups

Each child has an age group, and worksheets adapt to it. You can also switch any single worksheet's version from its "For the grown-up" note; the child's screen follows.

- **Little kids (4–6):**
  - Fewer, simpler choices, with a picture for each.
  - Growing bubbles instead of numbered scales.
  - Prompts to draw or say an answer instead of writing it.
  - Every question can be read aloud.
  - Bigger text and buttons.
- **Kids (7–11):** playful language and kid-friendly names for CBT ideas, such as "thinking traps".
- **Teens (12–17):** more mature wording and structure:
  - Standard names for cognitive distortions and a full thought record
  - Wider feelings vocabulary
  - DBT and ACT skills
  - Calmer visuals and no read-aloud

Some worksheets are offered only for certain ages (for example, Turtle Time for younger children and the Safety Plan for teens). The library shows the child's age group by default, with an option to show the rest.

### Games

The games sync live like everything else, and each one has age-specific cards and talk prompts.
- **Draw & Guess:** only the drawer sees the secret card on their device. On one shared screen, the drawer taps Peek. After the reveal, a talk prompt turns the round into a conversation, and turns rotate between players.
- **Talk Tower:** pull blocks to get questions in five color-coded categories. The 3D tower follows real stacking rules, not chance:
  - A row holds up everything above it only while the weight above sits over the blocks it still has. Keeping the middle block, or both outside blocks, works; a lone edge block or an empty row doesn't.
  - Pulled blocks go on top, and the top row can't be pulled.
  - The tower leans when it's close to tipping. When it falls, the card explains which row gave way.
- **Feelings Match:**
  - Little kids match faces to faces.
  - Kids match faces to feeling words.
  - Teens match emotions to what they feel like.
  - Each match comes with a prompt to talk about.

### Session plan

Each child has a **Session plan** tab with a suggested, session-by-session progression:
- Choose a focus: Getting started, Worries and anxiety, Anger and big feelings, Low mood (kids and teens), Grief and big changes, or Friendships and relationships.
- Activities change to fit the child's age group.
- Add a first-session date and a frequency to get dated sessions.
- Sessions tick off as their worksheets are marked done, and the next one is highlighted.

The tracks follow the usual arc of child and teen therapy, and the order used by established programs. For example, the anxiety track teaches coping skills before step-by-step brave practice, as CBT programs for child anxiety do. They're suggestions, not protocols.

**Each child's progress is saved separately**, in the browser on the therapist's device (IndexedDB). The child list shows what's done and in progress. You can download a backup of all children or of one child, and restore it on another device.

## Live sessions (multiplayer)

1. The therapist opens a child's worksheets and selects **Start live session**. Kite shows a room code like `OTTER-42`, a join link and a QR code.
2. On the child's device, choose **Join with a code** (or scan the QR code), type a first name and pick a buddy.
3. The therapist sees "Mia wants to join" and selects **Let in**.
4. The child sees whatever worksheet the therapist has open, and follows along as the therapist moves between worksheets.

While connected:
- Typing, drawing, stickers, checkboxes and choices appear on both screens as they happen.
- Each person draws in their own color, and you can see each other's pointer.
- When one person is typing in a box, it's marked "Mia is writing…" for the other person, so you don't overwrite each other.
- Marking a worksheet done shows a small celebration on both screens.
- If the therapist reloads the page, the session restarts with the same code and the child reconnects automatically.

**How it works:** the devices connect directly to each other over WebRTC using [PeerJS](https://peerjs.com). PeerJS's free public server only introduces the two browsers to each other. Worksheet data goes straight between the devices, encrypted, and is saved only on the therapist's device. The child's device stores nothing except the name and buddy they typed, for convenience.

### Networks: keep both devices on the same Wi-Fi

Kite doesn't use a relay server, so the two devices have to be able to reach each other directly.
- **Same home Wi-Fi:** usually works.
- **Phone on cellular data with a laptop on Wi-Fi:** often fails.
- **Guest, school or clinic Wi-Fi:** often fails, because these networks block devices from talking to each other. A phone hotspot that both devices join is a good workaround.
- **On a Mac (macOS 15 and later):** open System Settings → Privacy & Security → Local Network and switch on the browser you're using. Otherwise the Mac can't reach other devices on the Wi-Fi.

If a device can't connect, the join screen says which step failed: it couldn't find the session, or it found the session but couldn't link the devices. The therapist also sees a notice when a device found the session but couldn't link. **Trouble connecting?**, on the join screen, in the session window and in Settings, lists these tips and has a **Check this device** button.

To make connections work on any network later, add a relay (TURN) server in [`js/config.js`](js/config.js). Metered's Open Relay has a free plan, but it needs an account. The relay only passes along encrypted data and can't read it.

## Privacy notes

- There are no accounts, no analytics and no server. Fonts and libraries are bundled in the repo, so the page makes no third-party requests except the PeerJS connection during a live session.
- The therapist approves everyone who joins. Only the worksheet currently open is shared, never the child list or other children's work.
- Use first names or nicknames.
- **This is not a HIPAA-compliant records system.** Check your organization's requirements before using it with client information, and keep backups somewhere appropriate.

## Deploy on GitHub Pages

1. Push these files to a GitHub repository.
2. Go to **Settings → Pages**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, then save.
3. The site appears at `https://<your-username>.github.io/<repo-name>/` within a minute or two.

To run it locally, serve the folder with any static server, for example `python3 -m http.server`, and open `http://localhost:8000`. Opening `index.html` directly from disk won't work, because browsers block ES modules on `file://`.

For testing without a network, add `?transport=local` to the URL. Two tabs in the same browser can then hold a live session over `BroadcastChannel`.

## Adding a worksheet

Worksheets are plain data in [`js/worksheets.js`](js/worksheets.js). Add an object to `WORKSHEETS`:

```js
{
  id: 'my-new-sheet', cat: 'feelings', emoji: '🌻', title: 'My New Sheet',
  ages: '6–12', minutes: 10, approach: 'Name of the technique',
  intro: 'What the child reads (and hears read aloud) at the top.',
  guide: { why: 'Why it helps.', how: 'How to run it.' },
  blocks: [
    { type: 'text', key: 'answer', label: 'A question', lines: 2 },
    { type: 'checklist', key: 'pick', label: 'Check all that fit', items: [{ e: '😀', t: 'Happy' }], own: 1 },
    { type: 'draw', key: 'pic', label: 'Draw it', bg: 'dots', aspect: 1.4 },
  ],
}
```

Block types: `prompt`, `heading`, `callout`, `text`, `fields`, `list`, `checklist`, `choice`, `sort`, `bingo`, `scale`, `draw`, `table`, `row`, `moodweek`, `breathe`, `figure`, and the games `drawguess`, `tower` and `match`.

Any value can be written per age group, as `{ little: …, kid: …, teen: … }`. Add `bands: ['teen']` to a block or worksheet to offer it only to those age groups. The options for each are listed at the top of `worksheets.js`. Drawing backgrounds are in [`js/art.js`](js/art.js): `blank`, `dots`, `body`, `iceberg`, `volcano`, `heart`, `hand`, `circles`, `shield`, `faces`, `bucket` and `venn`.

Keys must be unique within a worksheet. Saved answers are stored by key, so if you rename a key, existing answers for that question won't show up.

## Files

```
index.html          App shell
css/styles.css      All styles, including print styles (Print button prints just the worksheet)
js/app.js           Screens, routing, saving, live-session glue
js/widgets.js       Renders worksheet blocks; drawing canvas
js/worksheets.js    The worksheet library and age-group handling
js/plans.js         Session plan tracks
js/live.js          Room codes, PeerJS / BroadcastChannel transports, host and guest sessions, connection check
js/config.js        Optional relay (TURN) servers for live sessions
js/store.js         IndexedDB storage, backup and restore
js/art.js           SVG drawing templates and the Kite mark
vendor/             PeerJS 1.5.5 (MIT), qrcode-generator 1.5.2 (MIT)
fonts/              Grandstander and Atkinson Hyperlegible (SIL Open Font License)
```

## Credits

The techniques come from established practice:
- Cognitive behavioral therapy: the cognitive triangle, cognitive restructuring, graded exposure and behavioral activation
- DBT for adolescents: wise mind and DEAR MAN
- ACT: values
- Safety planning: the Stanley-Brown structure
- Narrative therapy: externalizing
- Play therapy and therapeutic games: Winnicott's squiggle game, color-your-heart, and adapted everyday games
- Early-childhood social-emotional learning: the turtle technique
- Mindfulness: 5-4-3-2-1 grounding and diaphragmatic breathing
- Positive psychology: Three Good Things The wording and artwork in Kite are original. Kite doesn't reproduce any publisher's worksheets. Pictionary and Jenga are trademarks of their owners; Kite's games are original and only inspired by those formats.
