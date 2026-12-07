// Worksheet library.
// Each worksheet is an original digital adaptation of a widely used child-therapy
// technique. `approach` names the method it comes from; `guide` is for the grown-up.
//
// Block types (see widgets.js):
//   prompt    { text }                               instructions, with read-aloud
//   heading   { text }
//   text      { key, label, lines, placeholder }     ruled writing lines
//   fields    { items:[{key,label,placeholder}], cols }
//   list      { key, label, count, labels?, placeholder }
//   checklist { key, label, items:[{e,t}], own, cols }
//   choice    { key, label, options:[{e,t,sub}], multi }
//   scale     { key, label, min, max, style:'thermo'|'dots', ends:[low,high] }
//   draw      { key, label, bg, aspect }
//   table     { key, label, cols:[{t,type:'text'|'check'|'num'}], rows, ladder }
//   row       { blocks:[...] }                       side by side on wide screens
//   moodweek  { key, label }
//   breathe   {}
//   figure    { art }

const FEELINGS = [
  { e: '😀', t: 'Happy' }, { e: '😌', t: 'Calm' }, { e: '🤩', t: 'Excited' },
  { e: '🥳', t: 'Proud' }, { e: '🤪', t: 'Silly' }, { e: '😢', t: 'Sad' },
  { e: '😠', t: 'Mad' }, { e: '😟', t: 'Worried' }, { e: '😨', t: 'Scared' },
  { e: '😤', t: 'Frustrated' }, { e: '🥺', t: 'Lonely' }, { e: '😳', t: 'Embarrassed' },
  { e: '😕', t: 'Confused' }, { e: '😴', t: 'Tired' },
];

const SIZE_SCALE = [
  { e: '🐜', t: 'Tiny', sub: 'I can fix it fast' },
  { e: '🐭', t: 'Small', sub: 'A little time or help' },
  { e: '🐶', t: 'Medium', sub: 'I need a grown-up' },
  { e: '🐘', t: 'Big', sub: 'Takes a long time to fix' },
  { e: '🦖', t: 'Huge', sub: 'Someone could get hurt' },
];

export const CATEGORIES = [
  { id: 'know', name: 'Getting to know you', color: '#F28C28' },
  { id: 'feelings', name: 'Feelings', color: '#E0559A' },
  { id: 'thoughts', name: 'Thoughts', color: '#2E9BDB' },
  { id: 'worries', name: 'Worries and bravery', color: '#7C5CE0' },
  { id: 'anger', name: 'Anger', color: '#E5484D' },
  { id: 'calm', name: 'Calm and coping', color: '#3FA45B' },
  { id: 'strengths', name: 'Strengths', color: '#E8B10F' },
  { id: 'play', name: 'Play', color: '#14A5A0' },
];

