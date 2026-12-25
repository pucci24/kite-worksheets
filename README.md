# Kite: therapy worksheets for kids

Kite is a set of interactive worksheets that a therapist (or parent) and a child fill in together. You can type, draw and check boxes side by side on one screen, or live on two devices.

It's a static site with no build step and no server, so it runs on GitHub Pages as-is.

## What's inside

**55 worksheets and games in 11 topics, for ages 4 to 17.** Each one is an original digital version of a widely used child or teen therapy technique. Every worksheet has a "For the grown-up" note covering the approach, ages, time, why it helps and how to use it.

| Topic | Worksheets |
| --- | --- |
| Getting to know you | All About Me, If My Family Were Animals (family play genogram) |
| Feelings and mood | Feelings Check-In (thermometer), Feelings Faces, Where Do I Feel It? (body map), My Feelings Heart, Mood Week, Activity and Mood Planner (behavioral activation) |
| Thoughts | Thoughts, Feelings, Actions (CBT triangle), Thought Detective / Thought Record, Helpful or Unhelpful? (self-talk sort), Problem Solver |
| Worries and bravery | Worry Monster / Talking Back to Worry, How Big Is My Problem?, Circles of Control, Brave Ladder (graded exposure), The Worry Jar / Worry Time (worry postponement) |
| Anger and big feelings | The Anger Iceberg, My Anger Volcano, Turtle Time (turtle technique), Stop, Think, Go (impulse control), Wise Mind and Opposite Action (DBT) |
| Calm and coping | My Stress Bucket, Coping Toolbox, Coping Skills Bingo, 5-4-3-2-1 Senses, Balloon / Paced Breathing, Squeeze and Let Go (guided muscle relaxation), My Safe Place, Bedtime Plan / Sleep Reset, What My Body Likes (sensory preferences), My Routine Chart |
| Friends and relationships | Being a Good Friend / Green Flags, Red Flags, I-Messages, My Space Bubble / My Boundaries, DEAR MAN (DBT interpersonal effectiveness) |
| Changes and loss | Changes in My Life, My Two Homes, Remembering Someone Special (grief) |
| Safety and support | My Helping Hand, My Safety Plan (teens, Stanley-Brown structure, with 988 info) |
| Strengths and values | Strengths Shield, Three Good Things, The Magic Wand (solution-focused), Be a Friend to Me (self-compassion), My Goal Mountain, Values Compass (ACT) |
| Play | **Kite Trail** (cooperative board game), **Feelings Charades**, **Draw & Guess** (Pictionary-style), **Talk Tower** (Jenga-style questions), **Feelings Match** (memory), Squiggle Game (Winnicott), Free Draw Board |

**Ways to answer:**
- Ruled writing lines and checkboxes with write-in options
- Emoji choice cards and statement sorting (helpful or unhelpful, green flag or red flag)
- Bingo cards, a feelings thermometer and 0–10 scales
- Tables, including a fear ladder, and a mood-week grid
- Drawing canvases with crayons, three brush sizes, a fill bucket, an eraser, stickers, skin and hair colors, undo and redo (clearing can be undone too), plus traced templates such as a body outline, iceberg, volcano, traffic light, worry jar, two houses and space circles.
- Guided steps with a timer, and a breathing balloon with two patterns.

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
- **Kite Trail:** roll and fly along a 28-space trail of feelings, thoughts, things to try and get-to-know-you questions. It's cooperative: the game ends when every kite lands.
- **Feelings Charades:** act out a secret card; only the actor sees it.
- **Feelings Match:**
  - Little kids match faces to faces.
  - Kids match faces to feeling words.
  - Teens match emotions to what they feel like.
  - Each match comes with a prompt to talk about.

### Session plan

Each child has a **Session plan** tab with a suggested, session-by-session progression:
- Choose a focus: Getting started, Worries and anxiety, Anger and big feelings, Low mood (kids and teens), Grief and big changes, Friendships and relationships, Focus and self-control, or Confidence and self-esteem (kids and teens).
- Activities change to fit the child's age group.
- Add a first-session date and a frequency to get dated sessions.
- Sessions tick off as their worksheets are marked done, or you can mark one done or skip it yourself. The next one is highlighted.

The tracks follow the usual arc of child and teen therapy, and the order used by established programs. For example, the anxiety track teaches coping skills before step-by-step brave practice, as CBT programs for child anxiety do. They're suggestions, not protocols.

### Copies, progress and private notes

- **Start a fresh copy** keeps the filled-in worksheet with its date and gives you an empty one, so check-ins and ratings can be repeated. Past copies open from the grown-up note or the progress page, and can't be changed.
- **Progress and notes** charts each rating over time (including before and after), and shows mood weeks, the feelings named most and all work by date.
- **Private notes** are dated notes only the grown-up sees. They're never sent in a live session. They're stored in the browser without a password, so they aren't a replacement for clinical records.

### Finding things and handing over the screen

- Search by topic or approach, pin worksheets for the next session, and pick up what's in progress from the top of the library.
- **Child view** hides the menu, the notes and the other children when you hand the device over.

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
- **Cheers** float an emoji onto both screens. **Look here** scrolls the child's screen to what the therapist is looking at.
- The child can tap **I need a break** without having to say it. During a break, their screen shows a calm page until the therapist ends it.
- The breathing balloon and guided steps run together on every screen.
- If either side reloads, they reconnect automatically. Work done while the connection is down is kept and sent when it returns.
- Every edit carries the page it was made on, so late typing can't land on another worksheet or another child.

