/// <reference path="../../../../node_modules/lupine.native.core/src/native-globals.d.ts" />
// What the tests of the parts (pages/<part>/test.ts) share: they press the real views of a native shell built with --test.
import { Platform } from 'lupine.native.core';
import { isWide } from 'lupine.native.components';
import { layout } from './shell/layout';

// the shell built with --test drives its views: __lupine.test(testID, action, argument)
export const act = (id: string, action: string, arg?: unknown) => __lupine.test!(id, action, arg);
export const text = (id: string) => act(id, 'text');
export const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
export const exists = (id: string) => act(id, 'x') !== '<missing>';
export const until = async (ok: () => boolean, ms = 3000) => {
  for (let i = 0; i < ms / 50 && !ok(); i++) await sleep(50);
  return ok();
};

export const counts = { passed: 0, failed: 0 };
export const check = (name: string, actual: unknown, expected: unknown) => {
  const ok = actual === expected;
  if (ok) counts.passed++;
  else counts.failed++;
  console.log(`TEST ${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` -> ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`}`);
};
/** the pictures are numbered in the order they are taken (the README of the app chooses them by number) */
export const shots = { n: 0 };
/** The script that runs the test takes a picture; desktops do it themselves. */
export const shot = async (label: string) => {
  const name = `${++shots.n}-${label}`;
  await sleep(250);
  if (Platform.OS === 'macos' || Platform.OS === 'windows') act('', 'screenshot', `shot-${name}.png`);
  console.log(`SHOT ${name}`);
  await sleep(Platform.OS === 'macos' || Platform.OS === 'windows' ? 50 : 2500);
};
export const press = async (id: string, wait = 600) => {
  check(`press ${id}`, exists(id) && act(id, 'click'), true);
  await sleep(wait);
};
export const type = async (id: string, value: string, atEnd = false) => {
  act(id, 'focus');
  await sleep(250);
  if (atEnd) act(id, 'caret', String(text(id)).length);
  act(id, 'type', value);
  await sleep(150);
};
// a finger on a view: rows that can be pushed aside (Swipeable) take touches, not presses
export const touch = (id: string, kind: string, x: number) => act(id, 'touch', `${kind},${Date.now()},0|1,${x},30,${x},30`);
export const tap = async (id: string, wait = 800) => {
  check(`tap ${id}`, touch(id, 'start', 60), true);
  await sleep(60);
  touch(id, 'end', 60);
  await sleep(wait);
};
export const swipeLeft = async (id: string) => {
  touch(id, 'start', 320);
  for (let x = 300; x >= 120; x -= 20) {
    touch(id, 'move', x);
    await sleep(16);
  }
  touch(id, 'end', 120);
  await sleep(500);
};
export const shown = (id: string) => exists(id) && act(id, 'width') > 0;
/** to a tab: the tab bar, or the side menu (a drawer on phones) */
export const go = async (name: string) => {
  if (layout() === 'tabs') return press(`tab-${name}`);
  if (isWide()) return press(`side-${name}`);
  await press('menu-button');
  await press(`menu-${name}`, 900);
};

