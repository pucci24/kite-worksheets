# Kite: therapy worksheets for kids

Kite is a set of interactive worksheets that a therapist (or parent) and a child fill in together. You can type, draw and check boxes side by side on one screen, or live on two devices.

It's a static site with no build step and no server, so it runs on GitHub Pages as-is.

## What's inside

**23 worksheets in 8 topics.** Each one is an original digital version of a widely used child-therapy technique. Every worksheet has a "For the grown-up" note covering the approach, ages, time, why it helps and how to use it.

| Topic | Worksheets |
| --- | --- |
| Getting to know you | All About Me, My Helping Hand |
| Feelings | Feelings Check-In (thermometer), Where Do I Feel It? (body map), My Feelings Heart, My Mood Week |
| Thoughts | Thoughts, Feelings, Actions (CBT triangle), Thought Detective (thinking traps), Problem Solver |
| Worries and bravery | My Worry Monster, How Big Is My Problem?, Circles of Control, My Brave Ladder (graded exposure) |
| Anger | The Anger Iceberg, My Anger Volcano |
| Calm and coping | My Coping Toolbox, 5-4-3-2-1 Senses, Balloon Breathing (animated guide), My Safe Place |
| Strengths | My Strengths Shield, Three Good Things |
| Play | Squiggle Game (Winnicott), Free Draw Board |

**Ways to answer:** ruled writing lines, checkboxes with write-in options, emoji choice cards, a feelings thermometer and 0–10 scales, tables (including a fear ladder), a mood-week grid, and drawing canvases. The canvases have crayons, three brush sizes, an eraser, stickers, undo and clear, plus traced templates: body outline, iceberg, volcano, heart, hand, circles and shield. Instructions can be read aloud for pre-readers.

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

Block types: `prompt`, `heading`, `text`, `fields`, `list`, `checklist`, `choice`, `scale`, `draw`, `table`, `row`, `moodweek`, `breathe` and `figure`. The options for each are listed at the top of `worksheets.js`. Drawing backgrounds are in [`js/art.js`](js/art.js): `blank`, `dots`, `body`, `iceberg`, `volcano`, `heart`, `hand`, `circles` and `shield`.

Keys must be unique within a worksheet. Saved answers are stored by key, so if you rename a key, existing answers for that question won't show up.

## Files

```
index.html          App shell
css/styles.css      All styles, including print styles (Print button prints just the worksheet)
js/app.js           Screens, routing, saving, live-session glue
js/widgets.js       Renders worksheet blocks; drawing canvas
js/worksheets.js    The worksheet library
js/live.js          Room codes, PeerJS / BroadcastChannel transports, host and guest sessions, connection check
js/config.js        Optional relay (TURN) servers for live sessions
js/store.js         IndexedDB storage, backup and restore
js/art.js           SVG drawing templates and the Kite mark
vendor/             PeerJS 1.5.5 (MIT), qrcode-generator 1.5.2 (MIT)
fonts/              Grandstander and Atkinson Hyperlegible (SIL Open Font License)
```

## Credits

The techniques come from established practice: cognitive behavioral therapy (the cognitive triangle, cognitive restructuring, graded exposure), narrative therapy (externalizing), play therapy (Winnicott's squiggle game, color-your-heart), mindfulness (5-4-3-2-1 grounding, diaphragmatic breathing) and positive psychology (Three Good Things). The wording and artwork in Kite are original. Kite doesn't reproduce any publisher's worksheets.
