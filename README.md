<p align="center">
  <img src="assets/images/icon.png" alt="Chibisafe Mobile" width="128" height="128" />
</p>

<h1 align="center">Chibisafe Mobile</h1>

<p align="center">
  Upload files to your self-hosted <a href="https://github.com/chibisafe/chibisafe">Chibisafe</a> instance — straight from your phone's share sheet.
</p>

<p align="center">
  <img alt="Platform" src="https://img.shields.io/badge/platform-iOS%20%7C%20Android-blue" />
  <img alt="Expo SDK" src="https://img.shields.io/badge/Expo%20SDK-54-000020?logo=expo" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white" />
  <img alt="License" src="https://img.shields.io/github/license/chibisafe/mobile-app" />
</p>

---

<!-- Screenshots — replace these placeholders with actual device screenshots -->
<p align="center">
  <img src=".github/screenshots/history.png" alt="Upload History" width="200" />
  &nbsp;&nbsp;
  <img src=".github/screenshots/gallery.png" alt="Gallery" width="200" />
  &nbsp;&nbsp;
  <img src=".github/screenshots/upload.png" alt="Upload Sheet" width="200" />
  &nbsp;&nbsp;
  <img src=".github/screenshots/settings.png" alt="Settings" width="200" />
</p>

---

## Features

- **Share sheet integration** — Share files from any app directly to your Chibisafe server. Select Chibisafe from the OS share menu, pick an album, tap upload, done.
- **Album browser** — Browse all your albums in a searchable list, then view files in a 3-column thumbnail grid with pagination.
- **Media viewer** — Full-screen image viewer with pinch-to-zoom (up to 8x) and double-tap zoom. Videos play inline with looping and picture-in-picture support.
- **Upload history** — See every upload with its status (uploading, completed, failed). Tap any completed upload to copy its URL.
- **Background notifications** — Upload progress and completion are reported via local notifications, so you can leave the app immediately after hitting upload.
- **Album picker with recents** — Your 5 most recently used albums appear at the top for quick selection.
- **Secure storage** — Your API key is stored in the OS keychain via `expo-secure-store`, never in plain text.
- **Dark theme** — Matches the Chibisafe web UI aesthetic. Dark by default, easy on the eyes.

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (package manager)
- [Expo CLI](https://docs.expo.dev/get-started/installation/)
- A running [Chibisafe](https://github.com/chibisafe/chibisafe) instance with an API key

### Install

```bash
git clone https://github.com/chibisafe/mobile-app.git
cd mobile-app
bun install
```

### Development

> **Note:** This app requires a [development build](https://docs.expo.dev/develop/development-builds/introduction/) — it does not run in Expo Go.

```bash
# Generate native projects
bunx expo prebuild

# Run on Android
bun run android

# Run on iOS
bun run ios
```

### Build a Release APK

```bash
bun run build:apk
```

The APK will be at `android/app/build/outputs/apk/release/`.

## Usage

1. Open the app and go to the **Settings** tab.
2. Enter your Chibisafe server domain (e.g. `https://chibisafe.example.com`) and API key.
3. Tap **Test Connection** to verify — you'll see a green "Connected" status.
4. That's it. Now share any file from another app, pick **Chibisafe** from the share menu, optionally choose an album, and tap **Upload**.

## Project Structure

```
app/                        Expo Router screens
  (tabs)/
    index.tsx               Upload history (home tab)
    gallery.tsx             Albums & file browser
    settings.tsx            Server configuration
  upload.tsx                Upload modal (share intent target)
  _layout.tsx               Root layout with share intent listener
src/
  api/client.ts             Chibisafe API client
  components/
    AlbumPicker.tsx         Album selection with recents & search
    ConnectionStatus.tsx    Server status indicator
    FileCard.tsx            Upload history row item
    ImageViewer.tsx         Full-screen media viewer
    UploadSheet.tsx         Upload confirmation sheet
  services/upload.ts        Upload logic with retries & notifications
  store/storage.ts          In-memory cache backed by AsyncStorage
  theme/index.ts            Colors, spacing, typography
  types/index.ts            Shared TypeScript interfaces
```

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Expo SDK 54](https://expo.dev/) + [React Native](https://reactnative.dev/) |
| Navigation | [Expo Router](https://docs.expo.dev/router/introduction/) (file-based) |
| Language | [TypeScript](https://www.typescriptlang.org/) (strict) |
| Storage | [AsyncStorage](https://react-native-async-storage.github.io/async-storage/) + [SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/) |
| Share intent | [expo-share-intent](https://github.com/nicoleyghu/expo-share-intent) |
| Media | [expo-image](https://docs.expo.dev/versions/latest/sdk/image/) + [expo-video](https://docs.expo.dev/versions/latest/sdk/video/) |
| Notifications | [expo-notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) (local) |

## API Compatibility

The app talks to the [Chibisafe API](https://github.com/chibisafe/chibisafe):

| Endpoint | Purpose |
|---|---|
| `GET /api/settings` | Test connection, fetch server config |
| `GET /api/albums` | List all albums |
| `GET /api/album/:uuid` | List files in an album (paginated) |
| `POST /api/upload` | Upload a file (multipart) |

Authentication is via the `x-api-key` header.

## Contributing

Contributions are welcome! Please open an issue first to discuss what you'd like to change.

```bash
# Lint
bun run lint

# Format
bun run format
```

## License

See [LICENSE](LICENSE) for details.

---

<p align="center">
  Made for <a href="https://github.com/chibisafe/chibisafe">Chibisafe</a>
</p>
