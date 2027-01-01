"""Makes the spoken clips for the games with the Kokoro voice model.

Only needed to change the voice or add words; the clips are already in the repo.
  pip install kokoro-onnx soundfile praat-parselmouth        (and have ffmpeg)
  Download kokoro-v1.0.onnx and voices-v1.0.bin from
  https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  python3 tools/voice.py <folder with those two files> <game id> [clip ...]
"""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np, parselmouth, soundfile as sf
from parselmouth.praat import call
from kokoro_onnx import Kokoro

VOICE, SPEED, BEAT = 'af_heart', .85, 1.0
# Letter names are given as sounds, so "A" is never read as "uh".
LETTERS = dict(a='ˈA', b='bˈi', c='sˈi', d='dˈi', e='ˈi', f='ˈɛf', g='ʤˈi', h='ˈAʧ', i='ˈI', j='ʤˈA',
  k='kˈA', l='ˈɛl', m='ˈɛm', n='ˈɛn', o='ˈO', p='pˈi', q='kjˈu', r='ˈɑɹ', s='ˈɛs', t='tˈi', u='jˈu',
  v='vˈi', w='dˈʌbᵊlju', x='ˈɛks', y='wˈI', z='zˈi')
NUMBERS = '''one two three four five six seven eight nine ten eleven twelve thirteen
  fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two twenty-three
  twenty-four twenty-five twenty-six twenty-seven twenty-eight twenty-nine thirty'''.split()
WORDS = 'sun jet moon star bus van sky dog flag taxi train plane rocket wheel zoo queen'.split()
COUNTS = [(1, 3), (1, 5), (4, 6), (5, 8), (6, 10), (1, 10)]
PHRASES = {'aboard': 'All aboard the train!', 'your-name': "That's your name!"}
# Whole phrases, never a letter on its own: the model adds a stray sound to a lone vowel.
CLIPS = {k: (v, False) for k, v in PHRASES.items()}
for k, v in LETTERS.items():
    CLIPS |= {f'find-{k}': (f'kæn ju fˈInd ðə lˈɛTəɹ {v}?', True), f'thats-{k}': (f'ðˈæts {v}.', True), f'name-{k}': ([k], 'paced')}
ROCKET, STARS = {}, {}
for i, w in enumerate(NUMBERS, 1):
    said = {f'find-{i}': (f'Can you find the number {w}?', False), f'thats-{i}': (f"That's {w}.", False),
      f'name-{i}': ([w], 'paced')}
    STARS |= said
    if i <= 20: ROCKET |= said
    if i <= 10: CLIPS |= said
for a, b in COUNTS: CLIPS[f'count-{a}-{b}'] = (NUMBERS[a - 1:b], 'paced')
for w in WORDS: CLIPS[w] = ([*w, w], 'paced')  # "S ... U ... N ... Sun!"

PLACES = 'moon mercury venus mars jupiter saturn uranus neptune'.split()
ROCKET |= {'launch': ('Press the button to launch!', 'lively'), 'blast-off': ('Blast off!', 'lively'),
  'mission-order': ("Let's count up!", 'lively'), 'mission-mixed': ('Listen carefully! The numbers are all mixed up!', 'lively'),
  'mission-clouds': ('The numbers are hiding! Tap the clouds!', 'lively'), 'mission-aliens': ('Look, aliens!', 'lively'),
  'how-many': ('How many aliens can you see?', False), 'count-them': ("Let's count them.", False), 'new-number': ('Look! A new number!', 'lively'),
  'all': ('Wow! You went to all of them!', 'lively')}
for w in PLACES:
    the = 'the Moon' if w == 'moon' else w.capitalize()
    ROCKET |= {w: ([w], 'paced'), f'made-it-{w}': (f'You made it to {the}!', 'lively')}

STARS |= {'start': ('Connect the stars!', 'lively'), 'all': ('Wow! You filled the whole sky!', 'lively'),
  'cassiopeia': ("It's Cassiopeia!", 'lively'), 'big-dipper': ("It's the Big Dipper!", 'lively')}
for w in '''star house ice-cream crown sailboat fish heart moon tree cat duck rocket whale car ufo butterfly plane
  robot castle dinosaur octopus train'''.split():
    thing = {'ufo': 'UFO', 'ice-cream': 'ice cream'}.get(w, w)
    STARS[w] = (f"You made {'the' if w == 'moon' else 'an' if w in ('ice-cream', 'octopus') else 'a'} {thing}!", 'lively')

HOME = {'break': ('Time for a break! See you later!', 'lively'), 'quiet': ("It's quiet time now. See you later!", False)}

