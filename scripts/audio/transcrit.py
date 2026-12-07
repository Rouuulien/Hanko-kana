"""Transcription (faster-whisper, japonais) d'une liste de fichiers audio : lit un JSON [chemin, …], écrit un JSON [texte, …].

Sert à vérifier les sons de l'écoute (scripts/audio/verifie-ecoute.mjs) : on entend bien le mot voulu.
L'audio est décodé par ffmpeg (PCM 16 kHz mono en float32), sans passer par PyAV.
Usage : <python du venv> scripts/audio/transcrit.py entree.json sortie.json [--modele small|medium]
"""
import json
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

args = sys.argv[1:]
modele = "small"
if "--modele" in args:
    i = args.index("--modele")
    modele = args[i + 1]
    del args[i : i + 2]
entree, sortie = args


def pcm(chemin):
    brut = subprocess.run(
        ["ffmpeg", "-nostdin", "-loglevel", "error", "-i", chemin, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
        check=True,
        capture_output=True,
    ).stdout
    return np.frombuffer(brut, np.float32)


m = WhisperModel(modele, device="cpu", compute_type="int8")
textes = []
for chemin in json.load(open(entree, encoding="utf-8")):
    segments, _ = m.transcribe(pcm(chemin), language="ja", beam_size=5)
    textes.append("".join(s.text for s in segments).strip())
json.dump(textes, open(sortie, "w", encoding="utf-8"), ensure_ascii=False)
