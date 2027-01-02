# Playroom

Toddler games in one iPad home-screen app. Plain HTML, no build step. Works offline once opened.

- `games.js` lists the games. The home screen and the offline copy both read it.
- `games/<id>/index.html` is one self-contained game.
- `art/<id>.svg` is its picture on the home screen.
- `app.css` and `app.js` are shared: font, home button, offline setup.
- `time.js` runs the play time limits and shows the time left. Press and hold the person button on the home screen to set them.
- `sw.js` stores everything on the iPad. A change shows the second time the app is opened.

## Add a game

1. Put it in `games/<id>/index.html`. Copy the `<head>` links and the `time.js` script (without it the game ignores play time), the `.home` link and the `app.js` script from an existing game.
2. Draw `art/<id>.svg`.
3. Add a line to `games.js`. List extra files, such as sounds, in `files` so they work offline.

Games should be for non-readers: big targets, spoken words, no timers, nothing to lose, no outside links.

## Voices

The clips in each game's `voice` folder were made with the Kokoro voice model by `tools/voice.py`. In Letter train, press and hold the person button to record your own letter sounds, words and phrases. Those recordings stay on the iPad and are never in this repo. "Save a copy" there moves them to another device.

## Letter train

The railway is drawn in 3D with [three.js](https://threejs.org) (MIT license), kept in the game's folder so it works offline. `things.js` lists the sounds and words and has a model for each word. `scene.js` has the train, the countryside, and the smoke and steam. Open the game with `#test` on the end of its address to reach `window.test`.

## Run it

`python3 -m http.server` in this folder, then open http://localhost:8000
