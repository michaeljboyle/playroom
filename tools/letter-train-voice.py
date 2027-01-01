"""Makes the spoken clips for Letter Train with the Kokoro voice model.

Only needed to change the voice or add words; the clips are already in the repo.
  pip install kokoro-onnx soundfile        (and have ffmpeg)
  Download kokoro-v1.0.onnx and voices-v1.0.bin from
  https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  python3 tools/letter-train-voice.py <folder with those two files> [clip ...]
"""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

VOICE, SPEED = 'af_heart', .85
# Letter names are given as sounds, so "A" is never read as "uh".
LETTERS = dict(a='ˈA', b='bˈi', c='sˈi', d='dˈi', e='ˈi', f='ˈɛf', g='ʤˈi', h='ˈAʧ', i='ˈI', j='ʤˈA',
  k='kˈA', l='ˈɛl', m='ˈɛm', n='ˈɛn', o='ˈO', p='pˈi', q='kjˈu', r='ˈɑɹ', s='ˈɛs', t='tˈi', u='jˈu',
  v='vˈi', w='dˈʌbᵊlju', x='ˈɛks', y='wˈI', z='zˈi')
NUMBERS = 'one two three four five six seven eight nine ten'.split()
WORDS = 'sun jet moon star bus van sky dog flag taxi train plane rocket wheel zoo queen'.split()
COUNTS = [(1, 3), (1, 5), (4, 6), (5, 8), (6, 10), (1, 10)]
PHRASES = {'aboard': 'All aboard the train!', 'your-name': "That's your name!"}
# Whole phrases, never a letter on its own: the model adds a stray sound to a lone vowel.
CLIPS = {k: (v, False) for k, v in PHRASES.items()}
for k, v in LETTERS.items():
    CLIPS |= {f'find-{k}': (f'kæn ju fˈInd ðə lˈɛTəɹ {v}?', True), f'thats-{k}': (f'ðˈæts {v}.', True), f'yes-{k}': (f'jˈɛs, {v}!', True)}
for i, w in enumerate(NUMBERS, 1):
    CLIPS |= {f'find-{i}': (f'Can you find the number {w}?', False), f'thats-{i}': (f"That's {w}.", False),
      f'yes-{i}': (f'Yes, {w}!', False)}
for a, b in COUNTS: CLIPS[f'count-{a}-{b}'] = (', '.join(NUMBERS[a - 1:b]).capitalize() + '!', False)
for w in WORDS: CLIPS[w] = (w, 'spell')  # "S, U, N. Sun!"

models, only = Path(sys.argv[1]), sys.argv[2:]
out = Path(__file__).resolve().parent.parent / 'games/letter-train/voice'
out.mkdir(parents=True, exist_ok=True)
tts = Kokoro(str(models / 'kokoro-v1.0.onnx'), str(models / 'voices-v1.0.bin'))
for name, (text, sounds) in CLIPS.items():
    if only and name not in only: continue
    if sounds == 'spell':
        text = ', '.join(LETTERS[c] for c in text) + '. ' + tts.tokenizer.phonemize(text, 'en-us') + '!'
    a, rate = tts.create(text, voice=VOICE, speed=SPEED, lang='en-us', is_phonemes=bool(sounds))
    loud = np.flatnonzero(np.abs(a) > .01 * np.abs(a).max())
    a = a[max(0, loud[0] - int(.03 * rate)):loud[-1] + int(.08 * rate)]
    a = a / np.abs(a).max() * .9
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        sf.write(f.name, a, rate)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f.name, '-ac', '1', '-b:a', '64k', str(out / f'{name}.mp3')], check=True)
    print(f'{name} {len(a) / rate:.2f}s')
