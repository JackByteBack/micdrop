# MicDrop

**Drop in. Grab a mic. Hang out.**

An Android voice-party app: browse live rooms by category, join a room, and take one of eight mic
seats. Built with React Native + Expo, Supabase and LiveKit.

<p align="center">
  <img src="docs/screenshots/login.png" alt="MicDrop sign-in screen" width="320" />
</p>

> `app.json` still uses the `viberoom` slug and `com.viberoom.app` package — the display name and
> identifiers are migrated to MicDrop in a later task.

## Status — Stage 2 of 6: Rooms (core)

| Stage | Scope | State |
| --- | --- | --- |
| 1. Base | App shell, theme, tabs, Supabase auth, profile + avatar | done |
| **2. Rooms** | **Room list & creation, LiveKit tokens, join audio, mic seats, chat, owner controls** | **in progress** |
| 3. Social | Friends, DMs, report & block | not started |
| 4. Economy | Wallet, gifts, store, lucky bag, levels | not started |
| 5. Party extras | Shared music, draw & guess, ludo, dominoes | not started |
| 6. Ship | Push notifications, state polish, EAS release build | not started |

Stage 2 checklist:

- [x] `rooms` table with RLS, create-room sheet, room list with categories and search
- [x] Edge Function issuing LiveKit tokens for authenticated users
- [x] Join a room over LiveKit with audio session handling
- [x] 8 mic seats backed by participant attributes — take, leave, mute
- [ ] Room text chat and join messages
- [ ] Owner controls: lock seat, mute, kick, room password

## Stack

- **App** — React Native 0.88, Expo SDK 58 (development build), TypeScript, Expo Router, Reanimated
- **Backend** — Supabase: Postgres with Row Level Security, Auth, Storage, Edge Functions (Deno)
- **Audio** — LiveKit (`@livekit/react-native`), tokens minted server-side only
- **State** — small `useSyncExternalStore` session store, no context provider

## Project layout

```
src/app/                  routes — index (Home), messages, profile, _layout
src/components/           login screen, room modal, create-room sheet, tabs, themed primitives
src/lib/                  supabase client + auth store, rooms, profile, livekit token fetch
src/constants/theme.ts    light/dark palette, spacing scale, fonts
supabase/migrations/      profiles and rooms schema, RLS policies, bucket setup
supabase/functions/       livekit-token — authenticated room token issuer
docs/screenshots/         README screenshots
```

## Run it

```bash
npm install
cp .env.example .env      # fill in your Supabase URL + anon key
npx expo start            # then press "a", or scan the QR with a development build
```

The app needs a **development build** (LiveKit ships native code, so Expo Go will not work):

```bash
npx eas-cli build --profile development --platform android
```

### Backend setup

1. Create a Supabase project and apply the migrations in order:
   `supabase/migrations/0001_profiles.sql`, `0002_rooms.sql`.
2. Create a LiveKit project (Cloud or self-hosted) and deploy the token function:

   ```bash
   npx supabase functions deploy livekit-token
   npx supabase secrets set LIVEKIT_API_KEY=… LIVEKIT_API_SECRET=… LIVEKIT_URL=wss://…
   ```

3. Keep secrets in Supabase Edge Function secrets only. The client ships nothing but the public
   anon key — all coin and token logic runs on the server.

## Rules this project follows

- Original name, logo, icons, art and copy — no assets are copied from any other app.
- Every table has Row Level Security; every read/write is owner-scoped by policy.
- Coins are virtual test currency: no payments, no cash-out, no betting.
- Every user can report, block and leave; room owners can mute and kick.

## License

MIT — see [LICENSE](LICENSE).
