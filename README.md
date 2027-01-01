# Playroom

Toddler games in one iPad home-screen app. Plain HTML, no build step. Works offline once opened.

- `games.js` lists the games. The home screen and the offline copy both read it.
- `games/<id>/index.html` is one self-contained game.
- `art/<id>.svg` is its picture on the home screen.
- `app.css` and `app.js` are shared: font, home button, offline setup.
- `sw.js` stores everything on the iPad. A change shows the second time the app is opened.

## Add a game

1. Put it in `games/<id>/index.html`. Copy the `<head>` links, the `.home` link and the `app.js` script from an existing game.
2. Draw `art/<id>.svg`.
3. Add a line to `games.js`. List extra files, such as sounds, in `files` so they work offline.

Games should be for non-readers: big targets, spoken words, no timers, nothing to lose, no outside links.

## Letter train voice

The clips in `games/letter-train/voice` were made with the Kokoro voice model by `tools/letter-train-voice.py`. To use your own voice, record over any clip and keep its file name: `find-b.mp3` is "Can you find the letter B?", `thats-b.mp3` is "That's B", `yes-b.mp3` is "Yes, B!", and `sun.mp3` is "S, U, N. Sun!" with one letter each second

## Run it

`python3 -m http.server` in this folder, then open http://localhost:8000
