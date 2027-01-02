"""Makes the spoken clips for the games with the Kokoro voice model.

Only needed to change the voice or add words; the clips are already in the repo.
  pip install kokoro-onnx soundfile praat-parselmouth        (and have ffmpeg)
  Download kokoro-v1.0.onnx and voices-v1.0.bin from
  https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  python3 tools/voice.py <folder with those two files> <game id> [clip ...]
"""
import re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np, parselmouth, soundfile as sf
from parselmouth.praat import call
from kokoro_onnx import Kokoro

VOICE, SPEED, BEAT = 'af_heart', .85, 1.0
NUMBERS = '''one two three four five six seven eight nine ten eleven twelve thirteen
  fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two twenty-three
  twenty-four twenty-five twenty-six twenty-seven twenty-eight twenty-nine thirty'''.split()
CLIPS = {'which': ('Which letter says...', 'lively'), 'starts': ('What starts with...', 'lively'), 'aboard': ('All aboard the train!', False)}
# Letter train's sounds and words are listed in the game itself.
TRAIN = re.findall(r"^  \['(\w)', '\w+', '([^']+)'", (Path(__file__).resolve().parent.parent / 'games/letter-train/things.js').read_text(), re.M)
WORDS = [w for _, words in TRAIN for w in words.split()]
GENTLE = 'ant bus igloo iguana jam nut ostrich sock tent yoyo'.split()
# "D goes", said just before the sound. Letter names are given as sounds, so "A" is never read as "uh".
LETTERS = dict(a='ˈA', b='bˈi', c='sˈi', d='dˈi', e='ˈi', f='ˈɛf', g='ʤˈi', h='ˈAʧ', i='ˈI', j='ʤˈA',
  k='kˈA', l='ˈɛl', m='ˈɛm', n='ˈɛn', o='ˈO', p='pˈi', q='kjˈu', r='ˈɑɹ', s='ˈɛs', t='tˈi', u='jˈu',
  v='vˈi', w='dˈʌbᵊlju', x='ˈɛks', y='wˈI', z='zˈi')
SPOKEN = {f'goes-{x}': f'{LETTERS[x]} ɡˈOz' for x, _ in TRAIN}
# Stand-in letter sounds, cut out of a word. Hold: the first sound, drawn out. Puff: only up to where the voice
# starts. Tap: that and a sliver of voice. Open: a vowel. A person's own recording is better than any of these.
SOUNDS = dict(s=('hold', 'sssˈʌn'), m=('hold', 'mmmˈʌn'), n=('hold', 'nnnˈʌn'), r=('hold', 'ɹɹɹˈʌn'), f=('hold', 'fffˈʌn'), l=('hold', 'lllˈʌk'),
  v=('hold', 'vvvˈæn'), z=('hold', 'zzzˈu'), t=('puff', 'tˈɑp'), p=('puff', 'pˈɑp'), c=('puff', 'kˈɑp'), h=('puff', 'hˈɑt'),
  b=('tap', 'bˈʌd'), d=('tap', 'dˈʌk'), g=('tap', 'ɡˈʌm'), j=('tap', 'ʤˈʌmp'), w=('tap', 'wˈʌn'), y=('tap', 'jˈʌk'),
  a=('open', 'ˈæt'), i=('open', 'ˈɪt'), o=('open', 'ˈɑt'), e=('open', 'ˈɛt'), u=('open', 'ˈʌt'))
for x, _ in TRAIN: CLIPS |= {f'sound-{x}': (x, 'sound'), f'goes-{x}': ([f'goes-{x}'], 'paced')}
ROCKET, STARS = {}, {}
for i, w in enumerate(NUMBERS, 1):
    said = {f'find-{i}': (f'Can you find the number {w}?', False), f'thats-{i}': (f"That's {w}.", False),
      f'name-{i}': ([w], 'paced')}
    STARS |= said
    if i <= 20: ROCKET |= said
