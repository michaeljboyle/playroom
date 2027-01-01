// Every game in the app. To add one: make games/<id>/index.html, draw art/<id>.svg,
// and add a line here. List any extra files it needs in `files`. The home screen and offline storage both read this list.
self.GAMES = [
  { id: 'color-mixing', name: 'Color mixing', color: '#ffd51c', ink: '#22223a' },
  { id: 'finger-painting', name: 'Finger painting', color: '#1f5cd8', ink: '#ffffff' },
  { id: 'letter-train', name: 'Letter train', color: '#ffb3c7', ink: '#22223a', files: [
    ...[...'abcdefghijklmnopqrstuvwxyz', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap(s => [`find-${s}`, `thats-${s}`, `name-${s}`]),
    ...'sun jet moon star bus van sky dog flag taxi train plane rocket wheel zoo queen'.split(' '),
    'count-1-3', 'count-1-5', 'count-4-6', 'count-5-8', 'count-6-10', 'count-1-10', 'aboard', 'your-name',
  ].map(f => `voice/${f}.mp3`) },
];
