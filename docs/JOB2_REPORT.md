# Job 2 report

## Changes

- Added 20 curated twisters with CMUdict `expectedPhonemes` and copied the catalog to mobile.
- Added `/score/twister`, shared audio conversion/transcription/scoring code, lenient thresholds,
  12-second support, cut-short warning, and per-word clear/unclear/missing results.
- Added the learner-only twister list, practice, slow speech, 12-second recorder, highlighted
  unclear words, word playback, retry, and best scores.
- Added separate `twisterPoints`/`twisterCount` user counters and `kind: "twister"` attempts;
  dashboards can ignore these attempts unless extended later.
- Added synthetic per-word unit tests (3 passed).

## Publish/restart

- Restart the FastAPI server after deploying code.
- Publish Firestore rules/indexes if the Firebase project has not received them.

## Manual checklist

- Open Start practice and choose Words or Tongue twisters.
- Confirm learners only can open twister routes.
- Listen slowly and verify speech is slower.
- Record under 12 seconds and verify per-word result and cut-short warning.
- Tap unclear words and verify word playback.
- Confirm twister results update twister counters without changing word/sound accuracy, badges,
  streak, or the normal attempts dashboard.

## Limits

Fast speech is difficult for Whisper/wav2vec2 and twister results are a rough guide.
