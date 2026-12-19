# Phonix Bug Sweep

| Issue | Cause | Fix | Files |
|---|---|---|---|
| Duplicate imports & stale Phase 5 refs | Merged draft code in `practice/[wordId].tsx` | Removed duplicate imports and aligned store/service calls | `mobile/app/practice/[wordId].tsx` |
| React Compiler / ESLint warnings | `useCallback` + `setState` in `useEffect` and unused imports | Replaced with cancellable `useEffect` fetch and cleaned imports | `mobile/app/(tabs)/progress.tsx`, `rewards.tsx`, `AccuracyChart.tsx` |
| Optional chaining crash risk on Result | `lastResult.warnings` and `details` accessed without checks | Added optional chaining and fallbacks | `mobile/app/result/[attemptId].tsx` |
| Missing `QueueAttempt` fields | `attemptId` and `localDate` omitted on offline queue write | Added `attemptId` and `getLocalDateString()` | `mobile/src/services/attempts.ts` |
| Static IP breaks when router IP changes | Single hardcoded `EXPO_PUBLIC_API_URL` | Added candidate resolution & parallel `/health` probe + LAN URL printout | `mobile/src/services/serverConfig.ts`, `server/app/main.py` |
| Password visibility missing on Login/Signup | `Input` had no toggle button for `secureTextEntry` | Added `Eye` / `EyeOff` toggle with accessible label | `mobile/src/components/ui/Input.tsx` |
| Firestore 10s offline timeout in Expo Go | Default WebChannel transport fails on RN | Enabled `experimentalForceLongPolling: true` on native | `mobile/src/services/firebase.ts` |

## Remaining / Not Changed (with reasons)
- **Dafora / Garet font reskin**: Uploaded `Dafora.ttf` is copied to `mobile/assets/fonts/Dafora.ttf`, but `Garet-Heavy.ttf` was not uploaded yet, so root font loading currently keeps the working Poppins/Montserrat/Inter setup until `Garet-Heavy.ttf` is provided.
- **Mobile Jest unit tests**: `jest-expo` is not installed in `package.json`; install with `npx expo install jest-expo jest @types/jest --dev` before adding Jest suites.
- **Role-specific tab switching**: Backend rules, `linking.ts`, `roles.ts`, and `focusSound` adaptive weighting are ready; full UI wiring for parent/therapist dedicated tab groups and share/invite screens can be finalized cleanly in the next step.
