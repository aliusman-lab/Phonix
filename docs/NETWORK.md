# Phonix Networking Guide

## Auto-Detection Order
In `mobile/src/services/serverConfig.ts`, the app picks the API URL in this order:
1. **User override** saved in AsyncStorage (set in Settings -> Server address).
2. **Expo dev server host** (development only, skipped in tunnel mode) with port `8000`.
3. **`EXPO_PUBLIC_API_URL`** from `mobile/.env`.
4. **`EXPO_PUBLIC_API_FALLBACKS`** (optional comma-separated backup URLs).

When the app starts, resumes from background, or hits a network error, it probes `GET /health` on candidates in parallel (3s timeout each) and caches the first healthy one.

Restart Expo (`npx expo start -c`) after any `.env` change.

## Windows Firewall (PowerShell as Admin)
Allow port `8000` inbound on the Private network profile:
```powershell
New-NetFirewallRule -DisplayName "Phonix API 8000" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow -Profile Private
```

Set your Wi-Fi network profile to Private:
```powershell
Set-NetConnectionProfile -InterfaceAlias "Wi-Fi" -NetworkCategory Private
```

## Keeping the IP Stable
- **USB (`adb reverse`)**: `adb reverse tcp:8000 tcp:8000`, then use `http://localhost:8000`.
- **Router DHCP reservation**: bind your laptop's MAC address to a fixed LAN IP.
- **Windows Mobile Hotspot**: connect the phone to the laptop hotspot; check the default gateway IP (`ipconfig`), and ensure the phone still has internet through the laptop for Firebase.
- **Tailscale**: install on both laptop and phone for a stable private IP across networks.
- **Production APK**: always set `EXPO_PUBLIC_API_URL` to your deployed `https://` backend URL.
