// Suggested session plans. Each track is an ordered set of sessions built on the
// usual arc of child and teen therapy: build the relationship, learn about feelings
// and the body, practice coping skills, work with thoughts and behavior, then
// consolidate. Activities can differ by age group ({ little, kid, teen }); any
// activity not offered for the child's age group is dropped.

export const TRACKS = [
  {
    id: 'start', name: 'Getting started',
    about: 'Build trust, a shared feelings vocabulary and a first set of coping skills.',
    sessions: [
      { title: 'Getting to know each other', goal: 'Build rapport and learn about the child’s world.', items: ['all-about-me', 'talk-tower'], home: 'Share one answer from All About Me with someone at home.' },
      { title: 'Naming feelings', goal: 'Grow feelings vocabulary and notice that feelings come in sizes.', items: ['feelings-check-in', { little: 'feelings-faces', kid: 'feelings-match', teen: 'feelings-match' }], home: 'Do a quick feelings check-in once a day.' },
      { title: 'Feelings in the body', goal: 'Connect feelings to body clues and learn one calming skill.', items: ['body-map', 'balloon-breathing'], home: 'Practice slow breathing at bedtime.' },
      { title: 'Building a coping toolbox', goal: 'Choose skills to try between sessions.', items: ['coping-toolbox', 'coping-bingo'], home: 'Try squares on the bingo card this week.' },
    ],
  },
  {
    id: 'worries', name: 'Worries and anxiety',
    about: 'Coping skills first, then step-by-step brave practice. This is the order CBT programs for child anxiety follow.',
    sessions: [
      { title: 'Getting started', goal: 'Build rapport and map what worry looks like for this child.', items: ['all-about-me', 'feelings-check-in'], home: 'Notice one worried moment and tell a grown-up.' },
      { title: 'Body clues', goal: 'Recognize how worry shows up in the body.', items: ['body-map', { little: 'feelings-faces', kid: 'stress-bucket', teen: 'stress-bucket' }], home: 'Spot one body clue this week.' },
      { title: 'Calming the body', goal: 'Practice breathing and a calm place to use when worry rises.', items: ['balloon-breathing', 'safe-place'], home: 'Practice breathing once a day, even when calm.' },
      { title: 'Meeting the worry', goal: 'Name and externalize the worry and practice talking back.', items: ['worry-monster', { little: 'turtle-time', kid: 'circles-of-control', teen: 'circles-of-control' }], home: 'Boss back the worry once this week.' },
      { title: 'Catching worried thoughts', goal: 'Notice and test anxious thoughts.', items: [{ little: 'problem-size', kid: 'thought-detective', teen: 'thought-detective' }, 'helpful-unhelpful'], home: 'Catch one worried thought and write a helpful one.' },
      { title: 'Solving problems', goal: 'Shift from worrying to doing.', items: ['problem-solver', 'five-senses'], home: 'Try the plan from Problem Solver.' },
      { title: 'Planning brave steps', goal: 'Build a ladder of small, doable brave steps.', items: ['brave-ladder'], home: 'Practice the first step on the ladder a few times.' },
      { title: 'Climbing and celebrating', goal: 'Review progress, keep climbing and celebrate courage.', items: ['brave-ladder', { little: 'draw-guess', kid: 'strengths-shield', teen: 'strengths-shield' }], home: 'Keep practicing the next step up.' },
    ],
  },
  {
    id: 'anger', name: 'Anger and big feelings',
    about: 'Notice the build-up early, cool down, then solve the problem. For teens, this track uses DBT skills.',
    sessions: [
      { title: 'Getting started', goal: 'Build rapport and understand what big feelings look like for this child.', items: ['all-about-me', 'feelings-check-in'], home: 'Notice one time a big feeling showed up.' },
      { title: 'What’s under the anger', goal: 'Find the feelings and body clues underneath anger.', items: [{ little: 'anger-volcano', kid: 'anger-iceberg', teen: 'anger-iceberg' }, 'body-map'], home: 'Notice one hidden feeling under anger.' },
      { title: 'Catching it early', goal: 'Spot warning signs before the eruption.', items: [{ little: 'turtle-time', kid: 'anger-volcano', teen: 'stress-bucket' }], home: 'Notice an early warning sign and pause.' },
      { title: 'Cooling down', goal: 'Practice calming skills until they’re automatic.', items: [{ little: 'balloon-breathing', kid: 'coping-toolbox', teen: 'wise-mind' }, 'coping-bingo'], home: 'Use one cool-down skill when calm, once when upset.' },
      { title: 'Right-size reactions', goal: 'Match reactions to the size of the problem and plan a better response.', items: [{ little: 'problem-size', kid: 'problem-size', teen: 'helpful-unhelpful' }, 'problem-solver'], home: 'Try the plan from Problem Solver.' },
      { title: 'Speaking up and repairing', goal: 'Practice saying what you need and repairing after conflict.', items: [{ little: 'friendship', kid: 'friendship', teen: 'dear-man' }, { little: 'draw-guess', kid: 'strengths-shield', teen: 'strengths-shield' }], home: 'Use a calm voice to ask for something.' },
    ],
  },
  {
    id: 'mood', name: 'Low mood', bands: ['kid', 'teen'],
    about: 'Get active first, then work with thoughts and values. Based on behavioral activation and CBT for depression.',
    sessions: [
      { title: 'Getting started', goal: 'Build rapport and start tracking mood.', items: ['all-about-me', 'mood-week'], home: 'Fill in the mood tracker each day.' },
      { title: 'Action comes first', goal: 'Plan small enjoyable and meaningful activities.', items: ['activity-planner', 'feelings-check-in'], home: 'Do two planned activities and rate mood before and after.' },
      { title: 'Noticing what’s good', goal: 'Practice noticing positive moments and coping.', items: ['three-good-things', 'coping-bingo'], home: 'Write three good things on three days.' },
      { title: 'Thoughts that drag us down', goal: 'Notice and question low-mood thinking.', items: ['thoughts-feelings-actions', 'helpful-unhelpful'], home: 'Catch one unhelpful thought and rewrite it.' },
      { title: 'What matters to me', goal: 'Connect actions to strengths and values.', items: [{ kid: 'strengths-shield', teen: 'values-compass' }, 'thought-detective'], home: 'Take one small step toward something that matters.' },
      { title: 'Staying well', goal: 'Plan for hard days and know who to turn to.', items: ['coping-toolbox', { kid: 'helping-hand', teen: 'safety-plan' }], home: 'Keep the coping plan somewhere easy to find.', note: 'If there are safety concerns, complete a safety plan right away rather than waiting for this session.' },
    ],
  },
  {
    id: 'changes', name: 'Grief and big changes',
    about: 'Make room for every feeling, keep memories close and lean on support.',
    sessions: [
      { title: 'Getting started and feeling safe', goal: 'Build rapport and a calm place to come back to.', items: ['all-about-me', 'safe-place'], home: 'Visit the calm place in your imagination once a day.' },
      { title: 'All the feelings', goal: 'Show that mixed feelings are normal and welcome.', items: [{ little: 'feelings-heart', kid: 'feelings-heart', teen: 'feelings-check-in' }, 'body-map'], home: 'Notice one feeling each day.' },
      { title: 'What’s changing', goal: 'Sort what’s changing from what’s staying the same.', items: ['big-changes', { little: 'worry-monster', kid: 'circles-of-control', teen: 'circles-of-control' }], home: 'Ask one of your questions with a grown-up.' },
      { title: 'Remembering', goal: 'Keep memories close and find ways to stay connected.', items: ['remembering', { little: 'squiggle-game', kid: 'squiggle-game', teen: 'stress-bucket' }], home: 'Try one way of remembering from the list.' },
      { title: 'My support team', goal: 'Name who helps and what helps.', items: [{ little: 'helping-hand', kid: 'helping-hand', teen: 'coping-toolbox' }, { little: 'coping-toolbox', kid: 'strengths-shield', teen: 'three-good-things' }], home: 'Reach out to someone on your support team.' },
    ],
  },
  {
    id: 'friends', name: 'Friendships and relationships',
    about: 'Reading feelings, flexible thinking and speaking up, practiced through play.',
    sessions: [
      { title: 'Getting started', goal: 'Build rapport through play.', items: ['all-about-me', 'talk-tower'], home: 'Ask a friend or family member one Talk Tower question.' },
      { title: 'Reading feelings', goal: 'Recognize feelings in yourself and others.', items: ['feelings-match', { little: 'feelings-faces', kid: 'feelings-check-in', teen: 'feelings-check-in' }], home: 'Guess how a character in a show is feeling.' },
      { title: 'Being a good friend', goal: 'Practice friendship skills and spot healthy patterns.', items: ['friendship', 'draw-guess'], home: 'Do one kind thing for a friend.' },
      { title: 'Thinking it through', goal: 'Handle social bumps with flexible thinking.', items: [{ little: 'problem-size', kid: 'helpful-unhelpful', teen: 'helpful-unhelpful' }, 'problem-solver'], home: 'Use Problem Solver for one friendship problem.' },
      { title: 'Speaking up', goal: 'Ask for what you need calmly and confidently.', items: [{ little: 'turtle-time', kid: 'circles-of-control', teen: 'dear-man' }, { little: 'squiggle-game', kid: 'strengths-shield', teen: 'strengths-shield' }], home: 'Practice saying what you need once this week.' },
    ],
  },
];

export const trackById = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
