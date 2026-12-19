<p align="center">
  <img src="./assets/hirafi-logo.svg" alt="hirafi" width="420">
</p>

<p align="center">تجمع الحرفيين..</p>

## Hirafi mobile app

Hirafi is a cross-platform app for saving up to 20 names and 10-digit phone numbers. Contacts are stored locally on the device.

### Run the app

1. Install [Node.js](https://nodejs.org/) and the Expo Go app on your phone.
2. From this repository, run:

   ```sh
   cd app
   npm install
   npx expo start
   ```

3. Scan the QR code with Expo Go to open Hirafi on Android or iPhone.

To run on an Android emulator, use `npm run android`. Building an iOS native app locally requires macOS and Xcode.

### Build an Android APK

Sign in to an Expo account, then run:

```sh
cd app
npx eas-cli@latest build --platform android --profile preview
```
