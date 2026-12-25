// Worksheet library.
// Each worksheet is an original digital adaptation of a widely used child or teen
// therapy technique. `approach` names the method; `guide` is for the grown-up.
//
// Age groups: any value can be written as { little, kid, teen } and the right one is
// picked for the child's age group (falling back to the nearest group). A block with
// `bands: [...]` only appears for those groups; a worksheet's `bands` lists which
// groups it's offered for (all three if left out).
//
// Block types (see widgets.js):
//   prompt    { text }                               instructions, with read-aloud
//   heading   { text }
//   callout   { text, tone:'safety'|'info' }          a boxed note
//   text      { key, label, lines, placeholder }     ruled writing lines
//   fields    { items:[{key,label,placeholder}], cols }
//   list      { key, label, count, labels?, placeholder, numbered }
//   checklist { key, label, items:[{e,t}], own, cols }
//   choice    { key, label, options:[{e,t,sub}], multi }
//   sort      { key, label, items:[text], options:[{e,t}] }   one choice per row
//   bingo     { key, label, items:[{e,t}], cols }
//   scale     { key, label, min, max, style:'thermo'|'dots', ends:[low,high] }
//   draw      { key, label, bg, aspect }
//   table     { key, label, cols:[{t,type:'text'|'check'|'num'}], rows, ladder }
//   row       { blocks:[...] }                       side by side on wide screens
//   moodweek  { key, label }
//   breathe   { rounds }                             choice of patterns for older kids
//   guided    { steps:[{e,t,s,tight}], ready, done }  timed steps; s = seconds
//   figure    { art }
//   drawguess { key, deck:[{w,k}], prompts }         game: Pictionary-style
//   tower     { key, questions:{cat:[...]} }         game: Jenga-style questions
//   match     { key, pairs:[{a,b,t}], prompt }        game: memory pairs
//   charades  { key, deck:[{w,e,k}], prompts }        game: act out a secret card
//   trail     { key, cards:{feel,think,do,share}, rest, landing }   game: board game
// A table column can set its width with `w`.

export const BANDS = [
  { id: 'little', name: 'Little kids', short: 'Little', ages: '4–6', min: 4, max: 6 },
  { id: 'kid', name: 'Kids', short: 'Kids', ages: '7–11', min: 7, max: 11 },
  { id: 'teen', name: 'Teens', short: 'Teens', ages: '12–17', min: 12, max: 17 },
];
export const bandById = Object.fromEntries(BANDS.map((b) => [b.id, b]));
const BAND_IDS = new Set(BANDS.map((b) => b.id));
const ALL = ['little', 'kid', 'teen'];

const F = (e, t) => ({ e, t });

const FEELINGS = [
  F('😀', 'Happy'), F('😌', 'Calm'), F('🤩', 'Excited'), F('🥳', 'Proud'), F('🤪', 'Silly'),
  F('😢', 'Sad'), F('😠', 'Mad'), F('😟', 'Worried'), F('😨', 'Scared'), F('😤', 'Frustrated'),
  F('🥺', 'Lonely'), F('😳', 'Embarrassed'), F('😕', 'Confused'), F('😴', 'Tired'),
];
const FEELINGS_LITTLE = [F('😀', 'Happy'), F('😢', 'Sad'), F('😠', 'Mad'), F('😨', 'Scared'), F('😌', 'Calm'), F('🤪', 'Silly')];
const FEELINGS_TEEN = [
  F('😌', 'Content'), F('🙂', 'Okay'), F('🤩', 'Excited'), F('🌱', 'Hopeful'), F('🙏', 'Grateful'),
  F('😟', 'Anxious'), F('😵‍💫', 'Overwhelmed'), F('😩', 'Stressed'), F('😒', 'Irritated'), F('😢', 'Sad'),
  F('🥺', 'Lonely'), F('😶', 'Numb'), F('😑', 'Bored'), F('😳', 'Embarrassed'), F('😴', 'Exhausted'), F('😤', 'Frustrated'),
];

const SIZE_SCALE = [
  { e: '🐜', t: 'Tiny', sub: 'I can fix it fast' },
  { e: '🐭', t: 'Small', sub: 'A little time or help' },
  { e: '🐶', t: 'Medium', sub: 'I need a grown-up' },
  { e: '🐘', t: 'Big', sub: 'Takes a long time to fix' },
  { e: '🦖', t: 'Huge', sub: 'Someone could get hurt' },
];

const SAY_OR_WRITE = { little: 'Say it, and your grown-up can write it', kid: '', teen: '' };

export const CATEGORIES = [
  { id: 'know', name: 'Getting to know you', color: '#F28C28' },
  { id: 'feelings', name: 'Feelings and mood', color: '#E0559A' },
  { id: 'thoughts', name: 'Thoughts', color: '#2E9BDB' },
  { id: 'worries', name: 'Worries and bravery', color: '#7C5CE0' },
  { id: 'anger', name: 'Anger and big feelings', color: '#E5484D' },
  { id: 'calm', name: 'Calm and coping', color: '#3FA45B' },
  { id: 'relationships', name: 'Friends and relationships', color: '#C04ABC' },
  { id: 'changes', name: 'Changes and loss', color: '#5A7D9A' },
  { id: 'support', name: 'Safety and support', color: '#3F5BD9' },
  { id: 'strengths', name: 'Strengths and values', color: '#E8B10F' },
  { id: 'play', name: 'Play', color: '#14A5A0' },
];

