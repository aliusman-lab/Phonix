# Release Checklist
- Confirm the production API URL and required EXPO_PUBLIC environment variables.
- Run `npx tsc --noEmit`, `npm test -- --runInBand`, `npx expo lint`, and `npx expo-doctor`.
- Publish the reviewed `firebase/firestore.rules` and `firebase/firestore.indexes.json`.
- Replace placeholder [assets/images/logo.png](../assets/images/logo.png) and provide required Lottie files.
- Verify sign-in, linking, learner practice, twisters, offline retry, and supervisor dashboards.
- Test Android APK and iOS build on small and large-text devices.
- Confirm splash, icon, notification/banner, permissions, deep links, and background behavior.
- Check logs for permission, deprecation, timer, listener, and unhandled-rejection errors.
