# Job 1 report

## Root causes

- Collection listeners for links must remain constrained by `parentUid == auth uid` or
  `learnerUid == auth uid`; unconstrained/incorrectly constrained collections may be denied.
- Cross-user profile reads were avoided by copying names and roles onto link and invite-code
  documents.
- Invite-code state was not persisted in a learner-readable profile field and the learner UI had
  no delete control.
- The old rules did not require all likely list-query constraints explicitly and had less precise
  link/invite behavior.
- Emulator validation was unavailable: Java and/or firebase-tools were not usable in this
  environment, so rules tests could not be executed.

## Fixes

- Reworked [firestore.rules](../firebase/firestore.rules) with comments and deterministic link IDs.
- Persisted active invite code metadata on `users/{uid}`, with create/regenerate/delete support.
- Normalized entered codes (trim, uppercase, whitespace/hyphens, common ambiguous characters).
- Added therapist search/sort/needs-attention and real recent-attempt display.
- Added [firestore.indexes.json](../firebase/firestore.indexes.json) entries for attempts and links.

## Publish

Publish `firebase/firestore.rules` and `firebase/firestore.indexes.json` in the Firebase Console.
The exact repository copies are the source to publish.

## Checkpoint

- `npx tsc --noEmit`: passed.
- Mobile Jest: 6 passed / 2 failed in pre-existing game utility expectations.
- `npx expo-doctor`: 19/20 passed; Expo patch mismatches remain for expo, notifications,
  router, worklets, and jest-expo.
