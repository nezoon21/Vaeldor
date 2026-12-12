#!/usr/bin/env python3
"""tools/audio_src/breeze/breeze.ogg (Wikimedia Commons, domena publiczna) -> assets/audio/breeze.m4a.
Górnoprzepustowy filtr usuwa stuknięcia o mikrofon, a najgorszy fragment (11,3-19,2 s) jest wycięty. Wymaga numpy i afconvert."""
import os, struct, subprocess, tempfile, wave
import numpy as np
SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.join(ROOT, 'tools', 'audio_src', 'breeze', 'breeze.ogg')

def read(p):
    b = open(p, 'rb').read(); i = 12
    while b[i:i + 4] != b'data':
        n = struct.unpack('<I', b[i + 4:i + 8])[0]; i += 8 + n + (n & 1)
    n = struct.unpack('<I', b[i + 4:i + 8])[0]
    return np.frombuffer(b[i + 8:i + 8 + n], np.int16) / 32768.0

with tempfile.TemporaryDirectory() as tmp:
    w1 = os.path.join(tmp, 'a.wav')
    subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@44100', '-c', '1', src, w1], check=True)
    d = read(w1)
    F = np.fft.rfftfreq(len(d), 1 / SR)
    d = np.fft.irfft(np.fft.rfft(d) * (1 / (1 + (280 / np.maximum(F, 1)) ** 8)), len(d))
    a, b = d[int(19.2 * SR):], d[:int(11.3 * SR)]
    f = SR
    k = np.linspace(0, np.pi / 2, f)
    out = np.concatenate([a[:-f], a[-f:] * np.cos(k) + b[:f] * np.sin(k), b[f:]])
    # delikatnie ściska pojedyncze wyskoki, żeby nic nie "wyskakiwało" z tła
    hop = SR // 20
    env = np.array([np.sqrt(np.mean(out[i:i + hop] ** 2)) for i in range(0, len(out), hop)])
    lim = np.median(env) * 2.5
    gain = np.minimum(1, lim / (env + 1e-9))
    gain = np.convolve(np.pad(gain, 3, 'edge'), np.ones(7) / 7, 'valid')
    out *= np.interp(np.arange(len(out)), np.arange(len(gain)) * hop + hop / 2, gain)
    out *= 0.03 / np.sqrt(np.mean(out ** 2))
    out = np.clip(out, -0.9, 0.9)
    w2 = os.path.join(tmp, 'b.wav')
    w = wave.open(w2, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '96000', w2, os.path.join(ROOT, 'assets', 'audio', 'breeze.m4a')], check=True)
    # odsłuch: ta sama treść, głośniej
    p = out * min(4, 0.89 / np.abs(out).max())
    w = wave.open(w2, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((p * 32767).astype(np.int16).tobytes()); w.close()
    os.makedirs(os.path.join(ROOT, 'concepts', 'muzyka'), exist_ok=True)
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '128000', w2, os.path.join(ROOT, 'concepts', 'muzyka', 'bryza_oczyszczona.m4a')], check=True)
print('długość', round(len(out) / SR, 1), 's, szczyt', round(float(np.abs(out).max()), 3))
