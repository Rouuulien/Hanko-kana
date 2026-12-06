"""Phonèmes (misaki, comme Kokoro) d'une liste de textes : lit un JSON [texte, …], écrit un JSON [phonèmes, …].

Sans espaces ni ponctuation, et avec les équivalences de prononciation (aa = aː, oo = oː, ei = eː, ŋ = ɴ).
Usage : <python du venv> scripts/audio/phonemes.py entree.json sortie.json
"""
import json
import re
import sys

from misaki import ja

g = ja.JAG2P()


def phonemes(t):
    r = g(t)
    p = re.sub(r"[\s.?！？。]", "", r[0] if isinstance(r, tuple) else r)
    return p.replace("aa", "aː").replace("oo", "oː").replace("ei", "eː").replace("ŋ", "ɴ")


json.dump([phonemes(t) for t in json.load(open(sys.argv[1], encoding="utf-8"))], open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)
