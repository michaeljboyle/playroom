# Future game ideas

Games for learning to recognize letters and numbers, themed on space, airplanes and trains. Letter Train, Rocket Countdown and Star Shapes are built; the rest are not.

For all of them: work on about 4 letters or numbers at a time, and bring back the missed ones more often.

## Letter Train (built: `games/letter-train`)

Phonics, not spelling: one letter, one sound. At one stop he finds the letter for a sound, at the next he loads the things that start with it. Answers name the letter too: "D goes d". Every sound gets a turn before any repeats, and missed ones get an extra turn, spaced out.

Still to try:

- Push Together: three wagons say "sss", "a", "t" and he pushes them together to hear "sat". Could open once he knows s, a, t, p, i and n
- Sound Tracks: drive the train along a track shaped like a giant letter while it hums the sound
- Two-letter sounds: sh, ch, th

## Rocket Countdown (built: `games/rocket-countdown`)

Still to try:

- He taps the numbers backwards for the countdown himself
- More missions: a missing number (1, 2, _, 4), loading fuel backwards, numbers that drift
- Something to find after landing, like 3 moon rocks
- Small surprises: a new passenger, a comet, an alien who waves
- A parent's own voice for "Blast off!"

## Star Shapes (built: `games/star-shapes`)

Connect the dots, 24 shapes from 5 to 30 stars. To add one, add a line to `shapes.js` and its voice clip.

## Airport Gates

A plane lands with a letter on its tail. Drag it along the taxiway to the matching gate. The passengers start with that letter: Bear gets off at gate B.

- **Teaches:** matching letters, then first sounds
- **Grows:** same letter → big B to little b → picture to letter

## Skywriter

Drag a little plane along a dotted path, and its smoke trail draws the letter. The letter then puffs into something that starts with it.

- **Teaches:** letter shapes and how they're written
- **Grows:** straight lines (L, T, 1) → curves (S, 8) → a whole name

## Star Finder

Slide a telescope around a dark sky full of planets and hidden letters to find the one asked for. It lights up and joins a constellation. Tapping any other one just says its name.

- **Teaches:** picking a letter or number out of a crowd
- **Grows:** very different letters → lookalikes (b/d, 6/9, M/W)
