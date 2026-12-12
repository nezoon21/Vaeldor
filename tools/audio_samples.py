#!/usr/bin/env python3
"""tools/audio_src/ (surowe nagrania CC0) -> assets/audio/*.m4a + samples.json. Wymaga numpy i afconvert (macOS)."""
import glob, json, os, subprocess, tempfile, wave
import numpy as np
SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEN = {'harp': 4.0, 'recorder': 3.5, 'cello': 5.0}

def read(p):
    w = wave.open(p)
    d = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    d /= np.abs(d).max() + 1e-9
    return d[max(0, int(np.argmax(np.abs(d) > 0.04)) - 200):]

def pitch(d):
    i = int(np.argmax(np.abs(d) > 0.3))
    seg = d[i + int(.08 * SR):i + int(.58 * SR)]
    n = len(seg)
    S = np.fft.rfft(seg * np.hanning(n), n * 2)
    c = np.fft.irfft(S * np.conj(S))[:n][int(SR / 1600):min(int(SR / 28), n - 2)]
    peaks = [k for k in range(1, len(c) - 1) if c[k] >= c[k - 1] and c[k] > c[k + 1]]
    best = max(c[k] for k in peaks)
    k = next(k for k in peaks if c[k] > 0.85 * best)
    return int(round(69 + 12 * np.log2(SR / (int(SR / 1600) + k) / 440)))

out = os.path.join(ROOT, 'assets', 'audio')
os.makedirs(out, exist_ok=True)
man = {}
with tempfile.TemporaryDirectory() as tmp:
    wav = os.path.join(tmp, 'a.wav')
    for inst, secs in LEN.items():
        man[inst] = []
        for p in sorted(glob.glob(os.path.join(ROOT, 'tools', 'audio_src', inst, '*.wav'))):
            subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@44100', '-c', '1', p, wav], check=True)
            d = read(wav)[:int(secs * SR)].copy()
            f = int(.4 * SR)
            d[-f:] *= np.linspace(1, 0, f)
            m = pitch(d)
            name = f'{inst}_{m}.m4a'
            w = wave.open(wav, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((d * 32000).astype(np.int16).tobytes()); w.close()
            subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '96000', wav, os.path.join(out, name)], check=True)
            man[inst].append([m, name])
with open(os.path.join(out, 'samples.json'), 'w') as fh:
    json.dump(man, fh)
print({k: [m for m, _ in v] for k, v in man.items()})
