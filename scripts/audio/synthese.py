"""Synthèse Kokoro-82M : lit une liste JSON [{"key", "spoken", "out", "voice"}] et écrit un WAV 24 kHz par entrée
(voix jf_alpha si l'entrée n'en donne pas). `porte` : le mot est dit dans « これは、… 。 », puis coupé d'après les durées que
le modèle donne à chaque phonème ; seul, un mot court perd souvent son début (ピザ entendu « いざ »).

Usage : <python du venv> scripts/audio/synthese.py liste.json
"""
import json
import sys

import numpy as np
import soundfile as sf
from kokoro import KPipeline

items = json.load(open(sys.argv[1], encoding="utf-8"))
p = KPipeline(lang_code="j", repo_id="hexgrad/Kokoro-82M")
TRAME = 600  # échantillons par unité de durée du modèle


def porte(mot, voix):
    r = next(iter(p(f"これは、{mot}。", voice=voix)))
    ph, a = r.phonemes, np.asarray(r.audio).copy()
    fins = np.cumsum([int(x) for x in r.output.pred_dur]) * TRAME  # fins[0] : le blanc du début
    i = ph.index(",") + 1
    while ph[i] == " ":
        i += 1
    j = ph.rfind(".")
    x = a[max(0, fins[i] - 480) : fins[j if j > 0 else len(ph)] + 1440]
    x[:192] *= np.linspace(0, 1, 192)
    x[-720:] *= np.linspace(1, 0, 720)
    return x


for it in items:
    voix = it.get("voice") or "jf_alpha"
    parts = [porte(it["spoken"], voix)] if it.get("porte") else [a for _, _, a in p(it["spoken"], voice=voix)]
    if not parts:
        sys.exit(f"Kokoro n'a rien produit pour {it['key']}")
    sf.write(it["out"], np.concatenate(parts), 24000)
    print("kokoro", it["key"], flush=True)
