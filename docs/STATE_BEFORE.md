# Phonix — State Before Roles, Auto-Connect & Bug Sweep

- **Expo / RN**: Expo SDK 58 (`~58.1.1`), React Native `0.88.1`, Expo Router `~58.0.34`, NativeWind v4 (`tailwindcss` v3).
- **Theme**: Current root layout loads Poppins, Montserrat, and Inter; `bg` token (`colors.bg`) and `primary` (`colors.primary`) are used with `AppText`.
- **Roles**: `UserRole = "learner" | "parent" | "therapist"` exists in `mobile/src/types/index.ts` and `RoleSelector` during signup. **Gap**: all three roles land on the same 5-tab learner navigator (`home`, `lessons`, `progress`, `rewards`, `profile`) with no role-based route guards.
- **Linking**: No `inviteCodes` collection, no link creation/approval UI, no `focus` or `coachNotes` collections. `firebase/firestore.rules` has `users`, `attempts`, `progress`, and `links` (`{parentUid}_{learnerUid}`) with owner/approved-parent read rules.
- **Dashboards**: `mobile/app/dashboard/index.tsx` and `mobile/app/dashboard/sounds.tsx` are placeholder screens using `PlaceholderScreen`.
- **Game & Progress**: Phase 6 learning engine is in place (`game.ts`, `badges.json`, `badges.ts`, `adaptive.ts`, `progress.ts`, `useProgressStore.ts`, `useSessionStore.ts`, `session-summary.tsx`, `lessons.tsx`, `progress.tsx`, `rewards.tsx`).
- **Server connection**: `mobile/src/services/api.ts` uses a single static `API_URL` from `EXPO_PUBLIC_API_URL`. No AsyncStorage override, no `__DEV__` Expo host auto-detection, no parallel `/health` probe, no retry-once-on-network-failure, no global offline server banner.
- **Notifications**: `expo-notifications` is installed in `package.json`, not yet wired to daily practice reminders.
- **Tests**: Python `server/tests/` has pytest tests. Mobile has no Jest runner configured in `package.json` yet (`npx expo install jest-expo jest @types/jest --dev` needed to run JS unit tests).
