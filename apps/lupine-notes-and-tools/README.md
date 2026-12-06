# Lupine Notes

Notes, a diary, finance records and small tools (days that matter, habits, to-dos, a focus timer) in one app for iOS, Android, macOS, Windows and the web. The data stays on the device, or goes to your own GitHub repository, Dropbox or Google Drive folder: the app talks to them directly, there is no server of its own. Made with [Lupine.js](https://github.com/uuware/lupine.js) (lupine.native).

[Live demo](https://uuware.github.io/lupine-notes-and-tools/) · [Repository](https://github.com/uuware/lupine-notes-and-tools)

<!-- screenshots macos=9 windows=23 web=/ ios=3,26 android=16,24 -->
<table>
  <tr><th>macOS</th><th>Windows</th><th>Web</th></tr>
  <tr><td><a href="docs/macos-9-diary-list.png"><img src="docs/macos-9-diary-list.png" width="253" alt="macOS"></a></td><td><a href="docs/windows-23-tools-list.png"><img src="docs/windows-23-tools-list.png" width="253" alt="Windows"></a></td><td><a href="docs/web-1.png"><img src="docs/web-1.png" width="253" alt="Web"></a></td></tr>
</table>
<table>
  <tr><th colspan="2">iOS</th><th colspan="2">Android</th></tr>
  <tr><td><a href="docs/ios-3-notes-list.png"><img src="docs/ios-3-notes-list.png" width="183" alt="iOS"></a></td><td><a href="docs/ios-26-tools-focus.png"><img src="docs/ios-26-tools-focus.png" width="183" alt="iOS"></a></td><td><a href="docs/android-16-finance-list.png"><img src="docs/android-16-finance-list.png" width="183" alt="Android"></a></td><td><a href="docs/android-24-tools-habit.png"><img src="docs/android-24-tools-habit.png" width="183" alt="Android"></a></td></tr>
</table>
<!-- /screenshots -->

| Folder | |
| --- | --- |
| `app/` | the app (`app/package.json`: `lupineNative`): `src/app.tsx` the frame and the routes, `src/data` the data (models, where it is kept, the four lists), `src/pages/<part>` the pages of notes, diary, finance, tools and mine, `src/shell` the menu, the search page, the texts |
| `web/` | the page of the site: the web version of the app, rendered on the server; `web/src/lupine-notes-and-tools/` is the copy for GitHub Pages |
| `lupine.json` | what `npm run dev` builds; `"nativeApp": "app"` gives the build the settings of lupine.native |
| no `api/` | the default server of lupine-build: the web files and the pages rendered on the server |

## The data

| | |
| --- | --- |
| This device | files in the documents folder of the app (`lupine_data_v2/<part>/list.json` and one file per item); in the browser, its own storage |
| GitHub | a fine-grained token with *Contents: read and write* on one repository; the files go to the folder `lupine_data_v2` |
| Dropbox | the key and secret of your Dropbox app and a refresh token (the app gets it from the code of the authorize page) |
| Google Drive | a client id, secret and refresh token (OAuth playground) and the id of a folder |

Mine > Cloud sync chooses the place, tests the settings and can copy the data shown now to the new place. The tokens are kept in the keychain of the system (Keychain, Android Keystore, Windows data protection). Mine > Backup writes one JSON file with everything and reads it back; backups of the first version of the app can be read, too. On the first start after an update from the first version (a web app in a shell), the app takes over its data and settings on Android, iOS and the web.

## Commands

```bash
npm run run-mac          # macOS
npm run run-ios          # the iOS simulator or a phone
npm run run-android      # an emulator or a phone
npm run run-exe          # Windows (from a Mac: built with the cross compiler, run with Wine)
npm run native -- web --app=lupine-notes-and-tools --watch     # a static page, without the server
npm run native -- test macos --app=lupine-notes-and-tools      # the tests (app/src/index.test.tsx)
npm run build-android    # the bundle for the store
npm run bump             # the next version
```

The builds go to `dist/native/<name of app/package.json>/<platform>`. The apps for phones and desktops need their tools (Xcode, Android Studio, Visual Studio): `npx lupine-native doctor` tells what is missing.

The site: `npm run dev` with `lupine-notes-and-tools` in `APPS` of `.env`. The address bar follows the pages of the app (`/diary`, `/note/1`).

Texts: `t('notes.empty', 'No notes yet')` in the code, Chinese in `app/src/shell/locales/zh-CN.ts` and `app/src/pages/<part>/zh-CN.ts`. Tests: `app/src/index.test.tsx` runs the steps of each part (`app/src/pages/<part>/test.ts`).