export const WORKSHEETS = [
  // ── Getting to know you ────────────────────────────────────────────
  {
    id: 'all-about-me', cat: 'know', emoji: '🌟', title: 'All About Me',
    ages: '4–12', minutes: 15, approach: 'Rapport building',
    intro: "Let's get to know each other. Fill in the things you like!",
    guide: {
      why: 'A low-pressure first-session activity that builds rapport and gives you a sense of the child’s world.',
      how: 'Take turns and answer some yourself. Light self-disclosure lowers pressure. Notice what the child lights up about; those interests make good metaphors later.',
    },
    blocks: [
      { type: 'text', key: 'called', label: 'I like to be called', lines: 1 },
      { type: 'draw', key: 'me', label: 'Draw yourself', bg: 'dots', aspect: 1.4 },
      {
        type: 'fields', cols: 2, items: [
          { key: 'color', label: '🎨 Favorite color' },
          { key: 'food', label: '🍕 Favorite food' },
          { key: 'animal', label: '🐾 Favorite animal' },
          { key: 'game', label: '🎮 Favorite game or toy' },
          { key: 'show', label: '📺 Favorite show or book' },
          { key: 'good', label: '💪 Something I’m good at' },
        ],
      },
      { type: 'list', key: 'wish', label: 'If I had three wishes…', count: 3, numbered: true },
      { type: 'text', key: 'home', label: 'The people (and pets) who live with me', lines: 2 },
    ],
  },
  {
    id: 'helping-hand', cat: 'know', emoji: '✋', title: 'My Helping Hand',
    ages: '4–10', minutes: 10, approach: 'Support network and safety planning',
    intro: 'Color the hand. On each finger, write one grown-up you can go to for help.',
    guide: {
      why: 'Identifies five trusted adults the child could tell if they feel unsafe, worried or upset.',
      how: 'Encourage a mix of home, school and community. Check that the child knows how to reach each person, and revisit the hand from time to time as relationships change.',
    },
    blocks: [
      { type: 'draw', key: 'hand', label: 'My hand', bg: 'hand', aspect: 1 },
      {
        type: 'list', key: 'helper', label: 'My helpers', count: 5,
        labels: ['1. Thumb', '2. Pointer', '3. Middle', '4. Ring', '5. Pinky'],
        placeholder: 'Name, and how I reach them',
      },
      { type: 'text', key: 'when', label: 'Times I might need my helping hand', lines: 2 },
    ],
  },

  // ── Feelings ───────────────────────────────────────────────────────
  {
    id: 'feelings-check-in', cat: 'feelings', emoji: '🌡️', title: 'Feelings Check-In',
    ages: '4–12', minutes: 5, approach: 'Emotion identification and scaling (CBT)',
    intro: 'Pick the feelings that fit right now. Then show how big the feeling is.',
    guide: {
      why: 'Scaling makes feelings concrete and helps children notice that feelings change size.',
      how: 'Use at the start and end of a session to track shifts. Feeling more than one thing at once is normal; say so out loud.',
    },
    blocks: [
      { type: 'choice', key: 'feel', label: 'Right now I feel… (pick as many as fit)', options: FEELINGS, multi: true },
      { type: 'scale', key: 'size', label: 'How big is the feeling?', min: 0, max: 10, style: 'thermo', ends: ['A tiny bit', 'The biggest ever'] },
      { type: 'text', key: 'why', label: 'What made me feel this way?', lines: 2 },
      { type: 'text', key: 'help', label: 'What could help?', lines: 2 },
    ],
  },
  {
    id: 'body-map', cat: 'feelings', emoji: '🧍', title: 'Where Do I Feel It?',
    ages: '5–12', minutes: 10, approach: 'Body mapping and interoceptive awareness',
    intro: 'Feelings show up in our bodies. Pick a color for each feeling, then color where you feel it.',
    guide: {
      why: 'Noticing body cues is the first step to catching a feeling early, before it gets big.',
      how: 'Ask, “When you feel worried, what happens in your tummy? Your hands? Your face?” Common answers: butterflies, a hot face, tight fists, a lump in the throat.',
    },
    blocks: [
      {
        type: 'fields', cols: 2, items: [
          { key: 'red', label: '🔴 Red means', placeholder: 'a feeling' },
          { key: 'yellow', label: '🟡 Yellow means', placeholder: 'a feeling' },
          { key: 'blue', label: '🔵 Blue means', placeholder: 'a feeling' },
          { key: 'green', label: '🟢 Green means', placeholder: 'a feeling' },
        ],
      },
      { type: 'draw', key: 'body', label: 'Color where you feel it', bg: 'body', aspect: 0.8 },
      { type: 'text', key: 'notice', label: 'What did I notice?', lines: 2 },
    ],
  },
  {
    id: 'feelings-heart', cat: 'feelings', emoji: '💗', title: 'My Feelings Heart',
    ages: '5–12', minutes: 15, approach: 'Play therapy (color-your-heart technique)',
    intro: 'Pick a color for each feeling. Fill the heart to show how much of each feeling is inside you.',
    guide: {
      why: 'The share of each color gives a picture of the child’s emotional world, without needing many words.',
      how: 'Ask about the biggest and smallest parts. Useful after big changes such as a move, a separation or a loss. Repeat later to show change.',
    },
    blocks: [
      {
        type: 'fields', cols: 2, items: [
          { key: 'c1', label: 'Color 1 is', placeholder: 'e.g. yellow = happy' },
          { key: 'c2', label: 'Color 2 is' },
          { key: 'c3', label: 'Color 3 is' },
          { key: 'c4', label: 'Color 4 is' },
          { key: 'c5', label: 'Color 5 is' },
          { key: 'c6', label: 'Color 6 is' },
        ],
      },
      { type: 'draw', key: 'heart', label: 'My heart', bg: 'heart', aspect: 1.1 },
      { type: 'text', key: 'story', label: 'The story of my heart', lines: 3 },
    ],
  },
  {
    id: 'mood-week', cat: 'feelings', emoji: '📅', title: 'My Mood Week',
    ages: '6–12', minutes: '2 minutes a day', approach: 'Mood monitoring',
    intro: 'Each day, tap the face that matches your day.',
    guide: {
      why: 'Between-session monitoring that turns “I don’t know” into something you can look at together.',
      how: 'Look for patterns: certain days, school versus weekends, before or after activities or visits.',
    },
    blocks: [
      { type: 'moodweek', key: 'day', label: 'This week' },
      { type: 'text', key: 'best', label: 'My best moment this week', lines: 2 },
      { type: 'text', key: 'hard', label: 'My hardest moment this week', lines: 2 },
    ],
  },

  // ── Thoughts ───────────────────────────────────────────────────────
  {
    id: 'thoughts-feelings-actions', cat: 'thoughts', emoji: '🔺', title: 'Thoughts, Feelings, Actions',
    ages: '7–12', minutes: 15, approach: 'CBT cognitive triangle',
    intro: 'What we think, how we feel and what we do are all connected. Let’s look at one moment.',
    guide: {
      why: 'Introduces the cognitive model: changing a thought can change the feeling and the action.',
      how: 'Practice first with a neutral or happy event before a hard one. The second half shows how a different thought leads somewhere new.',
    },
    blocks: [
      { type: 'figure', art: 'triangle' },
      { type: 'text', key: 'what', label: 'What happened?', lines: 2 },
      { type: 'text', key: 'thought', label: '💭 What I thought', lines: 2 },
      { type: 'choice', key: 'felt', label: '❤️ How I felt', options: FEELINGS, multi: true },
      { type: 'text', key: 'did', label: '🏃 What I did', lines: 2 },
      { type: 'heading', text: 'Now try a different thought' },
      { type: 'text', key: 'newthought', label: '💡 Another thought I could have', lines: 2 },
      { type: 'text', key: 'newfeel', label: 'How might I feel then?', lines: 1 },
      { type: 'text', key: 'newdo', label: 'What might I do then?', lines: 1 },
    ],
  },
  {
    id: 'thought-detective', cat: 'thoughts', emoji: '🔍', title: 'Thought Detective',
    ages: '8–12', minutes: 20, approach: 'Cognitive restructuring (CBT)',
    intro: 'Some thoughts play tricks on us. Let’s investigate one like a detective.',
    guide: {
      why: 'Teaches children to treat thoughts as guesses to check, using kid-friendly names for common thinking traps.',
      how: 'Gather clues on both sides before writing a new thought. Aim for a balanced thought, not just a positive one, then re-rate how much the child believes the old thought.',
    },
    blocks: [
      { type: 'text', key: 'thought', label: '🗯️ The thought I’m investigating', lines: 2 },
      { type: 'scale', key: 'believe', label: 'How much do I believe it?', min: 0, max: 10, style: 'dots', ends: ['Not at all', 'Totally'] },
      {
        type: 'checklist', key: 'trap', label: 'Is it a thinking trap?', cols: 1, items: [
          { e: '🔮', t: 'Fortune telling: guessing something bad will happen' },
          { e: '🧠', t: 'Mind reading: guessing what others think of me' },
          { e: '⚫', t: 'All or nothing: always, never, everyone, nothing' },
          { e: '🏔️', t: 'Making a mountain: making it bigger than it is' },
          { e: '🏷️', t: 'Name calling: putting a mean label on myself' },
          { e: '🙈', t: 'Only the bad: ignoring the good stuff' },
          { e: '📏', t: 'Should rules: I should, I must, I have to' },
        ],
      },
      {
        type: 'row', blocks: [
          { type: 'list', key: 'for', label: 'Clues it’s true', count: 3 },
          { type: 'list', key: 'against', label: 'Clues it’s not true', count: 3 },
        ],
      },
      { type: 'text', key: 'balanced', label: '🧩 A more helpful thought', lines: 2 },
      { type: 'scale', key: 'believe2', label: 'How much do I believe the old thought now?', min: 0, max: 10, style: 'dots', ends: ['Not at all', 'Totally'] },
    ],
  },
  {
    id: 'problem-solver', cat: 'thoughts', emoji: '🧩', title: 'Problem Solver',
    ages: '7–12', minutes: 15, approach: 'Problem-solving skills training',
    intro: 'Big problems get smaller when we take them one step at a time.',
    guide: {
      why: 'Builds a repeatable sequence for tackling problems instead of reacting.',
      how: 'Encourage silly ideas during brainstorming; quantity before quality. Plan a check-in next session to review step 5.',
    },
    blocks: [
      { type: 'text', key: 'problem', label: '1. What’s the problem?', lines: 2 },
      {
        type: 'table', key: 'ideas', label: '2. Brainstorm ideas (silly ones count)', rows: 4,
        cols: [{ t: 'Idea', type: 'text' }, { t: 'Good things', type: 'text' }, { t: 'Not so good', type: 'text' }],
      },
      { type: 'text', key: 'pick', label: '3. The idea I’ll try', lines: 1 },
      { type: 'text', key: 'plan', label: '4. When and how I’ll try it', lines: 2 },
      {
        type: 'choice', key: 'result', label: '5. How did it go?', options: [
          { e: '👍', t: 'It worked' }, { e: '🤏', t: 'Sort of' }, { e: '👎', t: 'Not yet' },
        ],
      },
      { type: 'text', key: 'learned', label: 'What I learned', lines: 2 },
    ],
  },

  // ── Worries and bravery ────────────────────────────────────────────
  {
    id: 'worry-monster', cat: 'worries', emoji: '👾', title: 'My Worry Monster',
    ages: '5–12', minutes: 15, approach: 'Externalizing (narrative therapy, CBT for anxiety)',
    intro: 'Worries can act like a bossy little monster. Draw yours, give it a name, and practice talking back.',
    guide: {
      why: 'Naming the worry separates it from the child (“the problem is the problem”) and builds a sense of control.',
      how: 'Practice “bossing back” out loud, using a silly voice for the monster. Track its size over weeks as the child gets braver.',
    },
    blocks: [
      { type: 'draw', key: 'monster', label: 'My worry monster', bg: 'dots', aspect: 1.3 },
      { type: 'text', key: 'name', label: 'My worry monster’s name', lines: 1 },
      { type: 'text', key: 'says', label: 'What does it whisper to me?', lines: 2 },
      { type: 'text', key: 'back', label: 'What I can say back to it', lines: 2, placeholder: 'Nice try! I can handle this.' },
      { type: 'scale', key: 'size', label: 'How big is it today?', min: 0, max: 10, style: 'thermo', ends: ['Teeny', 'Giant'] },
    ],
  },
  {
    id: 'problem-size', cat: 'worries', emoji: '📏', title: 'How Big Is My Problem?',
    ages: '5–11', minutes: 10, approach: 'Emotional calibration',
    intro: 'Problems come in different sizes. Our reactions can match the size of the problem.',
    guide: {
      why: 'Helps children match the size of their reaction to the actual size of a problem.',
      how: 'Talk about mismatches without shaming. Big feelings are valid; the goal is choosing a response that fits.',
    },
    blocks: [
      { type: 'text', key: 'problem', label: 'My problem', lines: 2 },
      { type: 'choice', key: 'size', label: 'How big is it really?', options: SIZE_SCALE },
      { type: 'choice', key: 'reaction', label: 'How big was my reaction?', options: SIZE_SCALE },
      { type: 'text', key: 'match', label: 'A reaction that would match the problem', lines: 2 },
      { type: 'text', key: 'who', label: 'Who could help?', lines: 1 },
    ],
  },
  {
    id: 'circles-of-control', cat: 'worries', emoji: '⭕', title: 'Circles of Control',
    ages: '7–12', minutes: 15, approach: 'Locus of control (CBT, ACT)',
    intro: 'Some things we can control and some we can’t. Sort your worries into the circles.',
    guide: {
      why: 'Reduces rumination by moving energy toward what the child can actually change.',
      how: 'Inside: my choices, my effort, my words, how I treat others. Outside: the weather, other people’s choices, the past. Write or draw in the circles.',
    },
    blocks: [
      { type: 'draw', key: 'circles', label: 'Write or draw in the circles', bg: 'circles', aspect: 1.2 },
      {
        type: 'row', blocks: [
          { type: 'list', key: 'can', label: '✅ I can control', count: 4 },
          { type: 'list', key: 'cant', label: '🌧️ I can’t control', count: 4 },
        ],
      },
      { type: 'text', key: 'focus', label: 'One thing in my circle I’ll work on this week', lines: 2 },
    ],
  },
  {
    id: 'brave-ladder', cat: 'worries', emoji: '🪜', title: 'My Brave Ladder',
    ages: '6–12', minutes: 20, approach: 'Graded exposure (CBT for anxiety)',
    intro: 'Big fears can be climbed one step at a time. Easiest step at the bottom, hardest at the top.',
    guide: {
      why: 'A fear hierarchy for graded exposure practice.',
      how: 'Build it together and rate each step 0–10. Start practicing where worry is around 3–4 and repeat a step until worry drops. Check off steps as they are mastered.',
    },
    blocks: [
      { type: 'text', key: 'goal', label: '🏆 My big brave goal', lines: 1 },
      {
        type: 'table', key: 'step', label: 'My steps (hardest at the top)', rows: 6, ladder: true,
        cols: [{ t: 'Brave step', type: 'text' }, { t: 'Worry 0–10', type: 'num' }, { t: 'Did it', type: 'check' }],
      },
      { type: 'text', key: 'reward', label: 'How I’ll celebrate', lines: 1 },
    ],
  },

  // ── Anger ──────────────────────────────────────────────────────────
  {
    id: 'anger-iceberg', cat: 'anger', emoji: '🧊', title: 'The Anger Iceberg',
    ages: '7–12', minutes: 15, approach: 'Anger as a secondary emotion',
    intro: 'Anger is often the tip of the iceberg. Underneath, other feelings can be hiding.',
    guide: {
      why: 'Helps children look underneath anger to the softer feelings driving it, which are easier for adults to respond to.',
      how: 'Use a recent angry moment. Write or draw what people saw above the water, then explore what was hiding below.',
    },
    blocks: [
      { type: 'draw', key: 'berg', label: 'My iceberg', bg: 'iceberg', aspect: 1.1 },
      { type: 'text', key: 'seen', label: 'Above the water: what people see when I’m angry', lines: 2 },
      {
        type: 'checklist', key: 'under', label: 'Under the water: feelings that might be hiding', cols: 3, own: 2, items: [
          { e: '💔', t: 'Hurt' }, { e: '😨', t: 'Scared' }, { e: '😳', t: 'Embarrassed' },
          { e: '😒', t: 'Jealous' }, { e: '🥺', t: 'Lonely' }, { e: '😴', t: 'Tired' },
          { e: '🚪', t: 'Left out' }, { e: '😞', t: 'Disappointed' }, { e: '😟', t: 'Worried' },
          { e: '🙈', t: 'Ashamed' }, { e: '😵‍💫', t: 'Stressed' }, { e: '🍽️', t: 'Hungry' },
        ],
      },
      { type: 'text', key: 'talk', label: 'One hidden feeling I could talk about', lines: 2 },
    ],
  },
  {
    id: 'anger-volcano', cat: 'anger', emoji: '🌋', title: 'My Anger Volcano',
    ages: '5–12', minutes: 15, approach: 'Anger management: triggers and warning signs',
    intro: 'Anger can build up like a volcano. Let’s find out what makes yours rumble and how to cool it down.',
    guide: {
      why: 'Maps the cycle of trigger, body warning signs and eruption so the child can catch anger early.',
      how: 'Practice the cool-down strategies when calm, so they are ready when needed. Color the volcano to show how full it gets.',
    },
    blocks: [
      { type: 'draw', key: 'volcano', label: 'My volcano', bg: 'volcano', aspect: 1.2 },
      { type: 'list', key: 'trigger', label: 'What makes my volcano rumble?', count: 3 },
      {
        type: 'checklist', key: 'sign', label: 'Warning signs in my body', cols: 2, own: 1, items: [
          { e: '🥵', t: 'Hot face' }, { e: '💓', t: 'Fast heartbeat' }, { e: '✊', t: 'Tight fists' },
          { e: '😬', t: 'Clenched jaw' }, { e: '📢', t: 'Loud voice' }, { e: '🫨', t: 'Shaky' },
          { e: '😢', t: 'Tears' }, { e: '🦶', t: 'Stomping' },
        ],
      },
      {
        type: 'checklist', key: 'cool', label: 'Ways to cool down before it erupts', cols: 2, own: 1, items: [
          { e: '🌬️', t: 'Slow breaths' }, { e: '🔟', t: 'Count to 10' }, { e: '🚶', t: 'Walk away for a bit' },
          { e: '🧸', t: 'Squeeze something soft' }, { e: '🥤', t: 'Drink cold water' }, { e: '🗣️', t: 'Tell a grown-up' },
          { e: '✏️', t: 'Draw it out' }, { e: '🤸', t: 'Jump or move' },
        ],
      },
    ],
  },

  // ── Calm and coping ────────────────────────────────────────────────
  {
    id: 'coping-toolbox', cat: 'calm', emoji: '🧰', title: 'My Coping Toolbox',
    ages: '5–12', minutes: 15, approach: 'Coping skills',
    intro: 'Check the tools that help you feel better. Add your own!',
    guide: {
      why: 'Builds a personal menu of coping skills across body, mind and connection.',
      how: 'Try a few in session so the child knows what each feels like. Print a copy for the fridge or backpack.',
    },
    blocks: [
      {
        type: 'checklist', key: 'body', label: '🌬️ Calm my body', cols: 2, own: 1, items: [
          { e: '🎈', t: 'Balloon breathing' }, { e: '🧸', t: 'Hug a stuffed animal' }, { e: '🛁', t: 'Warm bath' },
          { e: '🧘', t: 'Stretch' }, { e: '🎧', t: 'Calm music' },
        ],
      },
      {
        type: 'checklist', key: 'move', label: '🤸 Move my body', cols: 2, own: 1, items: [
          { e: '🏃', t: 'Run or race' }, { e: '💃', t: 'Dance' }, { e: '🚲', t: 'Ride a bike' },
          { e: '⚽', t: 'Play ball' }, { e: '🦘', t: 'Jumping jacks' },
        ],
      },
      {
        type: 'checklist', key: 'mind', label: '🧩 Distract my mind', cols: 2, own: 1, items: [
          { e: '📚', t: 'Read' }, { e: '🎨', t: 'Draw or color' }, { e: '🧱', t: 'Build something' },
          { e: '🧮', t: 'Count things I see' }, { e: '🎲', t: 'Play a game' },
        ],
      },
      {
        type: 'checklist', key: 'connect', label: '💛 Connect', cols: 2, own: 1, items: [
          { e: '🗣️', t: 'Talk to a grown-up' }, { e: '🐶', t: 'Pet an animal' }, { e: '📞', t: 'Call a friend' },
          { e: '🤗', t: 'Ask for a hug' }, { e: '💌', t: 'Write a note' },
        ],
      },
      { type: 'list', key: 'top', label: '⭐ My top three tools', count: 3, numbered: true },
    ],
  },
  {
    id: 'five-senses', cat: 'calm', emoji: '🖐️', title: '5-4-3-2-1 Senses',
    ages: '6–12', minutes: 5, approach: 'Grounding (mindfulness)',
    intro: 'When worries take over, your senses can bring you back to right now.',
    guide: {
      why: 'Anchors attention in the present through the senses. Helpful for anxiety, panic and zoning out.',
      how: 'Do it aloud together the first time. Then practice so the child can use it on their own.',
    },
    blocks: [
      { type: 'list', key: 'see', label: '👀 5 things I can see', count: 5 },
      { type: 'list', key: 'touch', label: '✋ 4 things I can feel', count: 4 },
      { type: 'list', key: 'hear', label: '👂 3 things I can hear', count: 3 },
      { type: 'list', key: 'smell', label: '👃 2 things I can smell', count: 2 },
      { type: 'list', key: 'taste', label: '👅 1 thing I can taste', count: 1 },
      { type: 'scale', key: 'calm', label: 'How calm do I feel now?', min: 0, max: 10, style: 'dots', ends: ['Not calm', 'Super calm'] },
    ],
  },
  {
    id: 'balloon-breathing', cat: 'calm', emoji: '🎈', title: 'Balloon Breathing',
    ages: '4–12', minutes: 5, approach: 'Diaphragmatic breathing',
    intro: 'Breathe in slowly to fill your balloon belly. Breathe out even slower to let it go.',
    guide: {
      why: 'Slow belly breathing with a longer out-breath activates the body’s calming response.',
      how: 'Rate before and after so the child sees the difference. Five breaths is plenty. Place a hand on the belly to feel it rise.',
    },
    blocks: [
      { type: 'scale', key: 'before', label: 'How calm am I before?', min: 0, max: 10, style: 'dots', ends: ['Not calm', 'Super calm'] },
      { type: 'breathe' },
      { type: 'scale', key: 'after', label: 'How calm am I after?', min: 0, max: 10, style: 'dots', ends: ['Not calm', 'Super calm'] },
      { type: 'text', key: 'when', label: 'When could I use balloon breathing?', lines: 2 },
    ],
  },
  {
    id: 'safe-place', cat: 'calm', emoji: '🏝️', title: 'My Safe Place',
    ages: '5–12', minutes: 15, approach: 'Calm-place imagery',
    intro: 'Imagine a place where you feel safe and calm. It can be real or made up.',
    guide: {
      why: 'A calm-place image the child can return to when stressed, used widely in trauma-informed work.',
      how: 'Build rich sensory detail, then pair it with a cue word the child can say to call the place up.',
    },
    blocks: [
      { type: 'draw', key: 'place', label: 'Draw your safe place', bg: 'dots', aspect: 1.4 },
      {
        type: 'fields', cols: 1, items: [
          { key: 'see', label: '👀 I see' }, { key: 'hear', label: '👂 I hear' }, { key: 'smell', label: '👃 I smell' },
          { key: 'feel', label: '✋ I feel' }, { key: 'taste', label: '😋 I taste' },
        ],
      },
      { type: 'text', key: 'word', label: 'A word that takes me there', lines: 1 },
    ],
  },

  // ── Strengths ──────────────────────────────────────────────────────
  {
    id: 'strengths-shield', cat: 'strengths', emoji: '🛡️', title: 'My Strengths Shield',
    ages: '6–12', minutes: 15, approach: 'Strengths-based self-esteem work',
    intro: 'Everyone has strengths that protect them like a shield. Let’s find yours!',
    guide: {
      why: 'Counters negative self-talk by building a concrete picture of the child’s strengths.',
      how: 'Ask for evidence: “When were you brave?” Add strengths that others have noticed too.',
    },
    blocks: [
      { type: 'draw', key: 'shield', label: 'Draw in each part of your shield', bg: 'shield', aspect: 0.95 },
      {
        type: 'checklist', key: 'str', label: 'Strengths I have', cols: 3, own: 2, items: [
          { e: '💛', t: 'Kind' }, { e: '🦁', t: 'Brave' }, { e: '😄', t: 'Funny' },
          { e: '🎨', t: 'Creative' }, { e: '🤝', t: 'Helpful' }, { e: '🔍', t: 'Curious' },
          { e: '💪', t: 'Hard worker' }, { e: '👫', t: 'Good friend' }, { e: '🐢', t: 'Patient' },
          { e: '🙌', t: 'Honest' }, { e: '🌱', t: 'Never give up' }, { e: '🐶', t: 'Caring' },
        ],
      },
      { type: 'text', key: 'nice', label: 'A nice thing someone said about me', lines: 2 },
    ],
  },
  {
    id: 'three-good-things', cat: 'strengths', emoji: '🌈', title: 'Three Good Things',
    ages: '6–12', minutes: 10, approach: 'Positive psychology (gratitude)',
    intro: 'Think of three good things that happened. Big or small, they all count.',
    guide: {
      why: 'Noticing good things, and why they happened, builds optimism and a sense of connection.',
      how: 'Works well as a weekly routine. Prompt for small things: a good lunch, a laugh, a sunny walk.',
    },
    blocks: [
      {
        type: 'table', key: 'good', label: 'My good things', rows: 3,
        cols: [{ t: 'Good thing', type: 'text' }, { t: 'Why it happened', type: 'text' }],
      },
      { type: 'text', key: 'thanks', label: 'Someone I’m thankful for, and why', lines: 2 },
      { type: 'draw', key: 'pic', label: 'Draw one of your good things', bg: 'dots', aspect: 1.6 },
    ],
  },

  // ── Play ───────────────────────────────────────────────────────────
  {
    id: 'squiggle-game', cat: 'play', emoji: '〰️', title: 'Squiggle Game',
    ages: '4–12', minutes: 15, approach: 'Play therapy (Winnicott’s squiggle game)',
    intro: 'One person draws a quick squiggle. The other turns it into a picture. Then swap!',
    guide: {
      why: 'A shared drawing game for rapport and for letting themes come up through pictures and stories.',
      how: 'Each person draws in their own color, so turns are easy to see. It’s play, not a test; don’t read too much into any one picture.',
    },
    blocks: [
      { type: 'draw', key: 'sq1', label: 'Round 1', bg: 'blank', aspect: 1.5 },
      { type: 'text', key: 'story1', label: 'What is it? Tell its story.', lines: 2 },
      { type: 'draw', key: 'sq2', label: 'Round 2', bg: 'blank', aspect: 1.5 },
      { type: 'text', key: 'story2', label: 'What is it? Tell its story.', lines: 2 },
    ],
  },
  {
    id: 'free-draw', cat: 'play', emoji: '🎨', title: 'Free Draw Board',
    ages: 'Any', minutes: 'Any length', approach: 'Open play',
    intro: 'Draw anything you like.',
    guide: {
      why: 'An open board for whatever the session needs.',
      how: 'Tic-tac-toe, Pictionary, a family map, a timeline, or just doodling while you talk.',
    },
    blocks: [
      { type: 'draw', key: 'board', label: 'Drawing board', bg: 'blank', aspect: 1.25 },
    ],
  },
];

export const byId = Object.fromEntries(WORKSHEETS.map((w) => [w.id, w]));
export const catById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