models, game, only = Path(sys.argv[1]), sys.argv[2], sys.argv[3:]
CLIPS = {'letter-train': CLIPS, 'rocket-countdown': ROCKET, 'star-shapes': STARS, 'home': HOME}[game]
out = Path(__file__).resolve().parent.parent / ('' if game == 'home' else f'games/{game}') / 'voice'
out.mkdir(parents=True, exist_ok=True)
tts = Kokoro(str(models / 'kokoro-v1.0.onnx'), str(models / 'voices-v1.0.bin'))

def trim(a, rate):
    loud = np.flatnonzero(np.abs(a) > .01 * np.abs(a).max())
    return a[max(0, loud[0] - int(.03 * rate)):loud[-1] + int(.08 * rate)]

def speak(text, sounds, speed=SPEED):
    a, rate = tts.create(text, voice=VOICE, speed=speed, lang='en-us', is_phonemes=sounds)
    return trim(a, rate), rate

cache = {}
def part(x):
    """One letter or word, cut from "Yes. X." at the pause, which keeps lone vowels clean."""
    if x not in cache:
        a, rate = speak('jˈɛs. ' + (LETTERS.get(x) or tts.tokenizer.phonemize(x, 'en-us')) + '.', True, .8)
        step = rate // 200
        level = np.array([np.abs(a[i:i + step]).max() for i in range(0, len(a) - step, step)]) / np.abs(a).max()
        edges = np.flatnonzero(np.diff(np.r_[0, level < .03, 0]))
        gaps = sorted(((j - i) * 5, j * step) for i, j in zip(edges[::2], edges[1::2]) if i > 20 and j < len(level) - 20)
        assert gaps and gaps[-1][0] >= 60 and (len(gaps) == 1 or gaps[-1][0] > 1.3 * gaps[-2][0]), (x, 'no clear pause', gaps)
        cut = trim(a[gaps[-1][1] - int(.03 * rate):], rate)
        fade = int(.01 * rate)
        cut[:fade] *= np.linspace(0, 1, fade)
        cache[x] = cut / np.abs(cut).max(), rate
    return cache[x]

# The model says everything evenly, so the cheer is added here: (how far through the word, pitch in Hz).
CHEER, STRETCH = [(0, 270), (.28, 410), (.5, 360), (1, 215)], 1.2

def bend(a, rate, shape, stretch):
    """Gives the sound a new pitch: shape(how far through, old pitch, middle pitch) -> Hz."""
    sound = parselmouth.Sound(a.astype(float), rate)
    f = sound.to_pitch(pitch_floor=100, pitch_ceiling=500)
    hz = f.selected_array['frequency']
    t, hz = f.xs()[hz > 0], hz[hz > 0]
    edit = call(sound, 'To Manipulation', .01, 100, 500)
    pitch = call('Create PitchTier', 'bent', 0, sound.duration)
    for at, old in zip(t, hz):
        call(pitch, 'Add point', at, float(shape((at - t[0]) / (t[-1] - t[0]), old, np.median(hz))))
    length = call('Create DurationTier', 'longer', 0, sound.duration)
    call(length, 'Add point', 0, stretch)
    call([edit, pitch], 'Replace pitch tier')
    call([edit, length], 'Replace duration tier')
    out = call(edit, 'Get resynthesis (overlap-add)').values[0]
    return out / np.abs(out).max()

def cheer(a, rate):
    return bend(a, rate, lambda at, old, mid: np.interp(at, *zip(*CHEER)), STRETCH)

def lively(text):
    """A whole sentence with its own ups and downs made bigger and higher."""
    a, rate = speak(text, False)
    return bend(a, rate, lambda at, old, mid: np.clip(1.3 * mid * (old / mid) ** 1.7, 150, 430), 1.05), rate

def paced(parts):
    """One part every BEAT seconds. The game hops a train car on each beat, so keep BEAT the same there."""
    said, beat = [part(x)[0] for x in parts], int(BEAT * part(parts[0])[1])
    if parts[-1] in WORDS: said[-1] = cheer(said[-1], part(parts[-1])[1])
    out = np.zeros(beat * (len(said) - 1) + len(said[-1]))
    for k, x in enumerate(said):
        assert len(x) < beat or k == len(said) - 1, (parts[k], 'longer than a beat')
        out[beat * k:beat * k + len(x)] = x
    return out, beat / BEAT

for name, (text, sounds) in CLIPS.items():
    if only and name not in only: continue
    a, rate = paced(text) if sounds == 'paced' else lively(text) if sounds == 'lively' else speak(text, sounds)
    a = a / np.abs(a).max() * .9
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        sf.write(f.name, a, int(rate))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f.name, '-ac', '1', '-b:a', '64k', str(out / f'{name}.mp3')], check=True)
    print(f'{name} {len(a) / rate:.2f}s')
