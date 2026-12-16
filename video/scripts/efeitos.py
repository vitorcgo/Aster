"""Efeitos sonoros e trilha sintetizados (sem baixar nada): whoosh, clique, ding, pop, riser e uma trilha suave."""
import sys, wave
import numpy as np
from pathlib import Path
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
SR = 44100
rng = np.random.default_rng(7)

def save(name, x, stereo=False):
    x = np.asarray(x, dtype=np.float64)
    if not stereo:
        x = np.stack([x, x], axis=1)
    peak = np.max(np.abs(x)) or 1
    x = (x / peak * 0.89 * 32767).astype(np.int16)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(x.tobytes())

def t(sec): return np.arange(int(sec * SR)) / SR

def lowpass(x, cutoff):
    # filtro de um polo, com corte que pode variar no tempo
    a = np.exp(-2 * np.pi * np.broadcast_to(cutoff, x.shape) / SR)
    y = np.zeros_like(x); acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc; y[i] = acc
    return y

# whoosh: ruído filtrado com corte subindo e descendo
tt = t(0.7); env = np.sin(np.pi * np.clip(tt / 0.7, 0, 1)) ** 2
noise = rng.standard_normal(len(tt))
cut = 300 + 5000 * np.sin(np.pi * tt / 0.7) ** 2
wh = lowpass(noise, cut) - lowpass(noise, cut * 0.25)
save("whoosh", wh * env)

# clique de mouse: dois estalos curtos
tt = t(0.09)
cl = np.sin(2 * np.pi * 3200 * tt) * np.exp(-tt * 140) + 0.6 * rng.standard_normal(len(tt)) * np.exp(-tt * 400)
save("click", cl)

# ding: sino com harmônicos
tt = t(1.6)
dg = sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, a, d in [(1318.5, 1, 3), (2637, .4, 5), (1975.5, .25, 4), (3951, .12, 7)])
save("ding", dg * np.minimum(1, tt * 200))

# pop grave para o logo
tt = t(0.45)
freq = 160 * np.exp(-tt * 6) + 50
pp = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-tt * 9)
save("pop", pp)

# riser: ruído e tom subindo por 1,8 s
tt = t(1.8)
f = 200 * 2 ** (tt / 1.8 * 3)
rs = 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) + lowpass(rng.standard_normal(len(tt)), 200 + 4000 * tt / 1.8)
save("riser", rs * (tt / 1.8) ** 2)

# tique de evento (SSE): blip curto e agudo
tt = t(0.07)
save("tick", np.sin(2 * np.pi * 2093 * tt) * np.exp(-tt * 70))

# trilha: acordes suaves (Dó, Lá menor, Fá, Sol) com batida leve a 96 bpm, 95 s
dur = 95.0; tt = t(dur); music = np.zeros((len(tt), 2))
bpm = 96; beat = 60 / bpm; bar = 4 * beat
chords = [[261.63, 329.63, 392.0, 523.25], [220.0, 261.63, 329.63, 440.0], [174.61, 220.0, 261.63, 349.23], [196.0, 246.94, 293.66, 392.0]]
for b in range(int(dur / bar) + 1):
    start = int(b * bar * SR); end = min(len(tt), int((b + 1) * bar * SR) + int(0.6 * SR))
    if start >= len(tt): break
    seg = np.arange(end - start) / SR
    env = np.minimum(1, seg / 0.5) * np.exp(-np.maximum(0, seg - bar) * 4)
    pad = sum(np.sin(2 * np.pi * fr * seg + 0.3 * np.sin(2 * np.pi * 0.5 * seg)) * (0.5 if i else 0.8) for i, fr in enumerate(chords[b % 4]))
    pad += 0.6 * np.sin(2 * np.pi * chords[b % 4][0] / 2 * seg)
    music[start:end, 0] += pad * env * 0.16
    music[start:end, 1] += pad * env * 0.16
    # arpejo de pluck nas colcheias
    for k in range(8):
        s = start + int(k * beat / 2 * SR); e = min(len(tt), s + int(0.5 * SR))
        if s >= len(tt): break
        sg = np.arange(e - s) / SR
        fr = chords[b % 4][[0, 2, 1, 3, 2, 1, 3, 2][k]] * 2
        pl = np.sin(2 * np.pi * fr * sg) * np.exp(-sg * 9) * 0.11
        pan = 0.5 + 0.35 * np.sin(k)
        music[s:e, 0] += pl * (1 - pan); music[s:e, 1] += pl * pan
    # batida: bumbo nos tempos 1 e 3, chimbal nas colcheias (entra depois do 2º compasso)
    if b >= 2:
        for k in range(4):
            s = start + int(k * beat * SR)
            if k % 2 == 0:
                e = min(len(tt), s + int(0.35 * SR)); sg = np.arange(e - s) / SR
                kk = np.sin(2 * np.pi * np.cumsum(110 * np.exp(-sg * 18) + 45) / SR) * np.exp(-sg * 10) * 0.5
                music[s:e, :] += kk[:, None]
            for h in (0, 0.5):
                hs = s + int(h * beat * SR); he = min(len(tt), hs + int(0.05 * SR))
                if hs < len(tt):
                    hh = rng.standard_normal(he - hs) * np.exp(-np.arange(he - hs) / SR * 90) * 0.05
                    music[hs:he, :] += (hh - lowpass(hh, 6000))[:, None]
fade = np.minimum(1, np.minimum(tt / 1.5, (dur - tt) / 3))
save("trilha", music * fade[:, None], stereo=True)
print("ok")
