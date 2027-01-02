// Every game in the app. To add one: make games/<id>/index.html, draw art/<id>.svg,
// and add a line here. List any extra files it needs in `files`. The home screen and offline storage both read this list.
self.GAMES = [
  { id: 'color-mixing', name: 'Color mixing', color: '#ffd51c', ink: '#22223a' },
  { id: 'finger-painting', name: 'Finger painting', color: '#1f5cd8', ink: '#ffffff' },
  { id: 'letter-train', name: 'Letter train', color: '#ffb3c7', ink: '#22223a', files: ['scene.js', 'things.js', 'glyphs.js', 'three.module.min.js', 'three.core.min.js', ...[
    ...[...'satpinmdgoceruhbfljvwyz'].flatMap(s => [`sound-${s}`, `goes-${s}`]),
    ...'sun sock saturn apple ant astronaut taxi tent turtle pig pizza penguin igloo iguana ink nest nut net moon mouse mushroom dog duck dinosaur goat gift ghost octopus olive ostrich cat car cake egg elephant engine rocket robot rabbit umbrella up underpants hat house helicopter bus boat ball fish fox fire lion ladder lemon jet jam jellyfish van volcano vase worm watermelon wheel yoyo yarn yak zebra zipper zero'.split(' '),
    'which', 'starts', 'aboard',
  ].map(f => `voice/${f}.mp3`)] },
  { id: 'rocket-countdown', name: 'Rocket countdown', color: '#7a35b0', ink: '#ffffff', files: [
    ...Array.from({ length: 20 }, (_, i) => i + 1).flatMap(n => [`find-${n}`, `thats-${n}`, `name-${n}`]),
    ...'moon mercury venus mars jupiter saturn uranus neptune'.split(' ').flatMap(p => [p, `made-it-${p}`]),
    'launch', 'blast-off', 'all', 'mission-order', 'mission-mixed', 'mission-clouds', 'mission-aliens',
    'how-many', 'count-them', 'new-number',
  ].map(f => `voice/${f}.mp3`) },
  { id: 'star-shapes', name: 'Star shapes', color: '#0f766e', ink: '#ffffff', files: ['shapes.js', ...[
    ...Array.from({ length: 30 }, (_, i) => i + 1).flatMap(n => [`find-${n}`, `thats-${n}`, `name-${n}`]),
    ...'star house cassiopeia ice-cream crown big-dipper sailboat fish heart moon tree cat duck rocket whale car ufo butterfly plane robot castle dinosaur octopus train'.split(' '),
    'start', 'all',
  ].map(f => `voice/${f}.mp3`)] },
];