export const WORKSHEETS = [
  // ── Getting to know you ────────────────────────────────────────────
  {
    id: 'all-about-me', cat: 'know', emoji: '🌟',
    title: { little: 'All About Me', kid: 'All About Me', teen: 'About Me' },
    minutes: 15, approach: 'Rapport building',
    intro: {
      little: 'Let’s get to know each other! Tell me the things you love.',
      kid: 'Let’s get to know each other. Fill in the things you like!',
      teen: 'A few questions so we can get to know each other. Skip anything you’d rather not answer.',
    },
    guide: {
      why: 'A low-pressure first-session activity that builds rapport and gives you a sense of the young person’s world.',
      how: {
        little: 'Let the child draw and talk while you write. Answer a few yourself to make it a back-and-forth.',
        kid: 'Take turns and answer some yourself. Light self-disclosure lowers pressure. Notice what the child lights up about; those interests make good metaphors later.',
        teen: 'Treat it as a conversation, not a form. Teens engage more when they feel in control, so let them choose which questions to answer and in what order.',
      },
    },
    blocks: [
      { type: 'text', key: 'called', label: 'I like to be called', lines: 1 },
      { type: 'draw', key: 'me', label: { little: 'Draw yourself', kid: 'Draw yourself', teen: 'Draw, doodle or describe yourself' }, bg: 'dots', aspect: 1.4 },
      {
        type: 'fields', cols: 2, items: {
          little: [{ key: 'color', label: '🎨 Favorite color' }, { key: 'food', label: '🍕 Favorite food' }, { key: 'animal', label: '🐾 Favorite animal' }, { key: 'game', label: '🧸 Favorite toy' }],
          kid: [
            { key: 'color', label: '🎨 Favorite color' }, { key: 'food', label: '🍕 Favorite food' },
            { key: 'animal', label: '🐾 Favorite animal' }, { key: 'game', label: '🎮 Favorite game or toy' },
            { key: 'show', label: '📺 Favorite show or book' }, { key: 'good', label: '💪 Something I’m good at' },
          ],
          teen: [
            { key: 'music', label: 'Music I’m listening to' }, { key: 'show', label: 'A show, game or creator I like' },
            { key: 'into', label: 'Something I’m into lately' }, { key: 'good', label: 'Something I’m good at' },
            { key: 'wrong', label: 'Something people get wrong about me' }, { key: 'goal', label: 'Something I want this year' },
          ],
        },
      },
      { type: 'list', key: 'wish', label: { little: 'If I had three wishes…', kid: 'If I had three wishes…', teen: 'Three things I’d change, if I could' }, count: 3, numbered: true },
      { type: 'text', key: 'home', label: { little: 'Who lives at my house?', kid: 'The people (and pets) who live with me', teen: 'Who I live with' }, lines: 2, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'family-animals', cat: 'know', emoji: '🦁', title: 'If My Family Were Animals',
    bands: ['little', 'kid'], minutes: 15, approach: 'Play therapy (family play genogram)',
    intro: { little: 'If everyone in your family was an animal, what would they be? Draw them!', kid: 'Imagine everyone in your family turned into an animal. Which animal would each person be, and why?' },
    guide: {
      why: 'Animals give children a safe distance for showing how they see each person and how the family fits together.',
      how: 'Stay curious and don’t interpret out loud: “Tell me about the lion.” Notice who is close, far apart, big, small or missing. “Family” is whoever the child says it is.',
    },
    blocks: [
      { type: 'draw', key: 'family', label: 'My animal family', bg: 'dots', aspect: 1.3 },
      { type: 'table', key: 'who', label: 'Who is who?', rows: 5, bands: ['kid'], cols: [{ t: 'Person', type: 'text' }, { t: 'Animal', type: 'text' }, { t: 'Because…', type: 'text' }] },
      { type: 'list', key: 'whoL', label: 'Who is who?', count: 4, bands: ['little'], placeholder: 'Grandma is an owl' },
      { type: 'text', key: 'together', label: 'What do the animals like to do together?', lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'fight', label: 'What happens when the animals are upset with each other?', lines: 2, placeholder: SAY_OR_WRITE },
    ],
  },

  // ── Feelings and mood ──────────────────────────────────────────────
  {
    id: 'feelings-check-in', cat: 'feelings', emoji: '🌡️', title: 'Feelings Check-In',
    minutes: 5, approach: 'Emotion identification and scaling (CBT)',
    intro: {
      little: 'How do you feel right now? Tap the face that fits.',
      kid: 'Pick the feelings that fit right now. Then show how big the feeling is.',
      teen: 'Check in with what’s here right now. More than one feeling at once is normal.',
    },
    guide: {
      why: 'Naming and rating feelings makes them concrete and shows that feelings change size.',
      how: {
        little: 'Keep it to a few basic feelings. Make the faces together and point to where the feeling lives in the body.',
        kid: 'Use at the start and end of a session to track shifts. Feeling more than one thing at once is normal; say so out loud.',
        teen: 'A wider feelings vocabulary helps teens tell apart states like stressed, anxious and overwhelmed. Use it to open the session, then follow their lead.',
      },
    },
    blocks: [
      {
        type: 'choice', multi: true,
        key: { little: 'feelL', kid: 'feel', teen: 'feelT' },
        label: { little: 'Right now I feel…', kid: 'Right now I feel… (pick as many as fit)', teen: 'Right now I feel… (pick any)' },
        options: { little: FEELINGS_LITTLE, kid: FEELINGS, teen: FEELINGS_TEEN },
      },
      { type: 'scale', key: 'size', label: { little: 'How big is the feeling?', kid: 'How big is the feeling?', teen: 'How intense is it?' }, min: 0, max: 10, style: 'thermo', ends: { little: ['A little', 'Really big'], kid: ['A tiny bit', 'The biggest ever'], teen: ['Barely there', 'Overwhelming'] } },
      { type: 'text', key: 'why', label: { little: 'What happened?', kid: 'What made me feel this way?', teen: 'What’s behind it?' }, lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'help', label: { little: 'What could help?', kid: 'What could help?', teen: 'What would help right now?' }, lines: 2, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'feelings-faces', cat: 'feelings', emoji: '🙂', title: 'Feelings Faces',
    bands: ['little', 'kid'], minutes: 10, approach: 'Emotion recognition',
    intro: { little: 'Draw a face for each feeling. What does your face do when you feel that way?', kid: 'Draw a face for each feeling, then finish the sentences.' },
    guide: {
      why: 'Recognizing feelings on faces, your own and other people’s, is an early building block of emotional literacy.',
      how: 'Make the faces together in a mirror first, or take turns making a face for the other person to guess.',
    },
    blocks: [
      { type: 'draw', key: 'faces', label: 'Draw the faces', bg: 'faces', aspect: 1.2 },
      { type: 'choice', key: 'most', label: 'Which feeling did I have most today?', options: [F('😀', 'Happy'), F('😢', 'Sad'), F('😠', 'Mad'), F('😨', 'Scared')] },
      {
        type: 'fields', cols: { little: 1, kid: 2 }, items: [
          { key: 'happy', label: '😀 I feel happy when…', placeholder: SAY_OR_WRITE },
          { key: 'sad', label: '😢 I feel sad when…', placeholder: SAY_OR_WRITE },
          { key: 'mad', label: '😠 I feel mad when…', placeholder: SAY_OR_WRITE },
          { key: 'scared', label: '😨 I feel scared when…', placeholder: SAY_OR_WRITE },
        ],
      },
    ],
  },
  {
    id: 'body-map', cat: 'feelings', emoji: '🧍', title: { little: 'Where Do I Feel It?', kid: 'Where Do I Feel It?', teen: 'Body Map' },
    minutes: 10, approach: 'Body mapping and interoceptive awareness',
    intro: {
      little: 'Feelings live in our bodies. Color where you feel your feelings.',
      kid: 'Feelings show up in our bodies. Pick a color for each feeling, then color where you feel it.',
      teen: 'Emotions show up as physical sensations, often before we have words for them. Map where you notice yours.',
    },
    guide: {
      why: 'Noticing body cues is the first step to catching a feeling early, before it gets big.',
      how: {
        little: 'Ask, “When you’re mad, what happens in your hands? Your tummy?” Use one or two colors.',
        kid: 'Ask, “When you feel worried, what happens in your tummy? Your hands? Your face?” Common answers: butterflies, a hot face, tight fists, a lump in the throat.',
        teen: 'Link sensations to emotions, such as a tight chest with anxiety or heavy limbs with low mood. These become early warning signs for coping plans.',
      },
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
      { type: 'text', key: 'notice', label: { little: 'What did I notice?', kid: 'What did I notice?', teen: 'What I noticed' }, lines: 2, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'feelings-heart', cat: 'feelings', emoji: '💗', title: 'My Feelings Heart',
    bands: ['little', 'kid'], minutes: 15, approach: 'Play therapy (color-your-heart technique)',
    intro: { little: 'Pick a color for each feeling. Color your heart to show the feelings inside you.', kid: 'Pick a color for each feeling. Fill the heart to show how much of each feeling is inside you.' },
    guide: {
      why: 'The share of each color gives a picture of the child’s emotional world without needing many words.',
      how: 'Ask about the biggest and smallest parts. Useful after big changes such as a move, a separation or a loss. Repeat later to show change.',
    },
    blocks: [
      {
        type: 'fields', cols: 2, items: {
          little: [{ key: 'c1', label: 'Color 1 is', placeholder: 'e.g. yellow = happy' }, { key: 'c2', label: 'Color 2 is' }, { key: 'c3', label: 'Color 3 is' }],
          kid: [
            { key: 'c1', label: 'Color 1 is', placeholder: 'e.g. yellow = happy' }, { key: 'c2', label: 'Color 2 is' },
            { key: 'c3', label: 'Color 3 is' }, { key: 'c4', label: 'Color 4 is' }, { key: 'c5', label: 'Color 5 is' }, { key: 'c6', label: 'Color 6 is' },
          ],
        },
      },
      { type: 'draw', key: 'heart', label: 'My heart', bg: 'heart', aspect: 1.1 },
      { type: 'text', key: 'story', label: 'The story of my heart', lines: 3, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'mood-week', cat: 'feelings', emoji: '📅', title: { little: 'My Feelings Week', kid: 'My Mood Week', teen: 'Mood Tracker' },
    minutes: '2 minutes a day', approach: 'Mood monitoring',
    intro: { little: 'Each day, tap the face that shows your day.', kid: 'Each day, tap the face that matches your day.', teen: 'Rate each day. Patterns are easier to spot written down than remembered.' },
    guide: {
      why: 'Between-session monitoring turns “I don’t know” into something you can look at together.',
      how: 'Look for patterns: certain days, school versus weekends, before or after activities, sleep or visits.',
    },
    blocks: [
      { type: 'moodweek', key: 'day', label: { little: 'This week', kid: 'This week', teen: 'This week' } },
      { type: 'text', key: 'best', label: { little: 'My best part of the week', kid: 'My best moment this week', teen: 'Best moment this week' }, lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'hard', label: { little: 'A hard part of the week', kid: 'My hardest moment this week', teen: 'Hardest moment this week' }, lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'pattern', label: 'Any patterns? (sleep, school, people, activities)', lines: 2, bands: ['teen'] },
    ],
  },
  {
    id: 'activity-planner', cat: 'feelings', emoji: '🗓️', title: { kid: 'Feel-Good Plan', teen: 'Activity and Mood Planner' },
    bands: ['kid', 'teen'], minutes: 15, approach: 'Behavioral activation',
    intro: {
      kid: 'Doing fun or helpful things can lift our mood, even when we don’t feel like it at first. Let’s plan some!',
      teen: 'When mood is low, waiting until you feel motivated rarely works. Action usually comes first and mood follows. Plan a few things and track what changes.',
    },
    guide: {
      why: 'Behavioral activation schedules enjoyable, purposeful and social activities to break the cycle of withdrawal and low mood. It is a well-supported approach for adolescent depression.',
      how: 'Start small and specific (“walk the dog after school Tuesday”, not “exercise more”). Mix enjoyment, accomplishment and connection. Review the before and after ratings next session.',
    },
    blocks: [
      {
        type: 'checklist', cols: 2, key: { kid: 'ideas', teen: 'ideasT' },
        label: { kid: 'Ideas I’d like to try', teen: 'Ideas (fun, accomplishment, connection)' },
        items: {
          kid: [F('🚲', 'Ride my bike'), F('🎨', 'Make art'), F('🐶', 'Play with a pet'), F('📞', 'Call a friend or relative'), F('🍪', 'Bake with a grown-up'), F('⚽', 'Play outside'), F('🧱', 'Build something'), F('🧹', 'Help with a chore')],
          teen: [F('🚶', 'Walk outside'), F('🎧', 'Make a playlist'), F('💬', 'Message a friend'), F('🍳', 'Cook something'), F('🏀', 'Play a sport'), F('🎸', 'Practice a hobby'), F('🧹', 'Finish one small task'), F('📚', 'Read for 15 minutes')],
        },
        own: 2,
      },
      {
        type: 'table', key: 'plan', rows: 5, label: { kid: 'My plan', teen: 'My plan for this week' },
        cols: {
          kid: [{ t: 'Fun thing', type: 'text' }, { t: 'When', type: 'text' }, { t: 'Mood before 0–10', type: 'num' }, { t: 'Mood after 0–10', type: 'num' }, { t: 'Did it', type: 'check' }],
          teen: [{ t: 'Activity', type: 'text' }, { t: 'Day and time', type: 'text' }, { t: 'Mood before 0–10', type: 'num' }, { t: 'Mood after 0–10', type: 'num' }, { t: 'Done', type: 'check' }],
        },
      },
      { type: 'text', key: 'noticed', label: { kid: 'What I noticed', teen: 'What I noticed about mood and activity' }, lines: 2 },
    ],
  },

  // ── Thoughts ───────────────────────────────────────────────────────
  {
    id: 'thoughts-feelings-actions', cat: 'thoughts', emoji: '🔺', title: 'Thoughts, Feelings, Actions',
    bands: ['kid', 'teen'], minutes: 15, approach: 'CBT cognitive triangle',
    intro: {
      kid: 'What we think, how we feel and what we do are all connected. Let’s look at one moment.',
      teen: 'Thoughts, feelings and behaviors keep influencing each other. Pick one recent moment and pull it apart.',
    },
    guide: {
      why: 'Introduces the cognitive model: changing a thought can change the feeling and the action.',
      how: 'Practice first with a neutral or happy event before a hard one. The second half shows how a different thought leads somewhere new.',
    },
    blocks: [
      { type: 'figure', art: 'triangle' },
      { type: 'text', key: 'what', label: { kid: 'What happened?', teen: 'The situation (just the facts)' }, lines: 2 },
      { type: 'text', key: 'thought', label: { kid: '💭 What I thought', teen: '💭 What went through my mind' }, lines: 2 },
      { type: 'choice', key: { kid: 'felt', teen: 'feltT' }, label: '❤️ How I felt', options: { kid: FEELINGS, teen: FEELINGS_TEEN }, multi: true },
      { type: 'text', key: 'did', label: { kid: '🏃 What I did', teen: '🏃 What I did (or felt like doing)' }, lines: 2 },
      { type: 'heading', text: { kid: 'Now try a different thought', teen: 'Try another way of seeing it' } },
      { type: 'text', key: 'newthought', label: '💡 Another thought I could have', lines: 2 },
      { type: 'text', key: 'newfeel', label: 'How might I feel then?', lines: 1 },
      { type: 'text', key: 'newdo', label: 'What might I do then?', lines: 1 },
    ],
  },
  {
    id: 'thought-detective', cat: 'thoughts', emoji: '🔍', title: { kid: 'Thought Detective', teen: 'Thought Record' },
    bands: ['kid', 'teen'], minutes: 20, approach: 'Cognitive restructuring (CBT)',
    intro: {
      kid: 'Some thoughts play tricks on us. Let’s investigate one like a detective.',
      teen: 'Thoughts aren’t facts. Test one stressful thought against the evidence.',
    },
    guide: {
      why: 'Teaches young people to treat thoughts as guesses to check. Kids get playful names for common thinking traps; teens get the standard names for cognitive distortions.',
      how: 'Gather evidence on both sides before writing a new thought. Aim for a balanced thought, not just a positive one, then re-rate belief in the original thought.',
    },
    blocks: [
      { type: 'text', key: 'thought', label: { kid: '🗯️ The thought I’m investigating', teen: 'The automatic thought' }, lines: 2 },
      { type: 'scale', key: 'believe', label: { kid: 'How much do I believe it?', teen: 'How much do I believe it? (0–10)' }, min: 0, max: 10, style: 'dots', ends: ['Not at all', 'Totally'] },
      {
        type: 'checklist', cols: 1, key: { kid: 'trap', teen: 'trapT' },
        label: { kid: 'Is it a thinking trap?', teen: 'Thinking traps it might be' },
        items: {
          kid: [
            F('🔮', 'Fortune telling: guessing something bad will happen'), F('🧠', 'Mind reading: guessing what others think of me'),
            F('⚫', 'All or nothing: always, never, everyone, nothing'), F('🏔️', 'Making a mountain: making it bigger than it is'),
            F('🏷️', 'Name calling: putting a mean label on myself'), F('🙈', 'Only the bad: ignoring the good stuff'),
            F('📏', 'Should rules: I should, I must, I have to'),
          ],
          teen: [
            F('🌪️', 'Catastrophizing: jumping to the worst outcome'), F('🧠', 'Mind reading: assuming what others think'),
            F('🔮', 'Fortune telling: predicting it will go badly'), F('⚫', 'All-or-nothing thinking: no middle ground'),
            F('🔁', 'Overgeneralizing: one event means it always happens'), F('🏷️', 'Labeling: “I’m a failure,” not “I made a mistake”'),
            F('📏', 'Should statements: rigid rules for myself or others'), F('💓', 'Emotional reasoning: I feel it, so it must be true'),
            F('🙈', 'Discounting the positive: good things “don’t count”'), F('🎯', 'Personalizing: it’s all my fault'),
          ],
        },
      },
      {
        type: 'row', blocks: [
          { type: 'list', key: 'for', label: { kid: 'Clues it’s true', teen: 'Evidence for' }, count: 3 },
          { type: 'list', key: 'against', label: { kid: 'Clues it’s not true', teen: 'Evidence against' }, count: 3 },
        ],
      },
      { type: 'text', key: 'friend', label: 'What would I tell a friend who had this thought?', lines: 2, bands: ['teen'] },
      { type: 'text', key: 'balanced', label: { kid: '🧩 A more helpful thought', teen: 'A more balanced thought' }, lines: 2 },
      { type: 'scale', key: 'believe2', label: 'How much do I believe the old thought now?', min: 0, max: 10, style: 'dots', ends: ['Not at all', 'Totally'] },
    ],
  },
  {
    id: 'helpful-unhelpful', cat: 'thoughts', emoji: '👍', title: { kid: 'Helpful or Unhelpful?', teen: 'Helpful or Unhelpful Self-Talk' },
    bands: ['kid', 'teen'], minutes: 10, approach: 'Self-talk (CBT)',
    intro: {
      kid: 'The things we say to ourselves can help us or hold us back. Sort each one!',
      teen: 'Self-talk shapes how we feel and what we try. Sort these, then rewrite one of your own.',
    },
    guide: {
      why: 'Sorting ready-made statements is an easy entry point to noticing self-talk before working with the young person’s own thoughts.',
      how: 'There are no trick answers. Ask what makes a thought helpful: it’s kind, realistic and points toward action. Finish with one of their own thoughts.',
    },
    blocks: [
      {
        type: 'sort', key: { kid: 's', teen: 'sT' }, label: { kid: 'Helpful or unhelpful?', teen: 'Sort each statement' },
        options: [F('👍', 'Helpful'), F('👎', 'Unhelpful')],
        items: {
          kid: ['I can’t do anything right.', 'I can try again tomorrow.', 'Everyone hates me.', 'Mistakes help me learn.', 'This is too hard, I quit.', 'I can ask for help.', 'I’m going to mess up for sure.', 'I did my best, and that’s enough.'],
          teen: ['If I mess this up, everything is ruined.', 'One bad grade doesn’t define me.', 'They didn’t reply, so they must be mad at me.', 'I can handle being uncomfortable for a while.', 'I should be over this by now.', 'It makes sense that I feel this way.', 'Everyone else has it figured out.', 'I don’t have to be perfect to be worth something.'],
        },
      },
      { type: 'text', key: 'mine', label: { kid: 'An unhelpful thing I sometimes tell myself', teen: 'An unhelpful thought I notice in myself' }, lines: 1 },
      { type: 'text', key: 'rewrite', label: { kid: 'A helpful thing I could say instead', teen: 'A more helpful version' }, lines: 2 },
    ],
  },
  {
    id: 'problem-solver', cat: 'thoughts', emoji: '🧩', title: 'Problem Solver',
    minutes: 15, approach: 'Problem-solving skills training',
    intro: {
      little: 'When we have a problem, we can think of ideas to fix it!',
      kid: 'Big problems get smaller when we take them one step at a time.',
      teen: 'Work through a problem step by step instead of reacting to it.',
    },
    guide: {
      why: 'Builds a repeatable sequence for tackling problems instead of reacting.',
      how: {
        little: 'Keep it to three ideas. Act the ideas out with toys, then pick one together.',
        kid: 'Encourage silly ideas during brainstorming; quantity before quality. Plan a check-in next session to review how it went.',
        teen: 'Have the teen generate options before you offer any. Weigh short-term and long-term consequences. Plan a check-in next session.',
      },
    },
    blocks: [
      { type: 'text', key: 'problem', label: '1. What’s the problem?', lines: { little: 1, kid: 2, teen: 2 }, placeholder: SAY_OR_WRITE },
      { type: 'list', key: 'ideaL', label: '2. My ideas to fix it', count: 3, numbered: true, bands: ['little'], placeholder: SAY_OR_WRITE },
      {
        type: 'table', key: 'ideas', label: { kid: '2. Brainstorm ideas (silly ones count)', teen: '2. Options' }, rows: 4, bands: ['kid', 'teen'],
        cols: {
          kid: [{ t: 'Idea', type: 'text' }, { t: 'Good things', type: 'text' }, { t: 'Not so good', type: 'text' }],
          teen: [{ t: 'Option', type: 'text' }, { t: 'Pros', type: 'text' }, { t: 'Cons', type: 'text' }],
        },
      },
      { type: 'text', key: 'pick', label: { little: '3. The idea I’ll try', kid: '3. The idea I’ll try', teen: '3. What I’ll try' }, lines: 1, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'plan', label: '4. When and how I’ll try it', lines: 2, bands: ['kid', 'teen'] },
      { type: 'choice', key: 'result', label: { little: '4. How did it go?', kid: '5. How did it go?', teen: '5. How did it go?' }, options: [F('👍', 'It worked'), F('🤏', 'Sort of'), F('👎', 'Not yet')] },
      { type: 'text', key: 'learned', label: 'What I learned', lines: 2, bands: ['kid', 'teen'] },
    ],
  },

  // ── Worries and bravery ────────────────────────────────────────────
  {
    id: 'worry-monster', cat: 'worries', emoji: '👾', title: { little: 'My Worry Monster', kid: 'My Worry Monster', teen: 'Talking Back to Worry' },
    minutes: 15, approach: 'Externalizing (narrative therapy, CBT for anxiety)',
    intro: {
      little: 'Worries can be like a bossy little monster. Draw yours and tell it to go away!',
      kid: 'Worries can act like a bossy little monster. Draw yours, give it a name and practice talking back.',
      teen: 'Anxiety has a voice, and it’s usually louder than it is right. Give it a name, notice what it says and practice answering it.',
    },
    guide: {
      why: 'Naming the worry separates it from the young person (“the problem is the problem”) and builds a sense of control.',
      how: {
        little: 'Use a silly voice for the monster and a big brave voice for the child. Shrink the monster by drawing it smaller next time.',
        kid: 'Practice “bossing back” out loud, using a silly voice for the monster. Track its size over weeks as the child gets braver.',
        teen: 'Keep it light without being childish. Notice the worry’s usual predictions and how often they come true.',
      },
    },
    blocks: [
      { type: 'draw', key: 'monster', label: { little: 'My worry monster', kid: 'My worry monster', teen: 'Sketch or symbolize your worry (optional)' }, bg: 'dots', aspect: 1.3 },
      { type: 'text', key: 'name', label: { little: 'My worry monster’s name', kid: 'My worry monster’s name', teen: 'If my worry had a name' }, lines: 1, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'says', label: { little: 'What does it say?', kid: 'What does it whisper to me?', teen: 'What it usually tells me' }, lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'back', label: { little: 'What I say back!', kid: 'What I can say back to it', teen: 'How I can answer it' }, lines: 2, placeholder: { little: 'Go away, worry!', kid: 'Nice try! I can handle this.', teen: 'Thanks, brain. I’ve got this.' } },
      { type: 'scale', key: 'size', label: { little: 'How big is it today?', kid: 'How big is it today?', teen: 'How loud is it today?' }, min: 0, max: 10, style: 'thermo', ends: { little: ['Tiny', 'Giant'], kid: ['Teeny', 'Giant'], teen: ['Quiet', 'Very loud'] } },
    ],
  },
  {
    id: 'problem-size', cat: 'worries', emoji: '📏', title: 'How Big Is My Problem?',
    bands: ['little', 'kid'], minutes: 10, approach: 'Emotional calibration',
    intro: 'Problems come in different sizes. Our reactions can match the size of the problem.',
    guide: {
      why: 'Helps children match the size of their reaction to the actual size of a problem.',
      how: 'Talk about mismatches without shaming. Big feelings are valid; the goal is choosing a response that fits.',
    },
    blocks: [
      { type: 'text', key: 'problem', label: 'My problem', lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'choice', key: 'size', label: 'How big is it really?', options: SIZE_SCALE },
      { type: 'choice', key: 'reaction', label: 'How big was my reaction?', options: SIZE_SCALE },
      { type: 'text', key: 'match', label: 'A reaction that would match the problem', lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'who', label: 'Who could help?', lines: 1, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'circles-of-control', cat: 'worries', emoji: '⭕', title: 'Circles of Control',
    bands: ['kid', 'teen'], minutes: 15, approach: 'Locus of control (CBT, ACT)',
    intro: { kid: 'Some things we can control and some we can’t. Sort your worries into the circles.', teen: 'Rumination burns energy on things you can’t change. Sort what’s on your mind.' },
    guide: {
      why: 'Reduces rumination by moving energy toward what the young person can actually change.',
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
    id: 'brave-ladder', cat: 'worries', emoji: '🪜', title: { little: 'My Brave Steps', kid: 'My Brave Ladder', teen: 'Facing Fears Ladder' },
    minutes: 20, approach: 'Graded exposure (CBT for anxiety)',
    intro: {
      little: 'We can be brave one little step at a time! The easiest step goes at the bottom.',
      kid: 'Big fears can be climbed one step at a time. Easiest step at the bottom, hardest at the top.',
      teen: 'Avoidance keeps anxiety going. Build a ladder of steps from manageable to hard, then work up it.',
    },
    guide: {
      why: 'A fear hierarchy for graded exposure, the core of CBT for anxiety.',
      how: {
        little: 'Keep steps tiny and concrete, and involve the caregiver in practice. Celebrate every step with a sticker.',
        kid: 'Build it together and rate each step 0–10. Start practicing where worry is around 3–4 and repeat a step until worry drops. Check off steps as they are mastered.',
        teen: 'Let the teen own the steps and the pace. Rate expected anxiety before and actual anxiety after; the gap is often the most persuasive evidence.',
      },
    },
    blocks: [
      { type: 'text', key: 'goal', label: '🏆 My big brave goal', lines: 1, placeholder: SAY_OR_WRITE },
      {
        type: 'table', key: 'step', ladder: true,
        rows: { little: 4, kid: 6, teen: 7 },
        label: { little: 'My steps', kid: 'My steps (hardest at the top)', teen: 'Steps (hardest at the top)' },
        cols: {
          little: [{ t: 'Brave step', type: 'text' }, { t: 'Did it ⭐', type: 'check' }],
          kid: [{ t: 'Brave step', type: 'text' }, { t: 'Worry 0–10', type: 'num' }, { t: 'Did it', type: 'check' }],
          teen: [{ t: 'Step', type: 'text' }, { t: 'Expected anxiety 0–10', type: 'num' }, { t: 'Actual 0–10', type: 'num' }, { t: 'Done', type: 'check' }],
        },
      },
      { type: 'text', key: 'reward', label: 'How I’ll celebrate', lines: 1, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'worry-time', cat: 'worries', emoji: '🫙', title: { kid: 'The Worry Jar', teen: 'Worry Time' },
    bands: ['kid', 'teen'], minutes: 15, approach: 'Worry postponement (CBT)',
    intro: {
      kid: 'Worries like to show up all day long. Put them in the jar, and only open it at Worry Time!',
      teen: 'Telling yourself not to worry rarely works. Giving worry a set time does more. Park it now, deal with it then.',
    },
    guide: {
      why: 'Setting worry aside for a short, planned time weakens the habit of worrying all day and separates problems that can be solved from ones that can’t.',
      how: 'Pick the same 10 to 15 minutes each day, not right before bed. When a worry shows up early, note it and come back to it at Worry Time. Many worries feel smaller by then, which is worth pointing out.',
    },
    blocks: [
      { type: 'draw', key: 'jar', label: 'Draw or write your worries in the jar', bg: 'jar', aspect: 1.05, bands: ['kid'] },
      {
        type: 'table', key: 'w', rows: 5, label: { kid: 'Worries in my jar', teen: 'Worries I’m parking' },
        cols: {
          kid: [{ t: 'Worry', type: 'text' }, { t: 'I can do something', type: 'check' }, { t: 'What I’ll do, or “let it go”', type: 'text' }],
          teen: [{ t: 'Worry', type: 'text' }, { t: 'In my control', type: 'check' }, { t: 'Next step, or let it go', type: 'text' }],
        },
      },
      { type: 'fields', cols: 2, items: [{ key: 'when', label: 'My Worry Time is at', placeholder: 'For example, 4:30 after a snack' }, { key: 'where', label: 'Where I’ll do it' }] },
      { type: 'text', key: 'early', label: { kid: 'When a worry pops up early, I’ll tell it…', teen: 'What I’ll say to a worry that shows up early' }, lines: 1, placeholder: { kid: 'Not now! See you at Worry Time.', teen: 'Noted. I’ll get to you at 5.' } },
      { type: 'text', key: 'noticed', label: { kid: 'What happened to my worries by Worry Time?', teen: 'What I noticed by the time I came back to them' }, lines: 2 },
    ],
  },

  // ── Anger and big feelings ─────────────────────────────────────────
  {
    id: 'anger-iceberg', cat: 'anger', emoji: '🧊', title: 'The Anger Iceberg',
    bands: ['kid', 'teen'], minutes: 15, approach: 'Anger as a secondary emotion',
    intro: { kid: 'Anger is often the tip of the iceberg. Underneath, other feelings can be hiding.', teen: 'Anger is what people see. Underneath, there are usually other feelings doing the work.' },
    guide: {
      why: 'Helps young people look underneath anger to the softer feelings driving it, which are easier for others to respond to.',
      how: 'Use a recent angry moment. Write or draw what people saw above the water, then explore what was hiding below.',
    },
    blocks: [
      { type: 'draw', key: 'berg', label: 'My iceberg', bg: 'iceberg', aspect: 1.1 },
      { type: 'text', key: 'seen', label: 'Above the water: what people see when I’m angry', lines: 2 },
      {
        type: 'checklist', key: 'under', label: 'Under the water: feelings that might be hiding', cols: 3, own: 2, items: [
          F('💔', 'Hurt'), F('😨', 'Scared'), F('😳', 'Embarrassed'), F('😒', 'Jealous'), F('🥺', 'Lonely'), F('😴', 'Tired'),
          F('🚪', 'Left out'), F('😞', 'Disappointed'), F('😟', 'Worried'), F('🙈', 'Ashamed'), F('😵‍💫', 'Stressed'), F('🍽️', 'Hungry'),
        ],
      },
      { type: 'text', key: 'talk', label: 'One hidden feeling I could talk about', lines: 2 },
    ],
  },
  {
    id: 'anger-volcano', cat: 'anger', emoji: '🌋', title: 'My Anger Volcano',
    bands: ['little', 'kid'], minutes: 15, approach: 'Anger management: triggers and warning signs',
    intro: { little: 'Anger can bubble up like a volcano. What makes yours rumble?', kid: 'Anger can build up like a volcano. Let’s find out what makes yours rumble and how to cool it down.' },
    guide: {
      why: 'Maps the cycle of trigger, body warning signs and eruption so the child can catch anger early.',
      how: 'Practice the cool-down strategies when calm, so they are ready when needed. Color the volcano to show how full it gets.',
    },
    blocks: [
      { type: 'draw', key: 'volcano', label: 'My volcano', bg: 'volcano', aspect: 1.2 },
      { type: 'list', key: 'trigger', label: 'What makes my volcano rumble?', count: { little: 2, kid: 3 }, placeholder: SAY_OR_WRITE },
      {
        type: 'checklist', key: 'sign', label: 'Warning signs in my body', cols: 2, own: { little: 0, kid: 1 }, items: {
          little: [F('🥵', 'Hot face'), F('✊', 'Tight fists'), F('📢', 'Loud voice'), F('🦶', 'Stomping')],
          kid: [F('🥵', 'Hot face'), F('💓', 'Fast heartbeat'), F('✊', 'Tight fists'), F('😬', 'Clenched jaw'), F('📢', 'Loud voice'), F('🫨', 'Shaky'), F('😢', 'Tears'), F('🦶', 'Stomping')],
        },
      },
      {
        type: 'checklist', key: 'cool', label: 'Ways to cool down before it erupts', cols: 2, own: { little: 0, kid: 1 }, items: {
          little: [F('🌬️', 'Big breaths'), F('🐢', 'Turtle time'), F('🧸', 'Squeeze my teddy'), F('🗣️', 'Tell a grown-up')],
          kid: [F('🌬️', 'Slow breaths'), F('🔟', 'Count to 10'), F('🚶', 'Walk away for a bit'), F('🧸', 'Squeeze something soft'), F('🥤', 'Drink some water'), F('🗣️', 'Tell a grown-up'), F('✏️', 'Draw it out'), F('🤸', 'Jump or move')],
        },
      },
    ],
  },
  {
    id: 'turtle-time', cat: 'anger', emoji: '🐢', title: 'Turtle Time',
    bands: ['little', 'kid'], minutes: 10, approach: 'Turtle technique (self-regulation)',
    intro: { little: 'When a big feeling comes, you can be a turtle! Stop, tuck in, breathe and come out calm.', kid: 'Turtles tuck into their shells to stay safe. You can do the same when a big feeling hits.' },
    guide: {
      why: 'A simple, physical self-calming routine widely taught to young children in social-emotional programs. Children recognize the feeling, stop their body, tuck in and breathe, then come out to choose a solution.',
      how: 'Practice the steps when the child is calm, many times, before expecting them in a hard moment. Act it out with a stuffed turtle and praise every attempt.',
    },
    blocks: [
      {
        type: 'checklist', key: 'steps', label: 'Turtle steps (check each one as we practice)', cols: 1, items: [
          F('😠', 'Notice my big feeling'), F('🛑', 'Stop my body'), F('🐢', 'Tuck into my shell and take three big breaths'), F('💡', 'Come out when I’m calm and think of a good choice'),
        ],
      },
      { type: 'breathe', rounds: 3 },
      { type: 'draw', key: 'turtle', label: 'Draw your turtle in its shell', bg: 'dots', aspect: 1.5 },
      {
        type: 'checklist', key: 'when', label: 'When can I use Turtle Time?', cols: 2, own: 1, items: [
          F('😠', 'When I’m mad'), F('🧸', 'When someone takes my toy'), F('😤', 'When something is hard'), F('🎲', 'When I lose a game'), F('😢', 'When I’m upset'), F('🗣️', 'When someone says something mean'),
        ],
      },
    ],
  },
  {
    id: 'wise-mind', cat: 'anger', emoji: '🧭', title: 'Wise Mind',
    bands: ['teen'], minutes: 15, approach: 'DBT mindfulness skills',
    intro: 'Emotion mind runs on feelings. Reasonable mind runs on facts. Wise mind is where they overlap: it knows what you feel and what makes sense.',
    guide: {
      why: 'Wise mind is a core DBT mindfulness idea and a foundation for the other skills: making decisions from the overlap of emotion and reason, not from either alone.',
      how: 'Use a real recent decision or conflict. Validate the emotion mind view before looking for the wise mind answer; both other minds have something useful to say.',
    },
    blocks: [
      { type: 'draw', key: 'venn', label: 'Fill in the circles (optional)', bg: 'venn', aspect: 1.6 },
      { type: 'text', key: 'situation', label: 'The situation', lines: 2 },
      { type: 'text', key: 'emotion', label: '🔥 Emotion mind says…', lines: 2 },
      { type: 'text', key: 'reason', label: '🧊 Reasonable mind says…', lines: 2 },
      { type: 'text', key: 'wise', label: '🧭 Wise mind says…', lines: 2 },
      {
        type: 'checklist', key: 'find', label: 'Ways I can find wise mind', cols: 2, own: 1, items: [
          F('🌬️', 'Take a slow breath first'), F('⏸️', 'Pause before I reply'), F('🤝', 'Ask what I’d tell a friend'), F('👀', 'Notice the feeling without acting on it'), F('🌙', 'Sleep on it'), F('🚶', 'Step outside for a minute'),
        ],
      },
    ],
  },
  {
    id: 'stoplight', cat: 'anger', emoji: '🚦', title: 'Stop, Think, Go',
    bands: ['little', 'kid'], minutes: 10, approach: 'Impulse control (self-instruction training)',
    intro: { little: 'Red means stop. Yellow means think. Green means go! Let’s practice.', kid: 'When you want to do something fast, picture a traffic light: stop, think of your choices, then go with a good one.' },
    guide: {
      why: 'A short, visual script puts a pause between an urge and an action. It suits children who act first and think later.',
      how: 'Play it with your whole bodies first, like Red Light, Green Light. Then use a real moment from this week. At home, a grown-up can just say “yellow light.”',
    },
    blocks: [
      { type: 'draw', key: 'light', label: { little: 'Color the lights', kid: 'Color the lights and draw what you do at each one' }, bg: 'stoplight', aspect: 1.15 },
      {
        type: 'checklist', key: 'red', label: '🔴 Stop: how I stop my body', cols: 2, own: { little: 0, kid: 1 }, items: [
          F('🧊', 'Freeze like ice'), F('🙌', 'Keep my hands to myself'), F('🌬️', 'Take a big breath'), F('🔟', 'Count to five'),
        ],
      },
      { type: 'text', key: 'moment', label: { little: '🟡 Think: what happened?', kid: '🟡 Think: what happened, and what did I want to do?' }, lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'list', key: 'choices', label: '🟡 What could I do?', count: { little: 2, kid: 3 }, numbered: true, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'go', label: '🟢 Go: the choice I’ll try', lines: 1, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'opposite-action', cat: 'anger', emoji: '🔄', title: 'Opposite Action',
    bands: ['teen'], minutes: 15, approach: 'DBT emotion regulation',
    intro: 'Every emotion comes with an urge. When acting on the urge would make things worse, doing the opposite, all the way, can turn the feeling down.',
    guide: {
      why: 'Opposite action is a DBT emotion regulation skill for times when an emotion doesn’t fit the facts, or when acting on it isn’t effective.',
      how: 'Check the facts first. If the emotion fits and the urge would help (leaving real danger, for example), act on it or solve the problem instead. Practice with a mild emotion before a strong one, and rate it before and after.',
    },
    blocks: [
      { type: 'callout', tone: 'info', text: 'Some opposites: anxious and want to avoid it → go toward it in small steps. Sad and want to shut the door → get up and be near people. Angry and want to attack → step back, soften your voice. Ashamed but did nothing wrong → tell someone safe.' },
      { type: 'text', key: 'what', label: 'What happened', lines: 2 },
      { type: 'fields', cols: 2, items: [{ key: 'emo', label: 'The emotion' }, { key: 'urge', label: 'What it makes me want to do' }] },
      { type: 'scale', key: 'before', label: 'How strong is it now?', min: 0, max: 10, style: 'thermo', ends: ['Barely there', 'Overwhelming'] },
      { type: 'choice', key: 'fit', label: 'If I act on the urge, will it help in the long run?', options: [F('👍', 'Yes, it fits'), F('🤷', 'Not sure'), F('👎', 'It’d make it worse')] },
      { type: 'text', key: 'opp', label: 'The opposite of the urge would be', lines: 2 },
      { type: 'text', key: 'all', label: 'Doing it all the way (face, voice, posture, words)', lines: 2 },
      { type: 'scale', key: 'after', label: 'How strong is it after?', min: 0, max: 10, style: 'thermo', ends: ['Barely there', 'Overwhelming'] },
    ],
  },
  {
    id: 'stress-bucket', cat: 'calm', emoji: '🪣', title: 'My Stress Bucket',
    bands: ['kid', 'teen'], minutes: 15, approach: 'Stress-vulnerability (stress bucket) model',
    intro: {
      kid: 'Stress fills us up like water in a bucket. Coping skills are like taps that let some out before it overflows.',
      teen: 'Everyone has a stress bucket. When it fills faster than it drains, it overflows. Map what fills yours and what lets it out.',
    },
    guide: {
      why: 'A visual model of stress and coping that normalizes overwhelm and makes the case for regular coping, not just crisis coping.',
      how: 'Draw stressors as water and coping as taps. Talk about which taps work quickly and which take longer, and which “taps” are unhelpful (they empty the bucket but refill it later).',
    },
    blocks: [
      { type: 'draw', key: 'bucket', label: 'My bucket', bg: 'bucket', aspect: 1.1 },
      {
        type: 'row', blocks: [
          { type: 'list', key: 'fill', label: { kid: '💧 What fills my bucket', teen: '💧 What fills it' }, count: 4 },
          { type: 'list', key: 'taps', label: { kid: '🚰 Taps that let it out', teen: '🚰 What drains it' }, count: 4 },
        ],
      },
      { type: 'text', key: 'full', label: { kid: 'How I know my bucket is getting full', teen: 'Early signs my bucket is getting full' }, lines: 2 },
    ],
  },

  // ── Calm and coping ────────────────────────────────────────────────
  {
    id: 'coping-toolbox', cat: 'calm', emoji: '🧰', title: { little: 'My Calm-Down Choices', kid: 'My Coping Toolbox', teen: 'My Coping Toolkit' },
    minutes: 15, approach: 'Coping skills',
    intro: { little: 'Tap the things that help you feel better.', kid: 'Check the tools that help you feel better. Add your own!', teen: 'Pick the strategies that actually work for you. Different situations need different tools.' },
    guide: {
      why: 'Builds a personal menu of coping skills across body, mind and connection.',
      how: 'Try a few in session so the young person knows what each feels like. Print a copy for the fridge, backpack or phone photo.',
    },
    blocks: [
      {
        type: 'choice', key: 'littleChoices', label: 'What helps me feel better?', multi: true, bands: ['little'],
        options: [F('🌬️', 'Big breaths'), F('🤗', 'A hug'), F('🧸', 'My teddy'), F('🎵', 'A song'), F('🖍️', 'Drawing'), F('🏃', 'Running'), F('📚', 'A story'), F('💧', 'Water'), F('🛁', 'A bath')],
      },
      {
        type: 'checklist', key: 'body', label: '🌬️ Calm my body', cols: 2, own: 1, bands: ['kid'], items: [
          F('🎈', 'Balloon breathing'), F('🧸', 'Hug a stuffed animal'), F('🛁', 'Warm bath'), F('🧘', 'Stretch'), F('🎧', 'Calm music'),
        ],
      },
      {
        type: 'checklist', key: 'move', label: '🤸 Move my body', cols: 2, own: 1, bands: ['kid'], items: [
          F('🏃', 'Run or race'), F('💃', 'Dance'), F('🚲', 'Ride a bike'), F('⚽', 'Play ball'), F('🦘', 'Jumping jacks'),
        ],
      },
      {
        type: 'checklist', key: 'mind', label: '🧩 Distract my mind', cols: 2, own: 1, bands: ['kid'], items: [
          F('📚', 'Read'), F('🎨', 'Draw or color'), F('🧱', 'Build something'), F('🧮', 'Count things I see'), F('🎲', 'Play a game'),
        ],
      },
      {
        type: 'checklist', key: 'connect', label: '💛 Connect', cols: 2, own: 1, bands: ['kid'], items: [
          F('🗣️', 'Talk to a grown-up'), F('🐶', 'Pet an animal'), F('📞', 'Call a friend'), F('🤗', 'Ask for a hug'), F('💌', 'Write a note'),
        ],
      },
      {
        type: 'checklist', key: 'tCalm', label: 'Calm down', cols: 2, own: 1, bands: ['teen'], items: [
          F('🌬️', 'Paced breathing'), F('🚿', 'Shower'), F('🎧', 'Music'), F('🧘', 'Stretch or yoga'), F('🖐️', '5-4-3-2-1 grounding'),
        ],
      },
      {
        type: 'checklist', key: 'tMove', label: 'Move or get out', cols: 2, own: 1, bands: ['teen'], items: [
          F('🚶', 'Walk'), F('🏀', 'Sport or workout'), F('🌳', 'Get outside'), F('🛹', 'Skate, bike, swim'),
        ],
      },
      {
        type: 'checklist', key: 'tMind', label: 'Shift focus', cols: 2, own: 1, bands: ['teen'], items: [
          F('📓', 'Journal'), F('🎨', 'Make something'), F('🎮', 'Short game break'), F('🍳', 'Cook or bake'), F('🧹', 'Tidy one small thing'),
        ],
      },
      {
        type: 'checklist', key: 'tConnect', label: 'Connect', cols: 2, own: 1, bands: ['teen'], items: [
          F('💬', 'Message a friend'), F('🗣️', 'Talk to someone I trust'), F('🐶', 'Time with a pet'), F('👨‍👩‍👧', 'Hang out with family'),
        ],
      },
      { type: 'list', key: 'top', label: { little: '⭐ My favorite ones', kid: '⭐ My top three tools', teen: 'My top three' }, count: 3, numbered: true, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'coping-bingo', cat: 'calm', emoji: '🎯', title: 'Coping Skills Bingo',
    minutes: 'All week', approach: 'Coping skills practice',
    intro: {
      little: 'Try a calm-down trick and tap its square. Can you get three in a row?',
      kid: 'Try coping skills this week and mark each one you use. Get four in a row for BINGO!',
      teen: 'Try a strategy, mark it. Four in a row is a bingo. The point is finding out what works for you.',
    },
    guide: {
      why: 'Turns between-session practice into a game, which boosts follow-through and helps the young person find which skills actually work.',
      how: 'Introduce in session and try one or two squares together. Review next session: which helped most, and when?',
    },
    blocks: [
      {
        type: 'bingo', key: { little: 'b3', kid: 'b4', teen: 'bT' }, label: 'My bingo card', cols: { little: 3, kid: 4, teen: 4 },
        items: {
          little: [F('🌬️', 'Big breaths'), F('🤗', 'Hug'), F('💧', 'Drink water'), F('🧸', 'Squeeze a toy'), F('🎵', 'Sing'), F('🖍️', 'Draw'), F('🏃', 'Run'), F('📚', 'Read a book'), F('🗣️', 'Tell a grown-up')],
          kid: [
            F('🎈', 'Balloon breathing'), F('🚶', 'Take a walk'), F('📚', 'Read'), F('🎨', 'Draw'), F('🐶', 'Pet an animal'), F('🎧', 'Music'),
            F('🧸', 'Squeeze something'), F('🗣️', 'Talk to someone'), F('🔟', 'Count to 10'), F('💃', 'Dance'), F('🖐️', '5 senses'), F('🧱', 'Build'),
            F('🥤', 'Water'), F('😂', 'Laugh'), F('🧘', 'Stretch'), F('💌', 'Write a note'),
          ],
          teen: [
            F('🌬️', 'Paced breathing'), F('🚶', 'Walk outside'), F('📓', 'Journal'), F('🎧', 'Playlist'), F('💬', 'Text a friend'), F('🚿', 'Shower'),
            F('🧘', 'Stretch'), F('🍳', 'Cook'), F('🖐️', '5-4-3-2-1'), F('🎨', 'Make something'), F('🎮', 'Game break'), F('🧹', 'Tidy one thing'),
            F('🗣️', 'Talk it out'), F('🌙', 'Wind-down routine'), F('🐶', 'Pet time'), F('🙏', '3 good things'),
          ],
        },
      },
      { type: 'text', key: 'best', label: { little: 'The one that helped most', kid: 'The skill that helped most', teen: 'What worked best, and when' }, lines: 2, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'five-senses', cat: 'calm', emoji: '🖐️', title: '5-4-3-2-1 Senses',
    bands: ['kid', 'teen'], minutes: 5, approach: 'Grounding (mindfulness)',
    intro: { kid: 'When worries take over, your senses can bring you back to right now.', teen: 'Anxiety pulls you into the future. Your senses pull you back to now.' },
    guide: {
      why: 'Anchors attention in the present through the senses. Helpful for anxiety, panic and zoning out.',
      how: 'Do it aloud together the first time. Then practice so the young person can use it on their own.',
    },
    blocks: [
      { type: 'list', key: 'see', label: '👀 5 things I can see', count: 5 },
      { type: 'list', key: 'touch', label: '✋ 4 things I can feel', count: 4 },
      { type: 'list', key: 'hear', label: '👂 3 things I can hear', count: 3 },
      { type: 'list', key: 'smell', label: '👃 2 things I can smell', count: 2 },
      { type: 'list', key: 'taste', label: '👅 1 thing I can taste', count: 1 },
      { type: 'scale', key: 'calm', label: 'How calm do I feel now?', min: 0, max: 10, style: 'dots', ends: ['Not calm', 'Very calm'] },
    ],
  },
  {
    id: 'balloon-breathing', cat: 'calm', emoji: '🎈', title: { little: 'Balloon Breathing', kid: 'Balloon Breathing', teen: 'Paced Breathing' },
    minutes: 5, approach: 'Diaphragmatic breathing',
    intro: {
      little: 'Breathe in to fill your balloon tummy. Breathe out slowly to let it go.',
      kid: 'Breathe in slowly to fill your balloon belly. Breathe out even slower to let it go.',
      teen: 'Breathing out for longer than you breathe in tells your nervous system it’s safe to calm down.',
    },
    guide: {
      why: 'Slow belly breathing with a longer out-breath activates the body’s calming response.',
      how: 'Rate before and after so the young person sees the difference. Five breaths is plenty. A hand on the belly helps them feel it rise.',
    },
    blocks: [
      { type: 'scale', key: 'before', label: 'How calm am I before?', min: 0, max: 10, style: 'dots', ends: ['Not calm', 'Very calm'] },
      { type: 'breathe', rounds: { little: 3, kid: 5, teen: 6 } },
      { type: 'scale', key: 'after', label: 'How calm am I after?', min: 0, max: 10, style: 'dots', ends: ['Not calm', 'Very calm'] },
      { type: 'text', key: 'when', label: { little: 'When can I do balloon breathing?', kid: 'When could I use balloon breathing?', teen: 'When could I use this?' }, lines: 2, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'safe-place', cat: 'calm', emoji: '🏝️', title: { little: 'My Safe Place', kid: 'My Safe Place', teen: 'My Calm Place' },
    minutes: 15, approach: 'Calm-place imagery',
    intro: { little: 'Think of a place where you feel safe and happy. Draw it!', kid: 'Imagine a place where you feel safe and calm. It can be real or made up.', teen: 'Picture somewhere you feel calm and safe, real or imagined. The more detail, the easier it is to go back.' },
    guide: {
      why: 'A calm-place image the young person can return to when stressed, used widely in trauma-informed work.',
      how: 'Build rich sensory detail, then pair it with a cue word they can say to call the place up.',
    },
    blocks: [
      { type: 'draw', key: 'place', label: 'Draw your place', bg: 'dots', aspect: 1.4 },
      {
        type: 'fields', cols: 1, items: [
          { key: 'see', label: '👀 I see', placeholder: SAY_OR_WRITE }, { key: 'hear', label: '👂 I hear', placeholder: SAY_OR_WRITE }, { key: 'smell', label: '👃 I smell', placeholder: SAY_OR_WRITE },
          { key: 'feel', label: '✋ I feel', placeholder: SAY_OR_WRITE }, { key: 'taste', label: '😋 I taste', placeholder: SAY_OR_WRITE },
        ],
      },
      { type: 'text', key: 'word', label: 'A word that takes me there', lines: 1, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'muscle-squeeze', cat: 'calm', emoji: '✊', title: { little: 'Squeeze and Let Go', kid: 'Squeeze and Let Go', teen: 'Muscle Relaxation' },
    minutes: 5, approach: 'Progressive muscle relaxation',
    intro: {
      little: 'Squeeze your muscles tight, then let them go all floppy!',
      kid: 'Tight muscles and calm feelings don’t go together. Squeeze each part, then let it go loose like a noodle.',
      teen: 'Stress sits in your muscles. Tensing a group on purpose and then releasing it teaches your body what letting go feels like.',
    },
    guide: {
      why: 'Tensing and releasing muscle groups lowers physical tension and helps young people notice tightness early.',
      how: 'Do it along with them. Squeeze at about three-quarters strength, never so hard it hurts, and skip any part that’s sore or injured. Point out the difference between tight and loose. It works well before bed.',
    },
    blocks: [
      { type: 'scale', key: 'before', label: { little: 'How calm is my body before?', kid: 'How relaxed is my body before?', teen: 'How relaxed is my body before?' }, min: 0, max: 10, style: 'dots', ends: ['Very tight', 'Very relaxed'] },
      {
        type: 'guided', key: 'g',
        ready: { little: 'Sit or lie down, then press start.', kid: 'Sit or lie down somewhere comfy, then press start.', teen: 'Sit back or lie down, uncross your legs, then press start.' },
        done: { little: 'All done! Is your body floppy?', kid: 'All done! How does your body feel now?', teen: 'Done. Notice what’s different from when you started.' },
        steps: {
          little: [
            { e: '⛄', t: 'Make a snowball in your hands. Squeeze, squeeze, squeeze!', s: 8, tight: 1 }, { e: '💧', t: 'Let it melt. Floppy hands.', s: 8 },
            { e: '🌧️', t: 'Rain! Pull your shoulders up to your ears.', s: 8, tight: 1 }, { e: '☀️', t: 'The sun is out. Let your shoulders drop.', s: 8 },
            { e: '🍋', t: 'Taste a sour lemon. Scrunch up your face!', s: 8, tight: 1 }, { e: '😌', t: 'All gone. Let your face go soft.', s: 8 },
            { e: '🏖️', t: 'Push your toes into the sand.', s: 8, tight: 1 }, { e: '🍜', t: 'Now your whole body is a floppy noodle.', s: 10 },
          ],
          kid: [
            { e: '⛄', t: 'Pack a snowball in both hands. Squeeze it tight and hold.', s: 9, tight: 1 }, { e: '💧', t: 'Let it melt. Feel your hands go loose and warm.', s: 10 },
            { e: '💪', t: 'Show off your arm muscles. Bend your elbows and hold.', s: 9, tight: 1 }, { e: '🪶', t: 'Drop your arms. They’re as light as feathers.', s: 10 },
            { e: '🌧️', t: 'It’s raining! Pull your shoulders up to your ears.', s: 9, tight: 1 }, { e: '☀️', t: 'The sun comes out. Let your shoulders slide down.', s: 10 },
            { e: '🍋', t: 'You just bit a lemon. Scrunch up your whole face.', s: 9, tight: 1 }, { e: '😌', t: 'The sour is gone. Smooth out your face and jaw.', s: 10 },
            { e: '🥁', t: 'Make your tummy as hard as a drum.', s: 9, tight: 1 }, { e: '🎈', t: 'Let your tummy go soft and breathe slowly.', s: 10 },
            { e: '🏖️', t: 'Push your feet into warm sand and curl your toes.', s: 9, tight: 1 }, { e: '🍜', t: 'Let everything go. You’re a cooked noodle.', s: 14 },
          ],
          teen: [
            { e: '✊', t: 'Hands and forearms: make fists and hold.', s: 8, tight: 1 }, { e: '🖐️', t: 'Release. Notice the warmth and heaviness.', s: 12 },
            { e: '💪', t: 'Upper arms: bend your elbows and tense.', s: 8, tight: 1 }, { e: '🫳', t: 'Release. Let your arms rest.', s: 12 },
            { e: '⬆️', t: 'Shoulders: raise them toward your ears.', s: 8, tight: 1 }, { e: '⬇️', t: 'Release. Let them drop further than usual.', s: 12 },
            { e: '😖', t: 'Face: squeeze your eyes shut and clench your jaw gently.', s: 8, tight: 1 }, { e: '😌', t: 'Release. Unclench your jaw and smooth your forehead.', s: 12 },
            { e: '🧱', t: 'Stomach: tighten as if you’re bracing.', s: 8, tight: 1 }, { e: '🌬️', t: 'Release with a long breath out.', s: 12 },
            { e: '🦵', t: 'Legs: straighten them and point your toes up.', s: 8, tight: 1 }, { e: '🌊', t: 'Release. Scan from head to feet and let go of anything still tight.', s: 18 },
          ],
        },
      },
      { type: 'scale', key: 'after', label: { little: 'How calm is my body after?', kid: 'How relaxed is my body after?', teen: 'How relaxed is my body after?' }, min: 0, max: 10, style: 'dots', ends: ['Very tight', 'Very relaxed'] },
      { type: 'text', key: 'where', label: { little: 'Which part was the tightest?', kid: 'Where does my body get tight when I’m stressed?', teen: 'Where I hold tension most' }, lines: 1, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'bedtime-plan', cat: 'calm', emoji: '🌙', title: { little: 'My Bedtime Steps', kid: 'My Bedtime Plan', teen: 'Sleep Reset' },
    minutes: 15, approach: 'Healthy sleep habits (behavioral sleep support)',
    intro: {
      little: 'Our bodies like to do the same sleepy things every night. Pick your steps!',
      kid: 'Sleep makes feelings, thinking and playing easier. Build a wind-down plan your body can learn.',
      teen: 'Sleep affects mood, focus and stress more than almost anything else. Pick a few changes to test for a week.',
    },
    guide: {
      why: {
        little: 'A short, predictable routine cues sleep and lowers bedtime worries. The American Academy of Sleep Medicine recommends 10 to 13 hours in 24, naps included, at ages 3 to 5, and 9 to 12 hours at ages 6 to 12.',
        kid: 'A steady wind-down routine cues sleep and leaves less room for bedtime worries. The American Academy of Sleep Medicine recommends 9 to 12 hours at ages 6 to 12.',
        teen: 'Body clocks shift later in the teen years, so habits matter more. The American Academy of Sleep Medicine recommends 8 to 10 hours at ages 13 to 18, and 9 to 12 hours at age 12.',
      },
      how: 'Include a caregiver, since routines need the household’s help. Change one or two things at a time. If snoring, nightmares that keep coming back, or long nights awake continue, suggest a visit to the doctor.',
    },
    blocks: [
      {
        type: 'checklist', key: { little: 'stepsL', kid: 'steps', teen: 'stepsT' }, label: { little: 'My sleepy steps', kid: 'Steps for my wind-down', teen: 'Changes I’m willing to test' }, cols: 2, own: { little: 0, kid: 2, teen: 2 },
        items: {
          little: [F('🛁', 'Bath'), F('👕', 'Pajamas'), F('🪥', 'Brush teeth'), F('📚', 'Story'), F('🤗', 'Hug'), F('🧸', 'Teddy'), F('💡', 'Lights low'), F('🎵', 'Quiet song')],
          kid: [F('📵', 'Screens off an hour before'), F('🛁', 'Bath or shower'), F('🪥', 'Teeth and pajamas'), F('📚', 'Read or listen to a story'), F('🌬️', 'Slow breathing'), F('💡', 'Lights low'), F('🧸', 'Something cozy'), F('📝', 'Tell a grown-up one worry, then leave it')],
          teen: [F('⏰', 'Same wake-up time, weekends too'), F('📵', 'Phone charges outside my room'), F('☕', 'No caffeine after lunch'), F('🌤️', 'Daylight in the morning'), F('🛏️', 'Bed is for sleep, not homework'), F('💡', 'Dim lights for the last hour'), F('📓', 'Write tomorrow’s list, then stop'), F('😴', 'Short naps only, before 4 pm')],
        },
      },
      { type: 'fields', cols: 2, items: [{ key: 'start', label: { little: 'We start at', kid: 'I start winding down at', teen: 'Wind-down starts at' } }, { key: 'lights', label: { little: 'Lights out at', kid: 'Lights out at', teen: 'Lights out at' } }] },
      { type: 'text', key: 'awake', label: { little: 'If I wake up at night, I can…', kid: 'If I can’t sleep, I’ll…', teen: 'If I’m still awake after about 20 minutes, I’ll…' }, lines: 2, placeholder: { little: 'Hug my teddy and take big breaths', kid: 'Breathe slowly, or think of my safe place', teen: 'Get up, do something quiet in dim light, then try again' } },
      {
        type: 'table', key: 'log', rows: 7, label: { kid: 'My sleep week', teen: 'Sleep log' }, bands: ['kid', 'teen'],
        cols: { kid: [{ t: 'Night', type: 'text' }, { t: 'Did my plan', type: 'check' }, { t: 'Morning energy 0–10', type: 'num' }], teen: [{ t: 'Night', type: 'text' }, { t: 'Asleep around', type: 'text' }, { t: 'Up at', type: 'text' }, { t: 'Energy 0–10', type: 'num' }] },
      },
      { type: 'draw', key: 'room', label: 'Draw your cozy bed', bg: 'dots', aspect: 1.5, bands: ['little'] },
    ],
  },
  {
    id: 'sensory-likes', cat: 'calm', emoji: '🎧', title: { little: 'What My Body Likes', kid: 'What My Body Likes', teen: 'My Sensory Profile' },
    minutes: 10, approach: 'Sensory preferences (neurodiversity-affirming)',
    intro: {
      little: 'Some things feel good to our bodies. Some things feel like too much. What about you?',
      kid: 'Everybody’s body likes different sounds, lights and feelings. There are no wrong answers.',
      teen: 'Noise, light, touch and crowds affect people differently. Knowing your own settings helps you plan for hard places and ask for what you need.',
    },
    guide: {
      why: 'Naming sensory likes and limits helps explain some meltdowns and shutdowns, and gives the young person words to ask for a change.',
      how: 'Take every answer as information, not something to fix. Turn “too much” items into small supports at home or school. An occupational therapist can help if these get in the way of daily life.',
    },
    blocks: [
      {
        type: 'sort', key: { little: 'sL', kid: 's', teen: 'sT' }, label: { little: 'How does it feel?', kid: 'How does each one feel?', teen: 'How does each one land for you?' },
        options: [F('😊', 'Love it'), F('🙉', 'Too much'), F('🙂', 'It’s okay')],
        items: {
          little: ['Loud noises', 'Big tight hugs', 'Messy, sticky hands', 'Swinging', 'Bright lights', 'Soft blankets'],
          kid: ['Loud, busy rooms', 'Bright lights', 'Tight hugs', 'Tags and scratchy clothes', 'Messy hands', 'Swinging and spinning', 'Strong smells', 'Crunchy food', 'Quiet corners', 'Being bumped in line'],
          teen: ['Crowded hallways', 'Bright or flickering lights', 'Unexpected touch', 'Certain fabrics', 'Background noise while working', 'Strong smells', 'Heavy blankets or hoodies', 'Movement breaks', 'Silence', 'Music through headphones'],
        },
      },
      {
        type: 'checklist', key: { little: 'hL', kid: 'h', teen: 'hT' }, label: { little: 'What helps when it’s too much?', kid: 'What helps when it’s too much?', teen: 'What helps when it’s too much' }, cols: 2, own: { little: 0, kid: 1, teen: 1 },
        items: {
          little: [F('🎧', 'Headphones'), F('⛺', 'A quiet spot'), F('🤗', 'A squeeze'), F('🧸', 'Something soft'), F('🏃', 'Moving'), F('✋', 'Saying “stop, please”')],
          kid: [F('🎧', 'Headphones'), F('⛺', 'A quiet spot'), F('🕶️', 'Sunglasses or a cap'), F('🪀', 'A fidget'), F('🤸', 'A movement break'), F('✋', 'Asking for a break')],
          teen: [F('🎧', 'Headphones or earplugs'), F('🚪', 'A pass to step out'), F('🕶️', 'Sunglasses or a cap'), F('🪀', 'A fidget'), F('🧥', 'Comfortable layers'), F('💬', 'Telling someone what I need')],
        },
      },
      { type: 'text', key: 'ask', label: { little: 'What I can say when it’s too much', kid: 'What I can say when it’s too much', teen: 'How I could ask for it at school or home' }, lines: 2, placeholder: { little: 'Too loud, please!', kid: 'It’s too loud. Can I take a break?', teen: 'I focus better with headphones. Would that be okay?' } },
    ],
  },
  {
    id: 'my-day', cat: 'calm', emoji: '🗒️', title: { little: 'My Day', kid: 'My Routine Chart' },
    bands: ['little', 'kid'], minutes: 10, approach: 'Visual schedules (behavioral support)',
    intro: { little: 'Let’s see what happens in your day. Tap each thing when it’s done!', kid: 'Pick a tricky part of the day and break it into steps. Check them off each day.' },
    guide: {
      why: 'A visible routine takes the place of repeated reminders. It lowers arguments and helps children with worry, ADHD or autism know what comes next.',
      how: 'Choose one part of the day, such as mornings. Keep steps short and in order, and let the child choose some. Praise the effort as it happens. Print it, or start a fresh copy each week.',
    },
    blocks: [
      { type: 'choice', key: 'am', label: '🌅 Morning', multi: true, bands: ['little'], options: [F('🚽', 'Potty'), F('👕', 'Get dressed'), F('🥣', 'Breakfast'), F('🪥', 'Brush teeth'), F('👟', 'Shoes on'), F('🎒', 'Backpack')] },
      { type: 'choice', key: 'pm', label: '🌙 Night', multi: true, bands: ['little'], options: [F('🍽️', 'Dinner'), F('🧸', 'Tidy toys'), F('🛁', 'Bath'), F('🪥', 'Brush teeth'), F('📚', 'Story'), F('😴', 'Sleep')] },
      { type: 'choice', key: 'part', label: 'Which part of the day?', bands: ['kid'], options: [F('🌅', 'Morning'), F('🏠', 'After school'), F('📚', 'Homework'), F('🌙', 'Bedtime')] },
      {
        type: 'table', key: 'r', rows: 6, label: 'My steps', bands: ['kid'],
        cols: [{ t: 'Step', type: 'text' }, { t: 'Mon', type: 'check', w: '3.6rem' }, { t: 'Tue', type: 'check', w: '3.6rem' }, { t: 'Wed', type: 'check', w: '3.6rem' }, { t: 'Thu', type: 'check', w: '3.6rem' }, { t: 'Fri', type: 'check', w: '3.6rem' }],
      },
      { type: 'text', key: 'then', label: { little: 'When I’m all done, then I can…', kid: 'When my steps are done, I get to…' }, lines: 1, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'hard', label: 'The trickiest step, and what could help', lines: 2, bands: ['kid'] },
    ],
  },

  // ── Friends and relationships ──────────────────────────────────────
  {
    id: 'friendship', cat: 'relationships', emoji: '🤝', title: { little: 'Being a Good Friend', kid: 'Being a Good Friend', teen: 'Green Flags, Red Flags' },
    minutes: 15, approach: { little: 'Social skills', kid: 'Social skills', teen: 'Healthy relationships' },
    intro: {
      little: 'Good friends are kind. What do good friends do?',
      kid: 'Being a good friend takes practice. Let’s look at what good friends do.',
      teen: 'Healthy friendships and relationships have patterns you can learn to spot. Sort these, then think about your own.',
    },
    guide: {
      why: { little: 'Concrete friendship behaviors give young children something to practice.', kid: 'Concrete friendship behaviors give children something to practice, and the sorting builds perspective taking.', teen: 'Spotting healthy and unhealthy relationship patterns supports teens’ autonomy and safety in friendships, dating and online.' },
      how: { little: 'Role-play with toys: sharing, taking turns, saying sorry.', kid: 'Role-play one or two situations. Ask how the other person might feel.', teen: 'Stay curious rather than lecturing. Ask which flags they’ve seen and how they handled it. Follow up on any safety concerns.' },
    },
    blocks: [
      {
        type: 'checklist', key: 'do', label: 'Things good friends do', cols: 2, own: 1, bands: ['little', 'kid'], items: {
          little: [F('🤲', 'Share'), F('🔄', 'Take turns'), F('👂', 'Listen'), F('😊', 'Say nice things'), F('🙏', 'Say sorry'), F('🤗', 'Help when someone is sad')],
          kid: [F('👂', 'Listen'), F('🔄', 'Take turns'), F('🤲', 'Share'), F('🙏', 'Say sorry and mean it'), F('🎉', 'Cheer each other on'), F('🤐', 'Keep secrets that are safe to keep'), F('🤗', 'Include others'), F('😊', 'Say kind things')],
        },
      },
      {
        type: 'sort', key: { little: 'kL', kid: 'k', teen: 'flags' },
        label: { little: 'Kind or unkind?', kid: 'Kind or unkind?', teen: 'Green flag or red flag?' },
        options: { little: [F('😊', 'Kind'), F('😟', 'Unkind')], kid: [F('😊', 'Kind'), F('😟', 'Unkind')], teen: [F('🟢', 'Green flag'), F('🔴', 'Red flag')] },
        items: {
          little: ['Sharing your snack', 'Grabbing a toy', 'Saying “good job!”', 'Pushing in line'],
          kid: ['Asking someone new to play', 'Laughing when someone falls', 'Saying sorry after a mistake', 'Telling a friend’s secret to everyone', 'Taking turns choosing the game', 'Leaving someone out on purpose'],
          teen: ['Respects it when I say no', 'Checks my phone without asking', 'Supports my other friendships', 'Pressures me to do things I’m not okay with', 'Apologizes and changes after a conflict', 'Gets angry if I don’t reply right away', 'Is the same person in private and in public', 'Makes jokes at my expense in front of others'],
        },
      },
      { type: 'draw', key: 'pic', label: 'Draw you and a friend', bg: 'dots', aspect: 1.5, bands: ['little', 'kid'] },
      { type: 'text', key: 'friend', label: { little: 'A friend I like to play with', kid: 'A friend I’d like to get to know better', teen: 'A relationship in my life that feels healthy, and why' }, lines: { little: 1, kid: 1, teen: 2 }, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'change', label: 'Something I’d like to change or say in a relationship', lines: 2, bands: ['teen'] },
    ],
  },
  {
    id: 'dear-man', cat: 'relationships', emoji: '💬', title: 'DEAR MAN: Asking for What I Need',
    bands: ['teen'], minutes: 20, approach: 'DBT interpersonal effectiveness',
    intro: 'A script for asking for something, or saying no, while keeping the relationship and your self-respect. Plan it here, then practice it out loud.',
    guide: {
      why: 'DEAR MAN is a DBT interpersonal effectiveness skill. It structures requests and refusals so teens can advocate for themselves calmly.',
      how: 'Pick a real, moderate-stakes situation (a curfew, a group project, a friend). Script each step, then role-play it, swapping who plays whom.',
    },
    blocks: [
      {
        type: 'fields', cols: 1, items: [
          { key: 'who', label: 'Who I’m talking to' },
          { key: 'want', label: 'What I want from this conversation' },
        ],
      },
      {
        type: 'fields', cols: 1, items: [
          { key: 'd', label: 'D: Describe the situation (just the facts)', placeholder: '“You’ve picked me up late three times this week.”' },
          { key: 'e', label: 'E: Express how I feel (“I feel…”)', placeholder: '“I feel stressed waiting outside.”' },
          { key: 'a', label: 'A: Ask clearly, or say no clearly' },
          { key: 'r', label: 'R: Reinforce (why it’s good for them too)' },
          { key: 'm', label: 'M: Stay mindful (what I’ll do if it goes off topic)' },
          { key: 'a2', label: 'A: Appear confident (how I’ll stand and sound)' },
          { key: 'n', label: 'N: Negotiate (what I could offer or accept)' },
        ],
      },
      { type: 'choice', key: 'result', label: 'After I tried it: how did it go?', options: [F('👍', 'Went well'), F('🤏', 'Partly'), F('👎', 'Not this time'), F('⏳', 'Haven’t tried yet')] },
      { type: 'text', key: 'next', label: 'What I’d try next time', lines: 2 },
    ],
  },
  {
    id: 'i-messages', cat: 'relationships', emoji: '🗣️', title: 'I-Messages',
    bands: ['kid', 'teen'], minutes: 10, approach: 'Assertive communication',
    intro: { kid: '“You always…” can start a fight. “I feel…” helps people listen. Let’s build one!', teen: 'Starting with “you” usually puts people on the defensive. Starting with “I” makes it easier to be heard.' },
    guide: {
      why: 'I-messages give a simple frame for saying what you feel and need without blaming, which lowers conflict at home and with peers.',
      how: 'Practice with a small, real irritation. Say it aloud, then swap roles so they hear how each version lands. Watch for a hidden “you” (“I feel like you’re being mean”).',
    },
    blocks: [
      {
        type: 'sort', key: { kid: 's', teen: 'sT' }, label: 'Easy to hear, or starts a fight?', options: [F('👂', 'Easy to hear'), F('💥', 'Starts a fight')],
        items: {
          kid: ['You never share!', 'I feel left out when I don’t get a turn.', 'You’re so annoying.', 'I’d like some quiet, please.', 'You always ruin everything!', 'I felt sad when you said that.'],
          teen: ['You never listen to me.', 'I feel ignored when you’re on your phone while I talk.', 'You’re overreacting.', 'I need some time before we talk about this.', 'You always take her side.', 'I felt embarrassed when that came up in front of my friends.'],
        },
      },
      { type: 'heading', text: 'Build one about something real' },
      {
        type: 'fields', cols: 1, items: [
          { key: 'feel', label: '💗 I feel…', placeholder: 'one feeling word' },
          { key: 'when', label: '📍 when…', placeholder: { kid: 'what happened, just the facts', teen: 'what happened, just the facts' } },
          { key: 'because', label: '💭 because…' },
          { key: 'need', label: '🙏 I would like…', placeholder: { kid: 'something they could really do', teen: 'something specific and doable' } },
        ],
      },
      { type: 'text', key: 'who', label: 'Who I could say it to, and a good time', lines: 1 },
      { type: 'choice', key: 'went', label: 'How did it go?', options: [F('👍', 'They listened'), F('🤏', 'Sort of'), F('👎', 'Not this time'), F('⏳', 'Haven’t tried yet')] },
    ],
  },
  {
    id: 'my-space', cat: 'relationships', emoji: '🫧', title: { little: 'My Space Bubble', kid: 'My Space Bubble', teen: 'My Boundaries' },
    minutes: 15, approach: { little: 'Personal space and body safety', kid: 'Personal space and body safety', teen: 'Healthy boundaries' },
    intro: {
      little: 'You have a space bubble all around you. You get to choose who comes close!',
      kid: 'Everyone has a space bubble. Some people get hugs, some get high fives, some just get a wave. You decide.',
      teen: 'Boundaries are the limits that keep you comfortable and safe, in person and online. You’re allowed to have them, change them and say them out loud.',
    },
    guide: {
      why: 'Clear language about personal space, consent and safe adults supports social skills and helps protect children.',
      how: {
        little: 'Practice “No, thank you” and “Stop” in a strong voice. Respect the child’s choices with you, too. If a child tells you about unsafe touch, stay calm, believe them, don’t press for details, and follow your reporting duties.',
        kid: 'Practice saying no and hearing no. Different families have different customs, so ask rather than assume. If a child tells you about unsafe touch, stay calm, believe them, don’t press for details, and follow your reporting duties.',
        teen: 'Let the teen name their own limits. Include phones, photos and group chats. If they disclose harm or coercion, stay calm, thank them for telling you, and follow your reporting duties.',
      },
    },
    blocks: [
      { type: 'draw', key: 'bubble', label: { little: 'Who goes in each circle? Draw them!', kid: 'Write or draw who goes in each circle' }, bg: 'rings', aspect: 1.1, bands: ['little', 'kid'] },
      {
        type: 'sort', key: { little: 'okL', kid: 'ok' }, label: 'Okay, or not okay?', options: [F('👍', 'Okay'), F('✋', 'Not okay')], bands: ['little', 'kid'],
        items: {
          little: ['Asking before a hug', 'Pushing to get close', 'Saying “no, thank you” to a kiss', 'Tickling after someone says stop'],
          kid: ['Asking before you hug someone', 'Reading someone’s diary', 'Saying no to a hug, even from family', 'Tickling after someone says stop', 'Standing very close to someone in line', 'Changing your mind'],
        },
      },
      {
        type: 'table', key: 'b', rows: 4, label: 'My limits', bands: ['teen'],
        cols: [{ t: 'Where or with whom', type: 'text' }, { t: 'What’s okay', type: 'text' }, { t: 'What’s not okay', type: 'text' }],
      },
      {
        type: 'checklist', key: 'types', label: 'Limits I want to be clearer about', cols: 2, own: 1, bands: ['teen'], items: [
          F('🫂', 'Touch and personal space'), F('📱', 'My phone and passwords'), F('📸', 'Photos of me'), F('⏰', 'My time and when I reply'), F('🎒', 'Lending things or money'), F('💬', 'Topics I don’t want to discuss'),
        ],
      },
      { type: 'text', key: 'say', label: { little: 'My strong voice says…', kid: 'What I can say when someone gets too close', teen: 'Words I can use' }, lines: { little: 1, kid: 2, teen: 2 }, placeholder: { little: 'Stop! I don’t like that.', kid: 'Please stop. I need some space.', teen: 'I’m not okay with that. / No. / I’ll let you know when I’m ready.' } },
      { type: 'list', key: 'tell', label: { little: 'Grown-ups I can tell', kid: 'Grown-ups I can tell if something doesn’t feel right', teen: 'People I’d go to if someone keeps crossing a line' }, count: { little: 2, kid: 3, teen: 3 }, placeholder: SAY_OR_WRITE },
      {
        type: 'callout', tone: 'safety', text: {
          little: 'My body belongs to me. If a touch feels bad, or someone says to keep it a secret, I tell a grown-up I trust. It’s never my fault.',
          kid: 'My body belongs to me. If a touch feels wrong or someone asks me to keep it secret, I tell a grown-up I trust, and I keep telling until someone helps. It’s never my fault.',
          teen: 'Pressure isn’t consent. If someone crosses a line, it’s not your fault, and you deserve help from someone you trust.',
        },
      },
    ],
  },

  // ── Changes and loss ───────────────────────────────────────────────
  {
    id: 'big-changes', cat: 'changes', emoji: '🧳', title: { little: 'Changes', kid: 'Changes in My Life', teen: 'Navigating a Big Change' },
    minutes: 15, approach: 'Coping with transitions',
    intro: {
      little: 'Sometimes things change. Let’s talk about what’s new and what stays the same.',
      kid: 'Big changes like a move, a new school or a family change can bring lots of feelings. Some things change, and some stay the same.',
      teen: 'Big changes bring up mixed feelings, sometimes all at once. Sort out what’s changing, what isn’t and what support you have.',
    },
    guide: {
      why: 'Naming what is and isn’t changing restores a sense of predictability; children cope better with change when the stable parts are made visible.',
      how: 'Use for moves, new schools, separation or divorce, a new sibling or medical changes. Correct misunderstandings gently, especially self-blame. Involve caregivers in the “what stays the same” list.',
    },
    blocks: [
      { type: 'text', key: 'what', label: { little: 'What is changing?', kid: 'What’s changing', teen: 'What’s changing' }, lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'list', key: 'same', label: { little: 'What stays the same?', kid: 'What stays the same', teen: 'What isn’t changing' }, count: { little: 2, kid: 3, teen: 3 }, placeholder: SAY_OR_WRITE },
      { type: 'choice', key: { little: 'feelL', kid: 'feel', teen: 'feelT' }, label: { little: 'How do I feel about it?', kid: 'How I feel about it (pick any)', teen: 'How I feel about it (pick any)' }, options: { little: FEELINGS_LITTLE, kid: FEELINGS, teen: FEELINGS_TEEN }, multi: true },
      { type: 'list', key: 'questions', label: { little: 'Something I want to ask', kid: 'Questions or worries I have', teen: 'Questions or worries I have' }, count: { little: 1, kid: 3, teen: 3 }, placeholder: SAY_OR_WRITE },
      { type: 'list', key: 'help', label: { little: 'Who helps me?', kid: 'People who can help me', teen: 'Who I can lean on' }, count: 3, placeholder: SAY_OR_WRITE },
      { type: 'draw', key: 'pic', label: { little: 'Draw your new place or what’s next', kid: 'Draw what’s next', teen: 'Sketch what’s next (optional)' }, bg: 'dots', aspect: 1.5 },
    ],
  },
  {
    id: 'two-homes', cat: 'changes', emoji: '🏠', title: { little: 'My Two Homes', kid: 'My Two Homes', teen: 'Living Between Two Homes' },
    minutes: 15, approach: 'Coping with separation or divorce',
    intro: {
      little: 'Some kids have two homes. Let’s draw yours!',
      kid: 'Having two homes can feel good, hard and mixed up, all at once. Let’s look at both.',
      teen: 'Moving between homes comes with logistics and feelings. Sort out what works, what doesn’t and what you’d ask for.',
    },
    guide: {
      why: 'Children adjust better when both homes feel predictable, when they’re kept out of adult conflict, and when they hear clearly that the separation isn’t their fault.',
      how: 'Keep it neutral about both homes, and don’t ask the child to compare parents. Listen for self-blame, for carrying messages or for taking sides. Share ideas with caregivers only with the child’s okay, unless there’s a safety concern.',
    },
    blocks: [
      { type: 'draw', key: 'homes', label: { little: 'Draw who and what is in each home', kid: 'Draw who and what is in each home' }, bg: 'houses', aspect: 1.45, bands: ['little', 'kid'] },
      {
        type: 'row', blocks: [
          { type: 'list', key: 'one', label: { little: 'I like this at one home', kid: 'Things I like at one home', teen: 'What works at one home' }, count: { little: 2, kid: 3, teen: 3 }, placeholder: SAY_OR_WRITE },
          { type: 'list', key: 'two', label: { little: 'I like this at the other', kid: 'Things I like at the other', teen: 'What works at the other' }, count: { little: 2, kid: 3, teen: 3 }, placeholder: SAY_OR_WRITE },
        ],
      },
      { type: 'list', key: 'same', label: { little: 'What’s the same in both?', kid: 'What stays the same in both homes', teen: 'What stays the same wherever I am' }, count: 2, placeholder: SAY_OR_WRITE },
      {
        type: 'checklist', key: { little: 'packL', kid: 'pack', teen: 'packT' }, label: { little: 'What comes with me', kid: 'What helps on switching days', teen: 'What would make switching easier' }, cols: 2, own: { little: 0, kid: 1, teen: 2 },
        items: {
          little: [F('🧸', 'My teddy'), F('🖼️', 'A photo'), F('🛌', 'My blanket'), F('📚', 'A book')],
          kid: [F('📅', 'A calendar I can see'), F('🧸', 'Something special in my bag'), F('🪥', 'My own things in both places'), F('📞', 'Calling the other parent'), F('🎧', 'Quiet time when I arrive'), F('🖼️', 'A photo')],
          teen: [F('📅', 'Knowing the schedule early'), F('🎒', 'Doubles of chargers and basics'), F('🤐', 'Not carrying messages'), F('⏳', 'Time to settle in'), F('🗣️', 'A say in changes'), F('👥', 'Seeing friends from both places')],
        },
      },
      { type: 'text', key: 'hard', label: { little: 'A hard part', kid: 'Something that’s hard about it', teen: 'What’s hardest, and one thing I’d ask for' }, lines: 2, placeholder: SAY_OR_WRITE },
      {
        type: 'callout', tone: 'info', text: {
          little: 'It’s not my fault. My family loves me in both homes.',
          kid: 'This was a grown-up decision. It’s not my fault, I can’t fix it, and I’m allowed to love everyone in my family.',
          teen: 'You didn’t cause this and it isn’t your job to manage it. You don’t have to pick a side.',
        },
      },
    ],
  },
  {
    id: 'remembering', cat: 'changes', emoji: '🕯️', title: 'Remembering Someone Special',
    minutes: 20, approach: 'Grief support',
    intro: {
      little: 'Let’s remember someone special who you miss. It can be a person or a pet.',
      kid: 'When someone we love dies or leaves, remembering them can help. This could be a person or a pet.',
      teen: 'Grief doesn’t follow a schedule. This is a space to remember someone and notice how you’re carrying it.',
    },
    guide: {
      why: 'Making memories concrete and naming mixed feelings supports healthy grieving and continuing bonds with the person or pet who died.',
      how: 'Let the young person lead and set the pace; it’s fine to do part of it and come back. All feelings are welcome, including relief, anger or none at all. Watch for self-blame, and loop in caregivers about how the family remembers.',
    },
    blocks: [
      { type: 'text', key: 'who', label: { little: 'Who I miss', kid: 'Who I’m remembering', teen: 'Who I’m remembering' }, lines: 1, placeholder: SAY_OR_WRITE },
      { type: 'draw', key: 'memory', label: { little: 'Draw a happy memory', kid: 'Draw a favorite memory', teen: 'Draw or describe a memory (optional)' }, bg: 'dots', aspect: 1.4 },
      { type: 'list', key: 'miss', label: { little: 'Things I miss', kid: 'Things I miss', teen: 'What I miss most' }, count: { little: 2, kid: 3, teen: 3 }, placeholder: SAY_OR_WRITE },
      { type: 'choice', key: { little: 'feelL', kid: 'feel', teen: 'feelT' }, label: { little: 'How I feel', kid: 'Feelings I have (all feelings are okay)', teen: 'What I’m feeling (any of these is okay)' }, options: { little: FEELINGS_LITTLE, kid: FEELINGS, teen: FEELINGS_TEEN }, multi: true },
      {
        type: 'checklist', key: 'connect', label: { little: 'Ways to remember', kid: 'Ways to remember and stay connected', teen: 'Ways to stay connected' }, cols: 2, own: 1, items: {
          little: [F('🖼️', 'Look at photos'), F('📖', 'Tell stories'), F('🖍️', 'Draw pictures'), F('🧸', 'Keep something special')],
          kid: [F('🖼️', 'Look at photos'), F('📖', 'Tell stories about them'), F('📦', 'Make a memory box'), F('✉️', 'Write them a letter'), F('📍', 'Visit a special place'), F('🍪', 'Do something they loved')],
          teen: [F('🖼️', 'Photos or videos'), F('📓', 'Write to them'), F('🎵', 'A song that reminds me of them'), F('🗣️', 'Talk with others who knew them'), F('📍', 'A place that feels connected'), F('🌱', 'Carry on something they cared about')],
        },
      },
      { type: 'text', key: 'say', label: { little: 'Something I want to tell them', kid: 'Something I want to tell them', teen: 'Something I’d want to say to them' }, lines: 2, placeholder: SAY_OR_WRITE },
    ],
  },

  // ── Safety and support ─────────────────────────────────────────────
  {
    id: 'helping-hand', cat: 'support', emoji: '✋', title: 'My Helping Hand',
    bands: ['little', 'kid'], minutes: 10, approach: 'Support network and safety planning',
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
        placeholder: { little: 'Say it, and your grown-up can write it', kid: 'Name, and how I reach them' },
      },
      { type: 'text', key: 'when', label: 'Times I might need my helping hand', lines: 2, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'safety-plan', cat: 'support', emoji: '🛟', title: 'My Safety Plan',
    bands: ['teen'], minutes: 30, approach: 'Safety planning (Stanley-Brown structure)',
    intro: 'A plan for getting through a really hard moment, made ahead of time while you’re feeling okay. Fill it in with your therapist, in your own words.',
    guide: {
      why: 'A written, step-by-step crisis plan of warning signs, coping steps and supports, following the structure of the Stanley-Brown Safety Planning Intervention, a recommended practice for young people at risk of suicide.',
      how: 'Complete it together as part of your risk assessment and clinical judgment, never as a stand-alone tool. Use the teen’s own words, involve caregivers as appropriate, discuss making the environment safer, and make sure the teen keeps a copy (print it or photograph it). Review and update it regularly.',
    },
    blocks: [
      { type: 'list', key: 'signs', label: '1. Warning signs: thoughts, feelings or situations that tell me a hard time might be starting', count: 3 },
      { type: 'list', key: 'self', label: '2. Things I can do on my own to get through it', count: 3 },
      { type: 'list', key: 'distract', label: '3. People and places that help take my mind off things', count: 3 },
      { type: 'list', key: 'ask', label: '4. People I can reach out to for help', count: 3, placeholder: 'Name, and how to reach them' },
      {
        type: 'fields', cols: 1, items: [
          { key: 'pro1', label: '5. My therapist or counselor', placeholder: 'Name and number' },
          { key: 'pro2', label: 'Another professional or trusted adult', placeholder: 'Name and number' },
        ],
      },
      { type: 'callout', tone: 'safety', text: '988 Suicide & Crisis Lifeline (US): call or text 988, or chat at 988lifeline.org, any time, day or night. If you’re in danger right now, call 911.' },
      { type: 'text', key: 'space', label: '6. Making my space safer: what I’ll do, and who will help', lines: 2 },
      { type: 'text', key: 'matters', label: '7. The things that matter most to me', lines: 2 },
    ],
  },

  // ── Strengths and values ───────────────────────────────────────────
  {
    id: 'strengths-shield', cat: 'strengths', emoji: '🛡️', title: 'My Strengths Shield',
    bands: ['kid', 'teen'], minutes: 15, approach: 'Strengths-based self-esteem work',
    intro: { kid: 'Everyone has strengths that protect them like a shield. Let’s find yours!', teen: 'Your strengths help you handle hard things, even when you don’t notice them. Make them visible.' },
    guide: {
      why: 'Counters negative self-talk by building a concrete picture of the young person’s strengths.',
      how: 'Ask for evidence: “When were you brave?” Add strengths that others have noticed too.',
    },
    blocks: [
      { type: 'draw', key: 'shield', label: 'Draw in each part of your shield', bg: 'shield', aspect: 0.95 },
      {
        type: 'checklist', key: 'str', label: 'Strengths I have', cols: 3, own: 2, items: [
          F('💛', 'Kind'), F('🦁', 'Brave'), F('😄', 'Funny'), F('🎨', 'Creative'), F('🤝', 'Helpful'), F('🔍', 'Curious'),
          F('💪', 'Hard worker'), F('👫', 'Good friend'), F('🐢', 'Patient'), F('🙌', 'Honest'), F('🌱', 'Never give up'), F('🐶', 'Caring'),
        ],
      },
      { type: 'text', key: 'nice', label: 'A nice thing someone said about me', lines: 2 },
    ],
  },
  {
    id: 'three-good-things', cat: 'strengths', emoji: '🌈', title: 'Three Good Things',
    bands: ['kid', 'teen'], minutes: 10, approach: 'Positive psychology (gratitude)',
    intro: { kid: 'Think of three good things that happened. Big or small, they all count.', teen: 'Write down three things that went well, and why. Small counts.' },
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
      { type: 'draw', key: 'pic', label: 'Draw one of your good things', bg: 'dots', aspect: 1.6, bands: ['kid'] },
    ],
  },
  {
    id: 'values-compass', cat: 'strengths', emoji: '🧭', title: 'My Values Compass',
    bands: ['teen'], minutes: 20, approach: 'Values work (ACT)',
    intro: 'Values are what you want to stand for: directions, not finish lines. Knowing them makes hard choices clearer.',
    guide: {
      why: 'Acceptance and Commitment Therapy uses values to motivate action, even when feelings are hard. For teens, it also supports identity development.',
      how: 'Distinguish values (“being a loyal friend”) from goals (“make the team”). Keep actions small and doable this week. Ask what gets in the way without judging.',
    },
    blocks: [
      {
        type: 'checklist', key: 'vals', label: 'Values that matter to me', cols: 3, own: 2, items: [
          F('👨‍👩‍👧', 'Family'), F('🤝', 'Friendship'), F('🎨', 'Creativity'), F('📚', 'Learning'), F('💪', 'Health'), F('💛', 'Kindness'),
          F('🧗', 'Adventure'), F('⚖️', 'Fairness'), F('🕊️', 'Faith or spirituality'), F('🦅', 'Independence'), F('😄', 'Fun'), F('🙌', 'Honesty'),
          F('🌳', 'Nature'), F('🤲', 'Helping others'), F('🏆', 'Achievement'), F('🎵', 'Music or art'),
        ],
      },
      {
        type: 'table', key: 'steps', label: 'My top three, and one small step for each this week', rows: 3,
        cols: [{ t: 'Value', type: 'text' }, { t: 'Small step this week', type: 'text' }, { t: 'Done', type: 'check' }],
      },
      { type: 'text', key: 'way', label: 'What gets in the way?', lines: 2 },
    ],
  },
  {
    id: 'magic-wand', cat: 'strengths', emoji: '🪄', title: { little: 'My Magic Wand', kid: 'The Magic Wand', teen: 'If Things Were Better' },
    minutes: 15, approach: 'Solution-focused brief therapy (miracle and scaling questions)',
    intro: {
      little: 'Pretend you have a magic wand. You wave it, and tomorrow is a great day! What happens?',
      kid: 'Imagine a magic wand fixed the problem while you were asleep. How would you know in the morning?',
      teen: 'Suppose the problem was sorted overnight, but nobody told you. What would tip you off tomorrow?',
    },
    guide: {
      why: 'The miracle question turns attention from what’s wrong to what the young person wants, in small, visible details. Scaling then finds what’s already working.',
      how: 'Go slowly and ask “What else?” If the wish is impossible, such as a parent coming back, honor it and ask what would feel different. Always ask why the number isn’t lower: that’s where the strengths are.',
    },
    blocks: [
      { type: 'draw', key: 'pic', label: { little: 'Draw your great day', kid: 'Draw the day after the magic', teen: 'Sketch it (optional)' }, bg: 'dots', aspect: 1.5 },
      { type: 'text', key: 'first', label: { little: 'What’s the first thing you see?', kid: 'The first thing I’d notice', teen: 'The first thing I’d notice' }, lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'doing', label: { little: 'What are you doing?', kid: 'What I’d be doing differently', teen: 'What I’d be doing differently' }, lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'text', key: 'who', label: 'Who would notice, and what would they see?', lines: 2, bands: ['kid', 'teen'] },
      { type: 'scale', key: 'now', label: { little: 'How close are we today?', kid: 'If 10 is the magic day, where are things now?', teen: 'If 10 is that day, where are things now?' }, min: 0, max: 10, style: 'dots', ends: { little: ['Far away', 'Almost there'], kid: ['Far from it', 'The magic day'], teen: ['Far from it', 'That day'] } },
      { type: 'text', key: 'why', label: 'Why that number and not a lower one?', lines: 2, bands: ['kid', 'teen'] },
      { type: 'text', key: 'step', label: { little: 'One little thing to try', kid: 'What would one number higher look like?', teen: 'What would one number higher look like?' }, lines: 2, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'kind-to-myself', cat: 'strengths', emoji: '🫶', title: { kid: 'Be a Friend to Me', teen: 'Self-Compassion Break' },
    bands: ['kid', 'teen'], minutes: 10, approach: 'Self-compassion',
    intro: { kid: 'We’re often kinder to our friends than to ourselves. Let’s practice being your own good friend.', teen: 'Being hard on yourself feels motivating, but it mostly makes it harder to try again. Try the tone you’d use with a friend.' },
    guide: {
      why: 'Self-compassion means noticing that something is hard, remembering that everyone struggles, and responding with kindness. In studies of teens, it goes along with less anxiety and low mood.',
      how: 'Start with the friend version; it’s far easier. Then read their own words back to them. If kindness feels fake, aim for fair instead.',
    },
    blocks: [
      { type: 'text', key: 'hard', label: { kid: 'Something that felt hard, or a mistake I made', teen: 'Something I’m being hard on myself about' }, lines: 2 },
      { type: 'text', key: 'mean', label: { kid: 'What I said to myself', teen: 'What my inner critic says' }, lines: 2 },
      { type: 'heading', text: { kid: 'What if it happened to a friend?', teen: 'If this were a friend' } },
      { type: 'text', key: 'friend', label: { kid: 'What I’d say to my friend', teen: 'What I’d say to them, and how I’d say it' }, lines: 2 },
      { type: 'heading', text: 'Now for me' },
      {
        type: 'fields', cols: 1, items: [
          { key: 'one', label: { kid: '1. This is hard because…', teen: '1. Notice it: this is hard because…' } },
          { key: 'two', label: { kid: '2. Other kids feel this way too, like when…', teen: '2. Not just me: other people struggle with this when…' } },
          { key: 'three', label: { kid: '3. A kind thing I can tell myself', teen: '3. Something kind, or at least fair, to tell myself' } },
        ],
      },
      { type: 'choice', key: 'comfort', label: { kid: 'A kind thing I can do for me', teen: 'Something kind I can do' }, multi: true, options: [F('🤗', 'Give myself a hug'), F('🖐️', 'Hand on my heart'), F('🎵', 'Favorite song'), F('🛋️', 'Take a rest'), F('🗣️', 'Tell someone'), F('🔁', 'Try again later')] },
    ],
  },
  {
    id: 'my-goal', cat: 'strengths', emoji: '⛰️', title: { kid: 'My Goal Mountain', teen: 'One Goal, Small Steps' },
    bands: ['kid', 'teen'], minutes: 15, approach: 'Goal setting and if-then planning',
    intro: { kid: 'Big goals are like mountains. You climb them one small step at a time.', teen: 'Pick one thing that matters to you, make the first step almost too small, and plan for what gets in the way.' },
    guide: {
      why: 'Small, specific steps with a time and place, plus a plan for obstacles, make follow-through more likely than a big intention on its own.',
      how: 'The goal has to be theirs. Ask “How confident are you, 0 to 10?” and shrink the first step until it’s at least a 7.',
    },
    blocks: [
      { type: 'text', key: 'goal', label: { kid: '⛰️ My goal', teen: 'My goal' }, lines: 1 },
      { type: 'text', key: 'why', label: { kid: 'Why I want it', teen: 'Why it matters to me' }, lines: 2 },
      { type: 'table', key: 'st', ladder: true, rows: 5, label: { kid: 'My steps (start at the bottom)', teen: 'Steps (start at the bottom)' }, cols: [{ t: 'Small step', type: 'text' }, { t: 'When', type: 'text' }, { t: 'Did it', type: 'check' }] },
      { type: 'fields', cols: 1, items: [{ key: 'if', label: 'If this gets in the way…' }, { key: 'then', label: '…then I’ll' }, { key: 'help', label: 'Who can help or cheer me on' }] },
      { type: 'scale', key: 'sure', label: 'How sure am I that I can do step 1?', min: 0, max: 10, style: 'dots', ends: ['Not sure', 'Totally sure'] },
    ],
  },

  // ── Play ───────────────────────────────────────────────────────────
  {
    id: 'draw-guess', cat: 'play', emoji: '✏️', title: 'Draw & Guess',
    minutes: 15, approach: 'Therapeutic game (feelings and coping vocabulary)',
    intro: {
      little: 'One person draws a secret card. The other person guesses. Then talk about it!',
      kid: 'Draw what’s on your secret card, without words or letters. The other person guesses. Then talk about it!',
      teen: 'Draw the card without words, the other person guesses. Each card has a question to talk about afterwards.',
    },
    guide: {
      why: 'A Pictionary-style game that rehearses feelings, coping and situation vocabulary. The talk prompt after each round turns play into processing, and turn-taking builds rapport.',
      how: 'On two devices, only the drawer sees the card. On one shared screen, the drawer taps Peek while the guesser looks away. Keep the talk prompts brief and follow the child’s lead.',
    },
    blocks: [
      {
        type: 'drawguess', key: 'dg',
        deck: {
          little: [
            { w: 'Happy', k: 'feeling' }, { w: 'Sad', k: 'feeling' }, { w: 'Mad', k: 'feeling' }, { w: 'Scared', k: 'feeling' }, { w: 'Sleepy', k: 'feeling' },
            { w: 'Surprised', k: 'feeling' }, { w: 'Silly', k: 'feeling' }, { w: 'A big hug', k: 'coping' }, { w: 'Blowing bubbles', k: 'coping' },
            { w: 'A puppy', k: 'thing' }, { w: 'The sun', k: 'thing' }, { w: 'A rainbow', k: 'thing' }, { w: 'Ice cream', k: 'thing' },
            { w: 'A thunderstorm', k: 'thing' }, { w: 'My family', k: 'thing' }, { w: 'Going to the park', k: 'situation' },
          ],
          kid: [
            { w: 'Proud', k: 'feeling' }, { w: 'Nervous', k: 'feeling' }, { w: 'Jealous', k: 'feeling' }, { w: 'Lonely', k: 'feeling' },
            { w: 'Excited', k: 'feeling' }, { w: 'Embarrassed', k: 'feeling' }, { w: 'Frustrated', k: 'feeling' }, { w: 'Calm', k: 'feeling' },
            { w: 'Brave', k: 'feeling' }, { w: 'Bored', k: 'feeling' }, { w: 'Taking deep breaths', k: 'coping' }, { w: 'Going for a walk', k: 'coping' },
            { w: 'Talking to a friend', k: 'coping' }, { w: 'Reading a book', k: 'coping' }, { w: 'Listening to music', k: 'coping' },
            { w: 'First day of school', k: 'situation' }, { w: 'Losing a game', k: 'situation' }, { w: 'A birthday party', k: 'situation' },
            { w: 'Making a new friend', k: 'situation' }, { w: 'A scary dream', k: 'situation' },
          ],
          teen: [
            { w: 'Anxious', k: 'feeling' }, { w: 'Overwhelmed', k: 'feeling' }, { w: 'Hopeful', k: 'feeling' }, { w: 'Awkward', k: 'feeling' },
            { w: 'Relieved', k: 'feeling' }, { w: 'Grateful', k: 'feeling' }, { w: 'Stressed', k: 'feeling' }, { w: 'Left out', k: 'feeling' },
            { w: 'Confident', k: 'feeling' }, { w: 'Disappointed', k: 'feeling' }, { w: 'Journaling', k: 'coping' }, { w: 'Making a playlist', k: 'coping' },
            { w: 'Going for a run', k: 'coping' }, { w: 'Texting a friend', k: 'coping' }, { w: 'Taking a nap', k: 'coping' },
            { w: 'A group chat argument', k: 'situation' }, { w: 'Exam week', k: 'situation' }, { w: 'Waiting for a text back', k: 'situation' },
            { w: 'A job interview', k: 'situation' }, { w: 'Starting at a new school', k: 'situation' },
          ],
        },
        prompts: {
          little: { feeling: 'When did you feel {w}? Show your {w} face!', coping: 'Does {w} help you feel better?', thing: 'What do you like about {w}?', situation: 'How would you feel at {w}?' },
          kid: { feeling: 'Tell about a time you felt {w}. Where did you feel it in your body?', coping: 'When could {w} help you?', situation: 'How might someone feel during {w}? What could help?', thing: 'What does {w} make you think of?' },
          teen: { feeling: 'When did you last feel {w}? What was going on?', coping: 'Does {w} work for you? When would you use it?', situation: 'What feelings might come up during {w}? What would help?', thing: 'What does {w} make you think of?' },
        },
      },
    ],
  },
  {
    id: 'talk-tower', cat: 'play', emoji: '🧱', title: 'Talk Tower',
    minutes: 15, approach: 'Therapeutic game (rapport and disclosure)',
    intro: {
      little: 'Take turns pulling a block. Each block has a question. Don’t let the tower fall!',
      kid: 'Take turns pulling a block and answering its question. Choose carefully: a row with too few blocks can’t hold up the tower!',
      teen: 'Pull a block, answer the question (or pass), and it goes on top. Pull the wrong one and the tower tips.',
    },
    guide: {
      why: 'A Jenga-style question game, a popular way to adapt everyday games for therapy. The game structure lowers the pressure of answering personal questions.',
      how: 'Answer questions yourself too, and allow passes; a pass is information as well. The tower follows real stacking rules: a row stands while it keeps its middle block or both outside blocks, pulled blocks go on top, and the top row can’t be pulled. Planning which block is safe is a natural chance to practice slowing down. Colors: pink feelings, orange about me, blue people, green fun, purple wild cards.',
    },
    blocks: [
      {
        type: 'tower', key: 'tt',
        questions: {
          little: {
            feelings: ['What makes you happy?', 'What do you do when you’re sad?', 'What makes you feel scared?', 'Show your angry face!', 'What makes you feel calm?'],
            me: ['What’s your favorite toy?', 'What’s your favorite food?', 'What are you good at?', 'What do you like to play?'],
            people: ['Who gives the best hugs?', 'Who do you play with?', 'Who helps you when you’re sad?', 'Who makes you laugh?'],
            fun: ['Make your best animal noise!', 'What would you do with a magic wand?', 'If you were an animal, what would you be?', 'Do a silly dance!'],
            wild: ['Say something nice to the other player.', 'Ask the other player a question.', 'Give the other player a high five!'],
          },
          kid: {
            feelings: ['What’s something that makes you really happy?', 'When was the last time you felt nervous?', 'What do you do when you feel angry?', 'What helps you calm down?', 'When did you feel proud of yourself?', 'What’s something that’s hard to talk about?'],
            me: ['What’s something you’re good at?', 'What would your perfect day look like?', 'What’s something new you’d like to learn?', 'What’s one thing you’d change about school?', 'What makes you, you?'],
            people: ['Who do you go to when you need help?', 'What makes a good friend?', 'Tell about a time someone was kind to you.', 'Who in your family are you most like?', 'What’s something you wish grown-ups understood?'],
            fun: ['If you had a superpower, what would it be?', 'What would you do with a million dollars?', 'What’s the funniest thing that ever happened to you?', 'If you could be any animal for a day, which one?'],
            wild: ['Ask the other player any question.', 'Give the other player a compliment.', 'Share something you’re looking forward to.'],
          },
          teen: {
            feelings: ['What’s been stressing you out lately?', 'When do you feel most like yourself?', 'What’s an emotion you find hard to show?', 'What helps when you’re having a bad day?', 'What’s a worry most people don’t know you have?', 'When did you last feel proud of yourself?'],
            me: ['What’s something people get wrong about you?', 'What’s a song that matches your mood lately?', 'What’s a goal you’re working toward?', 'What would you do if you knew you couldn’t fail?', 'What’s something you’ve changed your mind about?'],
            people: ['Who do you trust most, and why?', 'What makes a friendship feel safe?', 'What’s something you wish your family understood?', 'Who’s someone you look up to?', 'What’s the best advice anyone gave you?'],
            fun: ['What’s your most useless talent?', 'If you could live anywhere, where?', 'What’s a show or game you’d recommend?', 'Describe your ideal weekend.'],
            wild: ['Ask the other player anything (they can pass).', 'Say one thing you appreciate about the other player.', 'Share one small win from this week.'],
          },
        },
      },
    ],
  },
  {
    id: 'feelings-match', cat: 'play', emoji: '🃏', title: { little: 'Feelings Match', kid: 'Feelings Match', teen: 'Emotion Match' },
    minutes: 10, approach: 'Therapeutic game (emotion vocabulary)',
    intro: {
      little: 'Find the matching faces! Flip two cards at a time.',
      kid: 'Match each face to its feeling word. Flip two cards at a time.',
      teen: 'Match each emotion to what it feels like. Flip two at a time.',
    },
    guide: {
      why: 'A memory game that builds emotion vocabulary. Each match is a natural prompt to talk about a time the young person felt that way.',
      how: 'Take turns flipping. Use the prompt after each match lightly; one or two good conversations beat finishing the board.',
    },
    blocks: [
      {
        type: 'match', key: 'fm',
        pairs: {
          little: [{ a: '😀', b: '😀', t: 'Happy' }, { a: '😢', b: '😢', t: 'Sad' }, { a: '😠', b: '😠', t: 'Mad' }, { a: '😨', b: '😨', t: 'Scared' }, { a: '😴', b: '😴', t: 'Sleepy' }, { a: '🤪', b: '🤪', t: 'Silly' }],
          kid: [{ a: '😀', b: 'Happy', t: 'happy' }, { a: '😢', b: 'Sad', t: 'sad' }, { a: '😠', b: 'Angry', t: 'angry' }, { a: '😟', b: 'Worried', t: 'worried' }, { a: '🥳', b: 'Proud', t: 'proud' }, { a: '😳', b: 'Embarrassed', t: 'embarrassed' }, { a: '😤', b: 'Frustrated', t: 'frustrated' }, { a: '😌', b: 'Calm', t: 'calm' }],
          teen: [
            { a: 'Overwhelmed', b: 'Too much, all at once', t: 'overwhelmed' }, { a: 'Anxious', b: 'Expecting something bad might happen', t: 'anxious' },
            { a: 'Frustrated', b: 'Blocked from something you want', t: 'frustrated' }, { a: 'Lonely', b: 'Wanting more connection', t: 'lonely' },
            { a: 'Jealous', b: 'Wanting what someone else has', t: 'jealous' }, { a: 'Relieved', b: 'A weight lifted', t: 'relieved' },
            { a: 'Content', b: 'Calm and okay with how things are', t: 'content' }, { a: 'Guilty', b: 'Feeling bad about something you did', t: 'guilty' },
          ],
        },
        prompt: { little: 'You found {t}! Show a {t} face.', kid: 'Match! Tell about a time you felt {t}.', teen: 'Match. When did you last feel {t}?' },
      },
    ],
  },
  {
    id: 'kite-trail', cat: 'play', emoji: '🪁', title: 'Kite Trail',
    minutes: 15, approach: 'Therapeutic board game (feelings, thoughts, coping and connection)',
    intro: {
      little: 'Roll and fly your kite up to the sun! Do what each space says.',
      kid: 'Roll, fly your kite along the string and do what the space says. Everyone wins when all the kites land!',
      teen: 'A quick board game with better questions than most. Answer or pass; everyone can pass.',
    },
    guide: {
      why: 'Board games are a mainstay of child therapy: turns, waiting and luck are practice in themselves, and the game carries the questions so you don’t have to.',
      how: 'Play as an equal and answer honestly at a level that fits. Anyone can pass. It’s cooperative, so nobody loses. On one device, take turns rolling; in a live session, each person has their own kite.',
    },
    blocks: [
      {
        type: 'trail', key: 'kt',
        rest: { little: 'Float on a cloud. Take three big breaths together.', kid: 'Float on a rest cloud. Everyone takes three slow breaths together.', teen: 'Pause here. Take one slow breath, and notice your shoulders.' },
        landing: { little: 'Yay! What was your favorite space?', kid: 'Tell everyone the best thing you heard in this game.', teen: 'Name one thing you learned about someone here.' },
        cards: {
          little: {
            feel: ['Show me your happy face!', 'What makes you giggle?', 'When do you feel scared?', 'Show me a mad face. Now a calm face.', 'What makes you feel safe?', 'When did you feel proud?', 'What do you do when you’re sad?', 'Who gives the best hugs?'],
            think: ['What’s something you’re good at?', 'What would you do if a friend was crying?', 'If you spill something, what can you do?', 'What’s a kind thing to say?', 'What can you say if someone takes your toy?', 'What are you looking forward to?', 'If you were the grown-up, what would you make for dinner?', 'What’s a brave thing you did?'],
            do: ['Blow out pretend birthday candles, slowly!', 'Stretch up as tall as a tree.', 'Shake out all your wiggles, then freeze!', 'Walk like a turtle.', 'Give yourself a big hug.', 'Hum your favorite song.', 'Find something blue.', 'Do a happy dance!'],
            share: ['What’s your favorite game?', 'Who do you like to play with?', 'What’s your favorite snack?', 'If you had a pet dragon, what would you name it?', 'What’s your favorite place?', 'What do you like about your family?', 'What’s your favorite animal? Make its sound!', 'What was fun today?'],
          },
          kid: {
            feel: ['When was the last time you felt really proud?', 'What’s something that made you nervous, but you did it anyway?', 'Where in your body do you feel anger first?', 'What’s a feeling that’s hard to talk about?', 'When do you feel most calm?', 'What’s something that hurt your feelings, and what helped?', 'Can you feel two feelings at once? Tell about a time you did.', 'What does it look like when you’re worried?', 'What makes you laugh every time?'],
            think: ['What could you tell yourself when something is hard?', 'Your friend doesn’t say hi. What are three reasons that aren’t about you?', 'What’s a mistake that taught you something?', 'What’s something in your control today?', 'What would you tell a friend who thinks they’re not good at anything?', 'What’s a small problem that felt huge at the time?', 'What’s one thing you’d like to get better at?', 'If your worry could talk, what would it say? What would you answer?', 'What’s a rule you’d change, and why?'],
            do: ['Breathe in for four, and out for six. Do it twice.', 'Squeeze your fists tight for five seconds, then let go.', 'Name five things you can see.', 'Do ten jumping jacks, or ten seated arm circles.', 'Say something kind about yourself out loud.', 'Give someone here a compliment.', 'Make up a silly handshake with another player.', 'Show how you’d ask for a break in a calm voice.', 'Strike a superhero pose for ten seconds.'],
            share: ['Who’s someone you can always go to for help?', 'What makes a good friend?', 'What’s something your family does that you love?', 'What’s something people might not know about you?', 'If you could spend a day with anyone, who would it be?', 'What’s the kindest thing someone did for you?', 'What do you wish grown-ups understood about kids?', 'What’s a perfect Saturday?', 'What’s your favorite thing to do when nobody’s watching?'],
          },
          teen: {
            feel: ['What’s been taking up the most space in your head lately?', 'What does stress look like on you?', 'When did you last feel completely at ease?', 'What feeling do you hide most often?', 'What’s something small that reliably improves your mood?', 'What’s something you’re quietly proud of?', 'What do people misread about how you’re feeling?', 'What helps when you’re overwhelmed? What makes it worse?'],
            think: ['What’s advice you’d give yourself two years ago?', 'What’s a thought you’ve stopped believing?', 'What would you try if you knew nobody would judge you?', 'What’s in your control this week, and what isn’t?', 'What’s a time you changed your mind about someone?', 'What does your inner critic usually say? Is it fair?', 'What’s something you do differently from your friends, and like?', 'What does a good day look like, realistically?'],
            do: ['Drop your shoulders and unclench your jaw. Hold for three breaths.', 'Name three things you can hear right now.', 'Say one true, kind thing about yourself.', 'Text yourself a reminder you’ll need later, or say it out loud.', 'Stretch your neck and wrists for twenty seconds.', 'Practice saying no to something, without explaining why.', 'Describe today in exactly three words.', 'Recommend a song, show or game to someone here.'],
            share: ['Who gets the real version of you?', 'What do you need from a friend when things are bad?', 'What’s a tradition you’d keep if you had your own place?', 'What’s something an adult did that earned your respect?', 'What makes you trust someone?', 'What do you wish people would ask you about?', 'What’s a small thing someone did that stuck with you?', 'Where do you feel you belong?'],
          },
        },
      },
    ],
  },
  {
    id: 'charades', cat: 'play', emoji: '🎭', title: 'Feelings Charades',
    minutes: 10, approach: 'Therapeutic game (emotion expression and recognition)',
    intro: {
      little: 'Pick a secret card. Act it out with no words! Can the other person guess?',
      kid: 'Act out your secret card with your face and body. No talking! The other person guesses.',
      teen: 'Act out the card without words. The question afterwards is the real point.',
    },
    guide: {
      why: 'Showing and reading feelings through faces and bodies builds emotion recognition, and moving around helps children who find sitting and talking hard.',
      how: 'Works in the same room or on a video call. Model big expressions first. On one device, tap Peek while the guesser looks away. Exaggerate, then ask what clues gave it away.',
    },
    blocks: [
      {
        type: 'charades', key: 'ch',
        deck: {
          little: [
            { w: 'Happy', e: '😀', k: 'feeling' }, { w: 'Sad', e: '😢', k: 'feeling' }, { w: 'Mad', e: '😠', k: 'feeling' }, { w: 'Scared', e: '😨', k: 'feeling' },
            { w: 'Surprised', e: '😮', k: 'feeling' }, { w: 'Sleepy', e: '😴', k: 'feeling' }, { w: 'Shy', e: '🙈', k: 'feeling' }, { w: 'Silly', e: '🤪', k: 'feeling' },
            { w: 'Hugging a teddy', e: '🧸', k: 'coping' }, { w: 'Big balloon breath', e: '🎈', k: 'coping' }, { w: 'Being a turtle', e: '🐢', k: 'coping' },
            { w: 'Dropping your ice cream', e: '🍦', k: 'situation' }, { w: 'Opening a present', e: '🎁', k: 'situation' }, { w: 'Hearing thunder', e: '⛈️', k: 'situation' },
          ],
          kid: [
            { w: 'Frustrated', e: '😤', k: 'feeling' }, { w: 'Proud', e: '🥳', k: 'feeling' }, { w: 'Nervous', e: '😬', k: 'feeling' }, { w: 'Embarrassed', e: '😳', k: 'feeling' }, { w: 'Jealous', e: '😒', k: 'feeling' },
            { w: 'Lonely', e: '🥺', k: 'feeling' }, { w: 'Excited', e: '🤩', k: 'feeling' }, { w: 'Confused', e: '😕', k: 'feeling' }, { w: 'Disappointed', e: '😞', k: 'feeling' },
            { w: 'Taking a slow breath', e: '🌬️', k: 'coping' }, { w: 'Counting to ten', e: '🔟', k: 'coping' }, { w: 'Asking for help', e: '🙋', k: 'coping' }, { w: 'Dancing it out', e: '💃', k: 'coping' },
            { w: 'Walking into a new classroom', e: '🏫', k: 'situation' }, { w: 'Losing a game', e: '🎲', k: 'situation' }, { w: 'Waiting for your turn', e: '⏳', k: 'situation' }, { w: 'Finding out a secret', e: '🤫', k: 'situation' },
          ],
          teen: [
            { w: 'Overwhelmed', e: '😵‍💫', k: 'feeling' }, { w: 'Awkward', e: '😬', k: 'feeling' }, { w: 'Relieved', e: '😮‍💨', k: 'feeling' }, { w: 'Left out', e: '🚪', k: 'feeling' }, { w: 'Bored', e: '😑', k: 'feeling' },
            { w: 'Annoyed but hiding it', e: '🙃', k: 'feeling' }, { w: 'Proud but playing it cool', e: '😎', k: 'feeling' }, { w: 'Hopeful', e: '🌱', k: 'feeling' },
            { w: 'Putting your phone away', e: '📵', k: 'coping' }, { w: 'Going for a walk', e: '🚶', k: 'coping' }, { w: 'Setting a boundary', e: '✋', k: 'coping' }, { w: 'Talking to someone you trust', e: '🗣️', k: 'coping' },
            { w: 'Being left on read', e: '💬', k: 'situation' }, { w: 'Giving a presentation', e: '🎤', k: 'situation' }, { w: 'Running into someone you’re avoiding', e: '👀', k: 'situation' }, { w: 'Getting good news', e: '📩', k: 'situation' },
          ],
        },
        prompts: {
          little: { feeling: 'When do you feel {w}?', coping: 'Let’s all try it: {w}!', situation: 'How would you feel?' },
          kid: { feeling: 'What clues showed it was {w}? When have you felt that way?', coping: 'When could you use this one?', situation: 'How would you feel? What could help?' },
          teen: { feeling: 'How can people tell when you feel {w}? Do they get it right?', coping: 'Does this one work for you? When?', situation: 'What would be going through your head? What would you do?' },
        },
      },
    ],
  },
  {
    id: 'squiggle-game', cat: 'play', emoji: '〰️', title: 'Squiggle Game',
    bands: ['little', 'kid'], minutes: 15, approach: 'Play therapy (Winnicott’s squiggle game)',
    intro: 'One person draws a quick squiggle. The other turns it into a picture. Then swap!',
    guide: {
      why: 'A shared drawing game for rapport and for letting themes come up through pictures and stories.',
      how: 'Each person draws in their own color, so turns are easy to see. It’s play, not a test; don’t read too much into any one picture.',
    },
    blocks: [
      { type: 'draw', key: 'sq1', label: 'Round 1', bg: 'blank', aspect: 1.5 },
      { type: 'text', key: 'story1', label: 'What is it? Tell its story.', lines: 2, placeholder: SAY_OR_WRITE },
      { type: 'draw', key: 'sq2', label: 'Round 2', bg: 'blank', aspect: 1.5 },
      { type: 'text', key: 'story2', label: 'What is it? Tell its story.', lines: 2, placeholder: SAY_OR_WRITE },
    ],
  },
  {
    id: 'free-draw', cat: 'play', emoji: '🎨', title: 'Free Draw Board',
    minutes: 'Any length', approach: 'Open play',
    intro: 'Draw anything you like.',
    guide: {
      why: 'An open board for whatever the session needs.',
      how: 'Tic-tac-toe, hangman, a family map, a timeline, or doodling while you talk.',
    },
    blocks: [
      { type: 'draw', key: 'board', label: 'Drawing board', bg: 'blank', aspect: 1.25 },
    ],
  },
];

export const byId = Object.fromEntries(WORKSHEETS.map((w) => [w.id, w]));
export const catById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

// ── Age-group resolution ────────────────────────────────────────────
const SKIP = Symbol('skip');
const isBandObj = (v) => v && typeof v === 'object' && !Array.isArray(v)
  && Object.keys(v).length > 0 && Object.keys(v).every((k) => BAND_IDS.has(k));
const NEAREST = { little: ['little', 'kid', 'teen'], kid: ['kid', 'little', 'teen'], teen: ['teen', 'kid', 'little'] };

function pick(v, band) {
  for (const b of NEAREST[band]) if (b in v) return v[b];
  return undefined;
}

function resolve(v, band) {
  if (Array.isArray(v)) return v.map((x) => resolve(x, band)).filter((x) => x !== SKIP);
  if (isBandObj(v)) return resolve(pick(v, band), band);
  if (v && typeof v === 'object') {
    if (Array.isArray(v.bands) && v.type && !v.bands.includes(band)) return SKIP;
    const out = {};
    for (const [k, x] of Object.entries(v)) out[k] = resolve(x, band);
    return out;
  }
  return v;
}

export const bandsOf = (ws) => ws.bands || ALL;
export const offers = (ws, band) => bandsOf(ws).includes(band);

// The best age group to show a worksheet in, given a preferred one.
export function bestBand(ws, preferred = 'kid') {
  const offered = bandsOf(ws);
  for (const b of NEAREST[preferred] || NEAREST.kid) if (offered.includes(b)) return b;
  return offered[0];
}

const cache = new Map();
// A worksheet with every age-dependent value resolved for one age group.
export function sheetFor(ws, band) {
  const w = typeof ws === 'string' ? byId[ws] : ws;
  const b = bestBand(w, band);
  const k = `${w.id}|${b}`;
  if (!cache.has(k)) {
    const { bands, ...rest } = w;
    cache.set(k, { ...resolve(rest, b), bands: bandsOf(w), band: b });
  }
  return cache.get(k);
}

export function agesText(bands) {
  const list = BANDS.filter((b) => bands.includes(b.id));
  if (list.length === 1) return `${list[0].name}, ${list[0].ages}`;
  return `Ages ${list[0].min}–${list[list.length - 1].max}`;
}
