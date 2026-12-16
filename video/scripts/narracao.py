"""Narração por cena com Edge TTS: <id>.mp3 e <id>.json (palavras com início e fim, para as legendas)."""
import asyncio, json, os, sys
from pathlib import Path
import edge_tts

VOICE = "pt-BR-ThalitaMultilingualNeural"
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
SCRIPT = json.loads(Path(sys.argv[2]).read_text())

async def one(key, text):
    comm = edge_tts.Communicate(text, VOICE, rate="+6%", proxy=os.environ.get("HTTPS_PROXY"), boundary="WordBoundary")
    audio = bytearray(); words = []
    async for chunk in comm.stream():
        if chunk["type"] == "audio":
            audio += chunk["data"]
        elif chunk["type"] == "WordBoundary":
            start = chunk["offset"] / 1e7
            words.append({"w": chunk["text"], "s": round(start, 3), "e": round(start + chunk["duration"] / 1e7, 3)})
    (OUT / f"{key}.mp3").write_bytes(audio)
    (OUT / f"{key}.json").write_text(json.dumps(words, ensure_ascii=False))
    print(key, len(words), "palavras,", words[-1]["e"] if words else 0, "s")

async def main():
    for key, text in SCRIPT.items():
        await one(key, text)
asyncio.run(main())
