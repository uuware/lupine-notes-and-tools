# lupine-notes-and-tools

Notes, a diary, finance records and small tools (days that matter, habits, to-dos, a focus timer) in one app for iOS, Android, macOS, Windows and the web. The data stays on the device, or goes to your own GitHub, Dropbox or Google Drive; there is no server of its own. Made with [Lupine.js](https://github.com/uuware/lupine.js) · [Live demo](https://uuware.github.io/lupine-notes-and-tools/)

<!-- screenshots macos=9 windows=23 web=/ ios=3,26 android=16,24 -->
<table>
  <tr><th>macOS</th><th>Windows</th><th>Web</th></tr>
  <tr><td><a href="apps/lupine-notes-and-tools/docs/macos-9-diary-list.png"><img src="apps/lupine-notes-and-tools/docs/macos-9-diary-list.png" width="253" alt="macOS"></a></td><td><a href="apps/lupine-notes-and-tools/docs/windows-23-tools-list.png"><img src="apps/lupine-notes-and-tools/docs/windows-23-tools-list.png" width="253" alt="Windows"></a></td><td><a href="apps/lupine-notes-and-tools/docs/web-1.png"><img src="apps/lupine-notes-and-tools/docs/web-1.png" width="253" alt="Web"></a></td></tr>
</table>
<table>
  <tr><th colspan="2">iOS</th><th colspan="2">Android</th></tr>
  <tr><td><a href="apps/lupine-notes-and-tools/docs/ios-3-notes-list.png"><img src="apps/lupine-notes-and-tools/docs/ios-3-notes-list.png" width="183" alt="iOS"></a></td><td><a href="apps/lupine-notes-and-tools/docs/ios-26-tools-focus.png"><img src="apps/lupine-notes-and-tools/docs/ios-26-tools-focus.png" width="183" alt="iOS"></a></td><td><a href="apps/lupine-notes-and-tools/docs/android-16-finance-list.png"><img src="apps/lupine-notes-and-tools/docs/android-16-finance-list.png" width="183" alt="Android"></a></td><td><a href="apps/lupine-notes-and-tools/docs/android-24-tools-habit.png"><img src="apps/lupine-notes-and-tools/docs/android-24-tools-habit.png" width="183" alt="Android"></a></td></tr>
</table>
<!-- /screenshots -->

## Run it

```bash
npm install
cp .env-sample .env                                   # then fill in the keys (CRYPTO_KEY ...)
npm run dev                                           # the site, http://localhost:11080
npm run run-mac                                       # or run-ios, run-android, run-exe
npm run native -- test macos --app=lupine-notes-and-tools          # its tests
```

The app is in `apps/lupine-notes-and-tools/app/src`; see [its README](apps/lupine-notes-and-tools/README.md) for the folders, where the data is kept and the commands. The apps for phones and desktops need their tools (Xcode, Android Studio, Visual Studio): `npx lupine-native doctor` tells what is missing. See [Getting started](https://uuware.github.io/lupine.js/en/native/started).

## GitHub Pages

`npm run build`, then `npm run cp-docs` copies the page to `docs/`; in the settings of the repository, Pages from the `docs` folder of the branch.

---

Powered by [Lupine.js](https://github.com/uuware/lupine.js). If you find it helpful, a star on [GitHub](https://github.com/uuware/lupine.js) is always appreciated ⭐️