for w in WORDS: CLIPS[w] = ([w], 'paced')
for w in ('nest', 'net', 'olive'): CLIPS[w] = (w.capitalize() + '!', 'lively')  # clearer said whole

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
        a, rate = speak('jˈɛs. ' + (SPOKEN.get(x) or tts.tokenizer.phonemize({'yoyo': 'yo-yo'}.get(x, x), 'en-us')) + '.', True, .8)
        step = rate // 200
        level = np.array([np.abs(a[i:i + step]).max() for i in range(0, len(a) - step, step)]) / np.abs(a).max()
        edges = np.flatnonzero(np.diff(np.r_[0, level < .03, 0]))
        gaps = [j * step for i, j in zip(edges[::2], edges[1::2]) if i > 20 and j < len(level) - 20 and j - i >= 12]
        assert gaps, (x, 'no clear pause')  # the first pause is the one after "Yes"; later ones are inside the word
        cut = trim(a[gaps[0] - int(.03 * rate):], rate)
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
    """One part every BEAT seconds. Words for Letter train get a cheer."""
    said, beat = [part(x)[0] for x in parts], int(BEAT * part(parts[0])[1])
    if parts[-1] in WORDS:  # the big cheer blurs some vowels, so those words get a smaller one
        rate = part(parts[-1])[1]
        said[-1] = bend(said[-1], rate, lambda at, old, mid: np.clip(1.15 * mid * (old / mid) ** 1.3, 150, 380), 1.15) if parts[-1] in GENTLE else cheer(said[-1], rate)
    out = np.zeros(beat * (len(said) - 1) + len(said[-1]))
    for k, x in enumerate(said):
        assert len(x) < beat or k == len(said) - 1, (parts[k], 'longer than a beat')
        out[beat * k:beat * k + len(x)] = x
    return out, beat / BEAT

def sound_of(x):
    """A letter's sound on its own."""
    kind, word = SOUNDS[x]
    a, rate = speak(word + '.', True, .8)
    a = a / np.abs(a).max()
    wave = parselmouth.Sound(a.astype(float), rate)
    f = wave.to_pitch(time_step=.005, pitch_floor=100, pitch_ceiling=450)
    voiced = f.xs()[f.selected_array['frequency'] > 0]
    start = voiced[0]
    if kind == 'hold' or kind == 'open':
        m = wave.to_mfcc(number_of_coefficients=12, window_length=.02, time_step=.005)
        v, at = m.to_array().T, m.xs()
        v = np.where(np.isfinite(v), v, 0)
    if kind == 'hold':  # the best place to split the start of the word into two steady halves
        n = np.searchsorted(at, min(at[-1], .6))
        cost = [v[:i].var(0).sum() * i + v[i:n].var(0).sum() * (n - i) for i in range(28, n - 8)]
        end = at[28 + int(np.argmin(cost))]
        a, long = a[int(.25 * end * rate):int((end - .03) * rate)], .8
    elif kind == 'open':
        lo, hi = voiced[0], voiced[-1]
        a, long = a[int((lo + .12 * (hi - lo)) * rate):int((lo + .72 * (hi - lo)) * rate)], .38
    elif kind == 'puff': a, long = a[:int(max(.03, start - .008) * rate)], None
    else: a, long = a[:int((start + (.13 if x in 'wy' else .075)) * rate)], None
    if x == 'h': long = .28
    if long and x in 'sfh':  # hiss: lay overlapping pieces end to end
        size, out = len(a), np.zeros(int(long * rate) + len(a))
        win = np.sin(np.pi * (np.arange(size) + .5) / size) ** 2
        for i in range(0, int(long * rate), size // 2): out[i:i + size] += win * a
        a = out[:int(long * rate)]
    elif long: a = bend(a, rate, lambda at, old, mid: mid * (1.06 - .12 * at), min(3, long * rate / len(a)))
    into, out = int((.004 if kind in ('puff', 'tap') else .03) * rate), int(min({'puff': .015, 'tap': .06}.get(kind, .12) * rate, len(a) / 2))
    a = a.copy(); a[:into] *= np.linspace(0, 1, into); a[-out:] *= np.linspace(1, 0, out) ** 1.5
    print(f'  {x} {kind} voice from {start:.3f}', end=f', split {end:.3f}\n' if kind == 'hold' else '\n')
    return np.r_[np.zeros(int(.02 * rate)), a, np.zeros(int(.05 * rate))], rate

for name, (text, sounds) in CLIPS.items():
    if only and name not in only: continue
    a, rate = sound_of(text) if sounds == 'sound' else paced(text) if sounds == 'paced' else lively(text) if sounds == 'lively' else speak(text, sounds)
    a = a / np.abs(a).max() * .9
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        sf.write(f.name, a, int(rate))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f.name, '-ac', '1', '-b:a', '64k', str(out / f'{name}.mp3')], check=True)
    print(f'{name} {len(a) / rate:.2f}s')
