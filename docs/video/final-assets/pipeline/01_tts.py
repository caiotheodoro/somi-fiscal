#!/usr/bin/env python3
"""Synthesize one WAV per beat with Piper, then build the timeline, narration track and caption files.

Usage: ../venv/bin/python 01_tts.py [--no-tts]   (run from pipeline/)
--no-tts reuses existing WAVs in ../build/tts (or estimated durations if absent) so an operator can
re-time the video for a human voice-over by dropping b01.wav … into ../build/tts.
"""
import json, subprocess, sys, wave, hashlib, textwrap
from pathlib import Path

HERE = Path(__file__).resolve().parent
import os
ROOT = Path(os.environ.get("SOMI_VIDEO_ROOT", str(Path.home() / "somi-video2")))  # scratch root: venv/, voices/, build/, out/
BUILD = ROOT / "build"
TTS = BUILD / "tts"
MODEL = ROOT / "voices" / "pt_BR-faber-medium.onnx"
PIPER = ROOT / "venv" / "bin" / "piper"
TTS.mkdir(parents=True, exist_ok=True)

spec = json.loads((HERE / "script.json").read_text(encoding="utf-8"))
no_tts = "--no-tts" in sys.argv
voice = spec["voice"]


def wav_seconds(p: Path) -> float:
    with wave.open(str(p), "rb") as w:
        return w.getnframes() / w.getframerate()


def trim_tail(p: Path, keep: float = 0.10, thresh: int = 250) -> None:
    """Drop trailing silence that Piper appends after the last sentence (keeps `keep` seconds)."""
    import array
    with wave.open(str(p), "rb") as w:
        params = w.getparams()
        data = array.array("h", w.readframes(w.getnframes()))
    n = len(data)
    while n > 0 and abs(data[n - 1]) < thresh:
        n -= 1
    n = min(len(data), n + int(keep * params.framerate))
    with wave.open(str(p), "wb") as w:
        w.setparams(params)
        w.writeframes(data[:n].tobytes())


def fmt(t: float, sep: str) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d}{sep}{ms:03d}"


def split_caption(text: str, width: int = 88):
    """Split a caption into display cues of at most two ~44-char lines, at word boundaries."""
    if len(text) <= width:
        return [text]
    n = -(-len(text) // width)
    target = -(-len(text) // n)
    return textwrap.wrap(text, width=target + 6, break_long_words=False)


t = 0.0
timeline, cues = [], []
for b in spec["beats"]:
    wav = TTS / f"{b['id']}.wav"
    key = TTS / f"{b['id']}.key"
    want = hashlib.sha256((b["say"] + json.dumps(voice, sort_keys=True)).encode()).hexdigest()
    if not no_tts and not (wav.exists() and key.exists() and key.read_text() == want):
        subprocess.run(
            [str(PIPER), "-m", str(MODEL), "-f", str(wav), "--length-scale", str(voice["length_scale"]),
             "--sentence-silence", str(voice["sentence_silence"])],
            input=b["say"].encode("utf-8"), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        trim_tail(wav)
        key.write_text(want)
    dur = wav_seconds(wav) if wav.exists() else len(b["say"]) / 14.0
    lead = b.get("lead", spec["defaults"]["lead"])
    tail = b.get("tail", spec["defaults"]["tail"])
    start, speech_start = t, t + lead
    speech_end = speech_start + dur
    end = speech_end + tail
    timeline.append({"id": b["id"], "shot": b["shot"], "start": round(start, 3), "speech_start": round(speech_start, 3),
                     "speech_end": round(speech_end, 3), "end": round(end, 3), "audio_s": round(dur, 3),
                     "wav": wav.name if wav.exists() else None, "caption": b["caption"], "actions": b.get("actions", [])})
    parts = split_caption(b["caption"])
    total = sum(len(p) for p in parts)
    c0 = speech_start
    for p in parts:
        c1 = c0 + dur * len(p) / total
        cues.append((c0, c1, p))
        c0 = c1
    t = end

out = {"title": spec["title"], "base_url": spec["base_url"], "viewport": spec["viewport"], "fps": spec["fps"],
       "voice": voice, "duration": round(t, 3), "beats": timeline}
(BUILD / "timeline.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def two_lines(p: str) -> str:
    if len(p) <= 46:
        return p
    return "\n".join(textwrap.wrap(p, width=-(-len(p) // 2) + 4, break_long_words=False)[:3])


srt, vtt = [], ["WEBVTT", ""]
for i, (a, z, p) in enumerate(cues, 1):
    z = z - 0.04
    srt += [str(i), f"{fmt(a, ',')} --> {fmt(z, ',')}", two_lines(p), ""]
    vtt += [f"{fmt(a, '.')} --> {fmt(z, '.')}", two_lines(p), ""]
(BUILD / "captions.pt-BR.srt").write_text("\n".join(srt), encoding="utf-8")
(BUILD / "captions.pt-BR.vtt").write_text("\n".join(vtt), encoding="utf-8")

# Narration track: each beat's WAV placed at its speech_start on a silent bed (48 kHz mono).
if all(x["wav"] for x in timeline):
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
    for x in timeline:
        cmd += ["-i", str(TTS / x["wav"])]
    flt = []
    for i, x in enumerate(timeline):
        flt.append(f"[{i}:a]aresample=48000,adelay={int(round(x['speech_start'] * 1000))}:all=1[a{i}]")
    flt.append("".join(f"[a{i}]" for i in range(len(timeline))) +
               f"amix=inputs={len(timeline)}:normalize=0:dropout_transition=0,apad=whole_dur={t:.3f},atrim=0:{t:.3f}[m]")
    cmd += ["-filter_complex", ";".join(flt), "-map", "[m]", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le",
            str(BUILD / "narration.raw.wav")]
    subprocess.run(cmd, check=True)
print(f"beats={len(timeline)} cues={len(cues)} duration={t:.2f}s speech={sum(x['audio_s'] for x in timeline):.2f}s")
for x in timeline:
    print(f"{x['id']} {x['start']:7.2f} {x['speech_start']:7.2f} {x['end']:7.2f} audio={x['audio_s']:5.2f}  {x['shot']}")
