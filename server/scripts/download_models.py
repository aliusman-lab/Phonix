"""Pre-download the local Whisper and wav2vec2 models."""

from faster_whisper import WhisperModel
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

WHISPER_MODEL = "base.en"
PHONEME_MODEL = "facebook/wav2vec2-lv-60-espeak-cv-ft"


def main() -> None:
    print("Downloading local models (no paid API).")
    print("Estimated sizes: Whisper base.en ~150 MB; wav2vec2 ~1.2 GB.")
    print("Set HF_HUB_DISABLE_SYMLINKS_WARNING=1 on Windows to suppress cache-link warnings.")
    try:
        print(f"[1/2] Faster-Whisper: {WHISPER_MODEL}")
        WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")
        print("[1/2] Faster-Whisper ready.")
        print(f"[2/2] wav2vec2: {PHONEME_MODEL}")
        Wav2Vec2Processor.from_pretrained(PHONEME_MODEL)
        Wav2Vec2ForCTC.from_pretrained(PHONEME_MODEL)
        print("[2/2] wav2vec2 ready.")
    except Exception as exc:
        print("Network or cache download failed.")
        print("Re-run this script; Hugging Face downloads resume when the network returns.")
        raise SystemExit(str(exc))


if __name__ == "__main__":
    main()
