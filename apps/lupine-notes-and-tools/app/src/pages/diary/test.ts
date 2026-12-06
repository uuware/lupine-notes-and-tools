// the diary pages in the test of the app (index.test.tsx); first: the first start, again: after the restart
import { router } from 'lupine.native.components';
import { dateKey, todayKey } from '../../data/models';
import { diaries } from '../../data/store';
import { check, exists, go, press, shot, shown, sleep, swipeLeft, tap, text, type, until } from '../../test-kit';
import { dayText } from './diary';

const now = new Date();
const today = now.getDate();
/** another day of this month */
const other = today === 1 ? 2 : 1;
const otherKey = dateKey(new Date(now.getFullYear(), now.getMonth(), other));
const titles = () => diaries.list().map((d) => d.title).join('|');
const entryOf = (key: string) => diaries.list().find((d) => d.date === key);

export const first = async () => {
  await go('diary');
  check('diary page', shown('page-diary'), true);
  check('no entries', exists('diary-empty'), true);
  await shot('diary-empty');

  // today, by the button: something is needed
  await press('diary-add', 800);
  check('edit page', shown('page-diary-edit'), true);
  check('for today', text('diary-edit-date-text'), dayText(todayKey()).split(' · ')[0]);
  await press('diary-edit-save', 300);
  check('needs a text', text('toast-text'), 'Please write something');
  await type('diary-edit-title', 'Sunday walk');
  await press('diary-edit-color-43a047', 200);
  await type('diary-edit-content', 'Walked in the park. Sun and wind 你好 😀');
  await shot('diary-edit');
  await press('diary-edit-save', 900);
  check('added', text('toast-text'), 'Entry added');
  check('edit page closed', exists('page-diary-edit'), false);

  // another day, by the calendar
  await press(`diary-calendar-${other}`, 800);
  check('edit for that day', text('diary-edit-date-text'), dayText(otherKey).split(' · ')[0]);
  await type('diary-edit-title', 'Rainy day');
  await type('diary-edit-content', 'Read a book all day.');
  await press('diary-edit-save', 900);
  const walk = entryOf(todayKey())!;
  const rain = entryOf(otherKey)!;
  check('two entries, the newest day first', titles(), other < today ? 'Sunday walk|Rainy day' : 'Rainy day|Sunday walk');
  check('the days are marked', `${!!walk} ${!!rain}`, 'true true');
  check('row', text(`diary-title-${rain.id}`), 'Rainy day');
  check('row date', text(`diary-date-${rain.id}`), dayText(otherKey));
  await shot('diary-list');

  // the filter: the month the calendar shows, its year, all
  await press('diary-calendar-previous', 500);
  check('nothing last month', `${exists('diary-none')} ${exists(`diary-${walk.id}`)}`, 'true false');
  await shot('diary-last-month');
  await press('diary-filter-year', 400);
  check('the year of last month', exists(`diary-${walk.id}`), now.getMonth() > 0);
  await press('diary-filter-all', 400);
  check('all', `${exists(`diary-${walk.id}`)} ${exists(`diary-${rain.id}`)}`, 'true true');
  await press('diary-filter-month', 400);
  await press('diary-calendar-next', 500);
  check('this month again', `${exists(`diary-${walk.id}`)} ${exists(`diary-${rain.id}`)} ${exists('diary-none')}`, 'true true false');

  // the button on a day that has an entry: that entry is opened
  await press('diary-add', 800);
  check('opened instead', `${exists('diary-edit-opened')} ${text('diary-edit-title')}`, 'true Sunday walk');
  await press('header-back', 800);

  // read, edit, delete: a marked day opens its entry
  await press(`diary-calendar-${today}`, 800);
  check('detail', text('diary-detail-title'), 'Sunday walk');
  check('detail date', text('diary-detail-date'), dayText(todayKey()));
  check('detail text', text('diary-detail-content'), 'Walked in the park. Sun and wind 你好 😀');
  await shot('diary-detail');
  await press('diary-detail-edit', 800);
  check('edit has the entry', text('diary-edit-title'), 'Sunday walk');
  await type('diary-edit-title', ' with Anna', true);
  await press('diary-edit-save', 900);
  check('saved', text('toast-text'), 'Saved');
  await sleep(300);
  check('detail follows', text('diary-detail-title'), 'Sunday walk with Anna');
  check('row follows', text(`diary-title-${walk.id}`), 'Sunday walk with Anna');
  await press('diary-detail-delete');
  check('asks', text('dialog-text'), 'Delete this diary entry?');
  await press('dialog-ok', 900);
  await until(() => !exists('page-diary-detail'));
  check('deleted', `${exists('page-diary-detail')} ${exists(`diary-${walk.id}`)} ${diaries.list().length} ${!!entryOf(todayKey())}`, 'false false 1 false');

  // push a row aside: edit and delete
  await tap(`diary-${rain.id}`);
  check('a row opens its entry', text('diary-detail-title'), 'Rainy day');
  await press('header-back', 800);
  await swipeLeft(`diary-${rain.id}`);
  await shot('diary-swipe');
  await press(`diary-row-delete-${rain.id}`);
  await press('dialog-cancel', 500);
  check('kept', exists(`diary-${rain.id}`), true);
  await swipeLeft(`diary-${rain.id}`);
  await press(`diary-row-edit-${rain.id}`, 800);
  check('edit from the row', `${shown('page-diary-edit')} ${text('diary-edit-title')}`, 'true Rainy day');
  await press('header-back', 800);

  // search
  await press('diary-search', 800);
  check('search page', shown('page-diary-search'), true);
  await type('search-input', 'zzz');
  await sleep(300);
  check('nothing found', exists('search-empty'), true);
  await press('search-input-clear', 200);
  await type('search-input', 'book');
  await sleep(400);
  check('found in the text', exists(`search-result-${rain.id}`), true);
  await shot('diary-search');
  await press(`search-result-${rain.id}`, 800);
  check('found entry', text('diary-detail-title'), 'Rainy day');
  await press('header-back', 800);
  await press('search-input-clear', 300);
  await press('search-clear-history', 300);
  await press('header-back', 800);
  check('search closed', exists('page-diary-search'), false);
  check('on the diary', router.tab(), '/diary');
};

export const again = async () => {
  await go('diary');
  const rain = entryOf(otherKey);
  check('the entry was kept', `${diaries.list().length} ${rain && text(`diary-title-${rain.id}`)}`, '1 Rainy day');
  check('today has none', `${!!entryOf(todayKey())} ${exists('diary-none')}`, 'false false');
  await shot('diary-again');
};
