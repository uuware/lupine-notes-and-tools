// the notes in the test of the app (index.test.tsx): add, read, edit, delete, push aside, search
import { isWide, router } from 'lupine.native.components';
import { notes } from '../../data/store';
import { act, check, exists, press, shot, shown, sleep, swipeLeft, tap, text, type } from '../../test-kit';

export const first = async () => {
  check('no notes', exists('notes-empty'), true);
  check('tabs', exists('tab-notes'), true);
  await shot('notes-empty');
  if (!isWide()) {
    // the drawer of the tabs layout: settings and the theme, not the tabs
    await press('menu-button');
    check('drawer without the tabs', `${exists('menu-settings')} ${exists('menu-notes')}`, 'true false');
    await press('side-menu-mask');
    check('drawer closed', exists('side-menu'), false);
  }

  // add: something is needed
  await press('note-add', 800);
  check('edit page', shown('page-note-edit'), true);
  await press('edit-save', 300);
  check('needs a text', text('toast-text'), 'Please write something');
  await type('edit-title', 'Shopping list');
  await press('edit-color-e53935', 200);
  await type('edit-content', 'Milk, eggs, bread 你好 😀');
  await shot('notes-edit');
  await press('edit-save', 900);
  check('added', text('toast-text'), 'Note added');
  check('edit page closed', exists('page-note-edit'), false);
  await press('note-add', 800);
  await type('edit-title', 'Meeting notes');
  await press('edit-color-1e88e5', 200);
  await type('edit-content', 'Project kickoff at 10:00, room 3');
  await press('edit-save', 900);
  const [meet, shop] = notes.list();
  check('two notes, the newest first', `${notes.list().length} ${meet?.title} ${shop?.title}`, '2 Meeting notes Shopping list');
  check('row', text(`note-title-${shop.id}`), 'Shopping list');
  await shot('notes-list');

  // read, edit, delete
  await tap(`note-${shop.id}`);
  check('detail', text('detail-title'), 'Shopping list');
  check('detail text', text('detail-content'), 'Milk, eggs, bread 你好 😀');
  await shot('notes-detail');
  await press('detail-edit', 800);
  check('edit has the note', text('edit-title'), 'Shopping list');
  await type('edit-title', ' for Sunday', true);
  await press('edit-save', 900);
  check('saved', text('toast-text'), 'Saved');
  await sleep(300);
  check('detail follows', text('detail-title'), 'Shopping list for Sunday');
  check('row follows', text(`note-title-${shop.id}`), 'Shopping list for Sunday');
  await press('detail-delete');
  check('asks', text('dialog-text'), 'Delete this note?');
  await press('dialog-ok', 900);
  check('deleted', `${exists('page-note-detail')} ${exists(`note-${shop.id}`)} ${notes.list().length}`, 'false false 1');

  // push a row aside: edit and delete
  const x = act(`note-${meet.id}`, 'screenX');
  await swipeLeft(`note-${meet.id}`);
  check('the row moved aside', x - act(`note-${meet.id}`, 'screenX') > 100, true);
  await shot('notes-swipe');
  await press(`note-delete-${meet.id}`);
  await press('dialog-cancel', 500);
  check('kept', exists(`note-${meet.id}`), true);
  check('the row closed', Math.round(act(`note-${meet.id}`, 'screenX')), Math.round(x));

  // search, and what was searched for
  await press('notes-search', 800);
  check('search page', shown('page-note-search'), true);
  await type('search-input', 'zzz');
  await sleep(300);
  check('nothing found', exists('search-empty'), true);
  act('search-input-clear', 'click');
  await sleep(200);
  await type('search-input', 'kickoff');
  await sleep(400);
  check('found in the text', exists(`search-result-${meet.id}`), true);
  await shot('notes-search');
  await press(`search-result-${meet.id}`, 800);
  check('found note', text('detail-title'), 'Meeting notes');
  await press('header-back', 800);
  await press('search-input-clear', 300);
  check('history', exists('search-history-0'), true);
  await press('search-history-0', 400);
  check('from the history', text('search-input'), 'kickoff');
  await press('search-input-clear', 300);
  await press('search-clear-history', 300);
  check('history cleared', exists('search-history-0'), false);
  await press('header-back', 800);
  check('search closed', exists('page-note-search'), false);
  check('on the notes', router.tab(), '/');
};

export const again = async () => {
  const [meet] = notes.list();
  check('the note was kept', `${notes.list().length} ${meet && text(`note-title-${meet.id}`)}`, '1 Meeting notes');
};
