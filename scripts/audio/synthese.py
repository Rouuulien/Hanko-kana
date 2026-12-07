"""Synthèse Kokoro-82M : lit une liste JSON [{"key", "spoken", "out", "voice"}] et écrit un WAV 24 kHz par entrée
(voix jf_alpha si l'entrée n'en donne pas).

Usage : <python du venv> scripts/audio/synthese.py liste.json
"""
import json
import sys

import numpy as np
import soundfile as sf
from kokoro import KPipeline

items = json.load(open(sys.argv[1], encoding="utf-8"))
p = KPipeline(lang_code="j", repo_id="hexgrad/Kokoro-82M")
for it in items:
    parts = [a for _, _, a in p(it["spoken"], voice=it.get("voice") or "jf_alpha")]
    if not parts:
        sys.exit(f"Kokoro n'a rien produit pour {it['key']}")
    sf.write(it["out"], np.concatenate(parts), 24000)
    print("kokoro", it["key"], flush=True)
