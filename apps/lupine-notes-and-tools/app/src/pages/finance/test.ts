// the finance pages in the test of the app (index.test.tsx): add two records with rows, the totals, read, edit a row,
// delete one, search; first: the first start, again: after the restart
import { router } from 'lupine.native.components';
import { dateKey, todayKey } from '../../data/models';
import { finances } from '../../data/store';
import { act, check, exists, go, press, shot, shown, sleep, swipeLeft, tap, text, type } from '../../test-kit';

export const first = async () => {
  await go('finance');
  check('finance page', shown('page-finance'), true);
  check('no records', exists('finance-empty'), true);
  await shot('finance-empty');

  // a new record: three empty rows, something is needed
  await press('finance-add', 800);
  check('edit page', shown('page-finance-edit'), true);
  check('three rows', `${exists('finance-item-amount-2')} ${exists('finance-item-amount-3')}`, 'true false');
  await press('finance-save', 300);
  check('needs a title or an amount', text('toast-text'), 'Please fill in a title or an amount');
  await type('finance-edit-title', 'Groceries');
  await type('finance-item-amount-0', '12.5');
  await type('finance-item-remark-0', 'Milk');
  await type('finance-item-amount-1', '-3');
  await type('finance-item-remark-1', 'Refund');
  await type('finance-item-amount-2', '1000');
  await press('finance-add-row', 300);
  await type('finance-item-amount-3', '0.25');
  await type('finance-edit-remark', 'Weekly shopping');
  check('the total follows the rows', text('finance-edit-total'), '1,009.75');
  await shot('finance-edit');
  await press('finance-save', 900);
  check('added', text('toast-text'), 'Record added');
  check('edit page closed', exists('page-finance-edit'), false);

  // one of yesterday (the date of a new one comes with the route); an empty row is dropped
  const now = new Date();
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterday = dateKey(y);
  router.push('/finance-edit', { date: yesterday });
  await sleep(800);
  await type('finance-edit-title', 'Lunch');
  await press('finance-edit-color-e53935', 200);
  await type('finance-item-amount-0', '8');
  await type('finance-item-remark-0', 'Noodles');
  await press('finance-item-remove-1', 300);
  check('row removed', `${exists('finance-item-amount-1')} ${exists('finance-item-amount-2')}`, 'false true');
  await press('finance-save', 900);
  const [shop, lunch] = finances.list();
  check('two records, the newest first', `${finances.list().length} ${shop?.title} ${lunch?.title} ${lunch?.date === yesterday}`, '2 Groceries Lunch true');
  check('empty rows dropped', `${shop?.items.length} ${lunch?.items.length}`, '4 1');

  // the list: rows, days, the totals of the period
  await press('finance-period-month', 300);
  check('row total', text(`finance-amount-${shop.id}`), '1,009.75');
  check('row title', text(`finance-title-${lunch.id}`), 'Lunch');
  check('day total', text(`finance-day-total-${todayKey()}`), '1,009.75');
  check('a day of its own', exists(`finance-day-${yesterday}`), y.getMonth() === now.getMonth());
  check('month total', text('finance-total-value'), y.getMonth() === now.getMonth() ? '1,017.75' : '1,009.75');
  await press('finance-period-all', 300);
  check('total of all', `${text('finance-total-value')} ${text('finance-count-value')}`, '1,017.75 2');
  await shot('finance-list');

  // read, edit a row
  await tap(`finance-${shop.id}`);
  check('detail', text('finance-detail-title'), 'Groceries');
  check('detail rows', `${text('finance-detail-amount-1')} ${text('finance-detail-remark-1')}`, '-3.00 Refund');
  check('detail total', text('finance-detail-total'), '1,009.75');
  check('detail remark', text('finance-detail-remark'), 'Weekly shopping');
  await shot('finance-detail');
  await press('finance-detail-edit', 800);
  check('edit has the record', `${text('finance-edit-title')} ${text('finance-item-amount-2')}`, 'Groceries 1000');
  await type('finance-item-amount-2', '0', true);
  await type('finance-item-remark-2', 'Rent');
  check('the total follows', text('finance-edit-total'), '10,009.75');
  await press('finance-save', 900);
  check('saved', text('toast-text'), 'Saved');
  await sleep(300);
  check('detail follows', `${text('finance-detail-total')} ${text('finance-detail-remark-2')}`, '10,009.75 Rent');
  await press('header-back', 800);
  check('row follows', text(`finance-amount-${shop.id}`), '10,009.75');
  check('total follows', text('finance-total-value'), '10,017.75');

  // push a row aside: delete
  const x = act(`finance-${lunch.id}`, 'screenX');
  await swipeLeft(`finance-${lunch.id}`);
  check('the row moved aside', x - act(`finance-${lunch.id}`, 'screenX') > 100, true);
  await shot('finance-swipe');
  await press(`finance-delete-${lunch.id}`);
  check('asks', text('dialog-text'), 'Delete this record?');
  await press('dialog-ok', 900);
  check('deleted', `${exists(`finance-${lunch.id}`)} ${finances.list().length} ${text('finance-total-value')}`, 'false 1 10,009.75');

  // search the remarks of the rows
  await press('finance-search', 800);
  check('search page', shown('page-finance-search'), true);
  await type('search-input', 'refund');
  await sleep(400);
  check('found by a row', text(`finance-result-amount-${shop.id}`), '10,009.75');
  await shot('finance-search');
  await press(`finance-result-${shop.id}`, 800);
  check('found record', text('finance-detail-title'), 'Groceries');
  await press('header-back', 800);
  await press('header-back', 800);
  check('search closed', exists('page-finance-search'), false);
  await press('finance-period-month', 300);
  check('on the finance tab', router.tab(), '/finance');
};

export const again = async () => {
  await go('finance');
  await press('finance-period-all', 300);
  const [shop] = finances.list();
  check('the record was kept', `${finances.list().length} ${shop && text(`finance-title-${shop.id}`)} ${shop && text(`finance-amount-${shop.id}`)}`, '1 Groceries 10,009.75');
  await press('finance-period-month', 300);
};
