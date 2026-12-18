"""Generate one MP3 per English word/phrase with a cloned OmniVoice voice.

Run with VoiceStudio's Python environment, for example:
    C:/Users/thanh/Documents/voicestudio/.venv/Scripts/python.exe tools/voice/gen_words.py \
        --ref "C:/path/to/reference.mp3" --words "baby bottle|dummy|nappy"

MP3s are written OUTSIDE the project, to C:/Users/thanh/Documents/motchutenglish-audio/words/<slug>.mp3
(override with --out); that folder is uploaded to R2 (audio.motchutenglish.com/words/).
Only assets/audio/words/index.json lives in the project: it lists the slugs that exist,
which the site reads before it decides between the MP3 and the browser voice.
Works for single words and for whole sentences (slug = lowercase text, non-alphanumerics -> "-").
"""

import argparse
import json
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

try:
    # Trust the Windows certificate store (antivirus HTTPS scanning adds its own root),
    # so Hugging Face model downloads do not fail certificate checks.
    import truststore

    truststore.inject_into_ssl()
except ImportError:
    pass

import torch
from omnivoice.models.omnivoice import OmniVoice
from omnivoice.utils.audio import save_audio
from omnivoice.utils.dtype import tts_dtype_name

ROOT = Path(__file__).resolve().parents[2]
INDEX_DIR = ROOT / "assets" / "audio" / "words"
OUT = Path("C:/Users/thanh/Documents/motchutenglish-audio/words")


def slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ref", required=True, help="reference audio to clone")
    ap.add_argument("--ref-text", default=None, help="transcript of the reference (Whisper is used if omitted)")
    ap.add_argument("--words", default="", help="words separated by |")
    ap.add_argument("--words-file", default=None, help="UTF-8 text file, one word or phrase per line")
    ap.add_argument("--force", action="store_true", help="regenerate files that already exist")
    ap.add_argument("--num-step", type=int, default=32)
    ap.add_argument("--out", default=None, help="folder for the MP3s (default: motchutenglish-audio/words, outside the project)")
    args = ap.parse_args()
    global OUT
    if args.out:
        OUT = Path(args.out)

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"device={device}", flush=True)
    model = OmniVoice.from_pretrained(
        "k2-fsa/OmniVoice",
        device_map=device,
        dtype=getattr(torch, tts_dtype_name(device)),
        allow_tokenizer_fallback=True,
    )
    prompt = model.create_voice_clone_prompt(args.ref, ref_text=args.ref_text)
    print(f"reference transcript: {getattr(prompt, 'ref_text', '?')}", flush=True)

    OUT.mkdir(parents=True, exist_ok=True)
    words = [w.strip() for w in args.words.split("|") if w.strip()]
    if args.words_file:
        words += [w.strip() for w in Path(args.words_file).read_text(encoding="utf-8").splitlines() if w.strip()]
    words = list(dict.fromkeys(words))  # drop duplicates, keep order
    if not words:
        ap.error("give --words or --words-file")
    with tempfile.TemporaryDirectory() as tmp:
        for i, word in enumerate(words, 1):
            target = OUT / f"{slug(word)}.mp3"
            if target.exists() and not args.force:
                print(f"[{i}/{len(words)}] skip {word}", flush=True)
                continue
            # A trailing full stop gives a falling, finished intonation; sentences keep their own ending.
            audio = model.generate(
                text=word if word[-1] in ".!?" else word + ".",
                language="English",
                voice_clone_prompt=prompt,
                num_step=args.num_step,
            )[0]
            wav = Path(tmp) / "w.wav"
            save_audio(str(wav), audio, model.sampling_rate)
            # Trim silence at both ends, then pad 200 ms so playback never starts mid-sound.
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error", "-i", str(wav),
                    "-af",
                    "silenceremove=start_periods=1:start_threshold=-50dB,areverse,"
                    "silenceremove=start_periods=1:start_threshold=-50dB,areverse,"
                    "adelay=200,apad=pad_dur=0.15,loudnorm=I=-16:TP=-1.5",
                    "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "48k",
                    str(target),
                ],
                check=True,
            )
            print(f"[{i}/{len(words)}] {word} -> {target.name} ({target.stat().st_size} B)", flush=True)
            if i % 50 == 0:
                write_index()  # keep the site in step during long runs; safe to stop and rerun

    print(f"index.json: {write_index()} entries", flush=True)
    return 0


def write_index() -> int:
    index = sorted(p.stem for p in OUT.glob("*.mp3"))
    INDEX_DIR.mkdir(parents=True, exist_ok=True)
    tmp = INDEX_DIR / "index.json.tmp"
    # "v" changes on every write, so browsers fetch regenerated MP3s instead of cached ones.
    data = {"v": int(time.time()), "words": index}
    tmp.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    tmp.replace(INDEX_DIR / "index.json")
    return len(index)


if __name__ == "__main__":
    sys.exit(main())
