/// <reference path="../../../../node_modules/lupine.native.core/src/native-globals.d.ts" />
// Walks through the app inside a native shell built with --test: presses the real views, types into the real fields.
// The app is started twice (TEST RESTART): the second start checks what the first one kept on the device.
// Each part has its steps in pages/<part>/test.ts; the helpers are in test-kit.ts.
// first: it installs the storage of the device, which the controls and the app read when they start
import { runApp } from 'lupine.native.core/native';
import { storage, windowInfo } from 'lupine.native.core';
import { isWide, setLang, setThemePref } from 'lupine.native.components';
import { App } from './app';
import { clearAllData, flush, sync } from './data/store';
import { setLayout } from './shell/layout';
import { act, check, counts, shots, shown, sleep, until } from './test-kit';
import * as notes from './pages/notes/test';
import * as diary from './pages/diary/test';
import * as finance from './pages/finance/test';
import * as tools from './pages/tools/test';
import * as mine from './pages/mine/test';

// mine last: it changes the theme, the language and the menu
const parts = [notes, diary, finance, tools, mine];

const second = storage.get('test-phase') === 'restart';
// the checks of the first start count, too
const before = second ? Number(storage.get('test-passed')) || 0 : 0;
shots.n = second ? Number(storage.get('test-shots')) || 0 : 0;
storage.set('test-phase', null);
storage.set('test-passed', null);
storage.set('test-shots', null);
if (!second) {
  // a known start: on this device, light, English, tabs
  storage.set('provider', null);
  setThemePref('light');
  setLang('en');
  setLayout('tabs');
}

const started = Date.now();
runApp(App);
console.log(`TEST ${second ? 'second start' : 'mounted'} in ${Date.now() - started} ms, window ${JSON.stringify(windowInfo())}`);

const ready = async () => {
  await until(() => shown('page-notes') && sync.status() === 'ready', 10000);
  check('the data was read', sync.status(), 'ready');
  await sleep(500);
};

const first = async () => {
  await ready();
  await clearAllData();
  await sleep(300);
  const left = isWide() ? 240 : 0;
  check('notes fill the window', Math.round(act('page-notes', 'width')), Math.round(windowInfo().width - left));
  for (const part of parts) await part.first();
  // everything on the disk before the app is closed
  await flush();
  storage.set('test-phase', 'restart');
  storage.set('test-passed', String(counts.passed));
  storage.set('test-shots', String(shots.n));
  console.log(counts.failed ? `TEST RESULT FAILED ${counts.passed} ok, ${counts.failed} failed` : 'TEST RESTART');
};

const again = async () => {
  await ready();
  for (const part of parts) await part.again();
  console.log(`TEST RESULT ${counts.failed ? 'FAILED' : 'PASSED'} ${before + counts.passed} ok, ${counts.failed} failed`);
};

(second ? again() : first()).catch((e) => console.log(`TEST RESULT FAILED ${e && e.stack}`));