**How it works:** the devices connect directly to each other over WebRTC using [PeerJS](https://peerjs.com). PeerJS's free public server only introduces the two browsers to each other. Worksheet data goes straight between the devices, encrypted, and is saved only on the therapist's device. The child's device stores only the name, buddy and room code they typed, for convenience.

### Networks

Devices on the same Wi-Fi connect straight to each other. Devices on different networks (a phone on cellular data, a laptop on clinic Wi-Fi) connect through a relay (TURN) server from [Metered's Open Relay](https://www.metered.ca/tools/openrelay/). The relay only passes along encrypted data and can't read it.

- **Relay allowance:** the account is on Metered's free trial, 500 MB a month. A worksheet session uses very little, but if the allowance runs out the relay pauses until next month and only same-Wi-Fi sessions work. There's no card on file, so it can't charge anything.
- **Settings:** the app name and API key are in [`js/config.js`](js/config.js). They're public, which is how Metered expects browser apps to use them. If the key is ever abused, delete the credential in the Metered dashboard and make a new one.
- **On a Mac (macOS 15 and later):** open System Settings → Privacy & Security → Local Network and switch on the browser you're using, or same-Wi-Fi connections can fail.
- **Trouble connecting?** The "Check this device" button in the live-session panel tests the introduction service, direct routes and the relay.

## Offline use and updates

After the first visit, Kite opens without internet (live sessions still need it) and can be installed from the browser's menu or added to a phone's home screen. A service worker keeps one complete version on the device and swaps to a new one as a whole. A page that was just opened updates by itself; one in use offers a **Refresh** button instead.

## Privacy notes

- There are no accounts, no analytics and no server. Fonts and libraries are bundled in the repo, so the page makes no third-party requests except the PeerJS and Metered relay connections during a live session.
- The therapist approves everyone who joins. Only the worksheet currently open is shared, never the child list or other children's work.
- Use first names or nicknames.
- **This is not a HIPAA-compliant records system.** Check your organization's requirements before using it with client information, and keep backups somewhere appropriate.

## Deploy on GitHub Pages

0. After any change, run `node tools/stamp.mjs`. It writes the new version into `index.html` and `sw.js`; without it, browsers keep the old copy.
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
  bands: ['little', 'kid'], minutes: 10, approach: 'Name of the technique',
  intro: 'What the child reads (and hears read aloud) at the top.',
  guide: { why: 'Why it helps.', how: 'How to run it.' },
  blocks: [
    { type: 'text', key: 'answer', label: 'A question', lines: 2 },
    { type: 'checklist', key: 'pick', label: 'Check all that fit', items: [{ e: '😀', t: 'Happy' }], own: 1 },
    { type: 'draw', key: 'pic', label: 'Draw it', bg: 'dots', aspect: 1.4 },
  ],
}
```

Block types: `prompt`, `heading`, `callout`, `text`, `fields`, `list`, `checklist`, `choice`, `sort`, `bingo`, `scale`, `draw`, `table`, `row`, `moodweek`, `breathe`, `guided`, `figure`, and the games `drawguess`, `charades`, `tower`, `match` and `trail`.

Any value can be written per age group, as `{ little: …, kid: …, teen: … }`. Add `bands: ['teen']` to a block or worksheet to offer it only to those age groups. The options for each are listed at the top of `worksheets.js`. Drawing backgrounds are in [`js/art.js`](js/art.js): `blank`, `dots`, `body`, `iceberg`, `volcano`, `heart`, `hand`, `circles`, `shield`, `faces`, `bucket`, `venn`, `stoplight`, `jar`, `rings` and `houses`.

Keys must be unique within a worksheet. Saved answers are stored by key, so if you rename a key, existing answers for that question won't show up.

## Files

```
index.html          App shell
css/styles.css      All styles, including print styles (Print button prints just the worksheet)
js/app.js           Screens, routing, saving, live-session glue
js/widgets.js       Renders worksheet blocks; drawing canvas
js/worksheets.js    The worksheet library and age-group handling
js/plans.js         Session plan tracks
js/fill.js          Fill bucket: finds the area to color, closing small gaps
js/progress.js      Progress charts, past work and private notes
js/live.js          Room codes, PeerJS / BroadcastChannel transports, host and guest sessions, connection check
js/config.js        Metered relay (TURN) settings for live sessions
js/store.js         IndexedDB storage, backup and restore
js/art.js           SVG drawing templates and the Kite mark
sw.js               Offline copy and updates
tools/stamp.mjs     Writes the version into index.html and sw.js; run before publishing
vendor/             PeerJS 1.5.5 (MIT), qrcode-generator 1.5.2 (MIT)
fonts/              Grandstander and Atkinson Hyperlegible (SIL Open Font License)
```

## Credits

The techniques come from established practice:
- Cognitive behavioral therapy: the cognitive triangle, cognitive restructuring, graded exposure and behavioral activation
- DBT for adolescents: wise mind, opposite action and DEAR MAN
- Solution-focused brief therapy: the miracle and scaling questions
- Progressive muscle relaxation, and sleep durations from the American Academy of Sleep Medicine
- Self-compassion, assertive communication and visual schedules
- ACT: values
- Safety planning: the Stanley-Brown structure
- Narrative therapy: externalizing
- Play therapy and therapeutic games: Winnicott's squiggle game, color-your-heart, and adapted everyday games
- Early-childhood social-emotional learning: the turtle technique
- Mindfulness: 5-4-3-2-1 grounding and diaphragmatic breathing
- Positive psychology: Three Good Things

The wording and artwork in Kite are original. Kite doesn't reproduce any publisher's worksheets. Pictionary and Jenga are trademarks of their owners; Kite's games are original and only inspired by those formats.
