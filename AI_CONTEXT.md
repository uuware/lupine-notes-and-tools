# AI context

This project is made with [lupine.js](https://github.com/uuware/lupine.js). Before changing code, read the skill `.agents/skills/lupine-framework/SKILL.md` and the references it points to (native apps, the web, the API, styles and themes).

- `apps/lupine-notes-and-tools/app`: the app (lupine.native): iOS, Android, macOS, Windows and the web. No DOM there, except in `*.web.tsx`.
- `apps/lupine-notes-and-tools/web`: the page of the site (lupine.web), with the app in it.
- No `api/`: the server is the default one of lupine-build (the web files and the pages rendered on the server).
- The data: `app/src/data` (`models.ts` the types, `providers.ts` this device / GitHub / Dropbox / Google Drive, `store.ts` the lists as signals, backups, the move from the first version). Pages read and write only through `store.ts`.
- The pages: `app/src/pages/<part>` (notes, diary, finance, tools, mine), each with its Chinese texts (`zh-CN.ts`) and its test steps (`test.ts`, run by `app/src/index.test.tsx`).
