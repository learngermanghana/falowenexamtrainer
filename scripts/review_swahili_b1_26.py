import hashlib, json, sys, urllib.request
from pathlib import Path
sys.path.insert(0, "scripts")
from align_falowen_music import match_transcript
from faster_whisper import WhisperModel

url = "https://www.falowen.app/api/music?track=swahili-b1-day-26"
request = urllib.request.Request(url, headers={"User-Agent": "FalowenMusicOfflineAlignment/1.0"})
with urllib.request.urlopen(request, timeout=60) as response:
    audio = response.read(32000001)
if len(audio) > 32000000 or hashlib.sha256(audio).hexdigest() != "675427aa4e1b108572b8ffdc1ba27f594f96bb1aa664728803f148b3ea1b8ef4":
    raise ValueError("Public recording does not match the supplied audio")
Path("/tmp/safari.mp3").write_bytes(audio)
rows = json.loads(Path("web/public/music/approved-recording-lyrics.json").read_text())["recordings"]
row = next(r for r in rows if r.get("trackId") == "swahili-b1-day-26")
model = WhisperModel("medium", device="cpu", compute_type="int8")
segments, info = model.transcribe("/tmp/safari.mp3", language="sw", word_timestamps=True, vad_filter=False, beam_size=5, condition_on_previous_text=False)
words = [{"text": w.word.strip(), "start": w.start, "end": w.end} for segment in segments for w in segment.words or [] if w.end > w.start and w.word.strip()]
result = {"objectKey":row["objectKey"],"lyrics":row["lyrics"],"duration":info.duration,"recordingSha256":hashlib.sha256(audio).hexdigest(),"wordTimestamps":words}
try:
    result.update(match_transcript(row["lyrics"], [(w["text"],w["start"],w["end"]) for w in words], info.duration))
except ValueError as error:
    result["error"] = str(error)
Path("/tmp/safari-review.json").write_text(json.dumps(result, ensure_ascii=False, indent=2))
print("Alignment:", result.get("error", "candidate"), "Words:", len(words))
