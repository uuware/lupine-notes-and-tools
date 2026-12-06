// the tools pages in the test of the app (index.test.tsx): one tool of each kind, check-in, to-do, habit days, days that
// matter, the focus timer, delete; first: the first start, again: after the restart
import { router } from 'lupine.native.components';
import { dateKey, todayKey } from '../../data/models';
import { tools } from '../../data/store';
import { check, exists, go, press, shot, shown, sleep, swipeLeft, tap, text, type } from '../../test-kit';

const byTitle = (title: string) => tools.list().find((t) => t.title === title)!;
const two = (n: number) => String(n).padStart(2, '0');

const add = async (kind: string, title?: string) => {
  await press('tool-add', 500);
  await press(`option-${kind}`, 900);
  check(`edit page ${kind}`, shown('page-tool-edit'), true);
  if (title) await type('tool-edit-title', title);
};
const save = async () => {
  await press('tool-edit-save', 900);
  check('added', text('toast-text'), 'Tool added');
};

export const first = async () => {
  await go('tools');
  check('no tools', exists('tools-empty'), true);
  await shot('tools-empty');

  // days that matter: a title is needed
  await add('days_matter');
  await press('tool-edit-save', 300);
  check('needs a title', text('toast-text'), 'Please enter a title');
  await type('tool-edit-title', 'Birthday');
  await press('tool-edit-color-e53935', 200);
  await press('tool-edit-cycle-yearly', 200);
  check('every year', text('tool-edit-kind'), 'Days that matter');
  await shot('tools-edit-days');
  await save();
  const days = byTitle('Birthday');
  check('today', `${days.daysMatter?.cycle} ${text(`tool-days-${days.id}`)}`, 'yearly Today');
  // in 10 days, kept as the first version keeps yearly days (MM-DD)
  const soon = new Date();
  soon.setDate(soon.getDate() + 10);
  await tools.save({ id: days.id, daysMatter: { cycle: 'yearly', targetDate: `${two(soon.getMonth() + 1)}-${two(soon.getDate())}` } });
  await sleep(300);
  check('days count', text(`tool-days-${days.id}`), '10');

  // habit: checked in from the list
  await add('habit', 'Read 20 pages');
  await press('tool-edit-color-43a047', 200);
  await save();
  const habit = byTitle('Read 20 pages');
  check('no streak', text(`tool-sub-${habit.id}`), '0-day streak');
  await press(`tool-checkin-${habit.id}`, 400);
  check('checked in', `${text(`tool-sub-${habit.id}`)} ${tools.find(habit.id)?.habit?.checkInDates.join()}`, `1-day streak ${todayKey()}`);

  // to-do: done from the list
  await add('todo', 'Buy milk');
  await type('tool-edit-description', 'Two bottles, low fat');
  await save();
  const todo = byTitle('Buy milk');
  check('to-do', `${todo.todo?.description} ${todo.todo?.isCompleted}`, 'Two bottles, low fat false');
  await press(`tool-todo-${todo.id}`, 400);
  check('to-do done', tools.find(todo.id)?.todo?.isCompleted, true);

  // focus: one minute, a candle
  await add('focus', 'Deep work');
  await press('tool-edit-minutes-clear', 200);
  await type('tool-edit-minutes', '1');
  await press('tool-edit-anim-candle', 200);
  await shot('tools-edit-focus');
  await save();
  const focus = byTitle('Deep work');
  check('focus', `${focus.focus?.durationMinutes} ${focus.focus?.animationTheme}`, '1 candle');
  check('in the order they were added', tools.list().map((t) => t.title).join(), 'Birthday,Read 20 pages,Buy milk,Deep work');
  await shot('tools-list');

  // the habit: a day of the month
  await tap(`tool-${habit.id}`);
  check('habit page', shown('page-tool-detail'), true);
  check('total', text('habit-total'), '1');
  const day = new Date().getDate();
  if (day > 1) {
    await press(`habit-day-${day - 1}`, 400);
    const yesterday = new Date();
    yesterday.setDate(day - 1);
    check('yesterday checked', `${text('habit-streak')} ${text('habit-total')} ${tools.find(habit.id)?.habit?.checkInDates.includes(dateKey(yesterday))}`, '2 2 true');
  }
  await press('habit-today', 400);
  check('today out', text('habit-total'), day > 1 ? '1' : '0');
  await press('habit-today', 400);
  check('today in', tools.find(habit.id)?.habit?.checkInDates.includes(todayKey()), true);
  await shot('tools-habit');
  await press('header-back', 800);

  // days that matter: the page
  await tap(`tool-${days.id}`);
  check('days page', `${text('days-count')} ${text('days-cycle')}`, '10 Yearly');
  await shot('tools-days');
  await press('header-back', 800);

  // the focus timer: started from the list, paused
  await press(`tool-start-${focus.id}`, 2600);
  check('focus page', shown('page-tool-detail'), true);
  const running = String(text('focus-time'));
  check('running', `${text('focus-status')} ${running < '01:00' && running > '00:50'}`, 'Focusing… true');
  await shot('tools-focus');
  await press('focus-toggle', 300);
  const paused = text('focus-time');
  await sleep(1300);
  check('paused', `${text('focus-status')} ${text('focus-time') === paused}`, 'Paused true');
  check('time kept', (tools.find(focus.id)?.focus?.remainingSeconds || 0) > 50, true);
  await press('header-back', 800);
  check('time left in the list', String(text(`tool-sub-${focus.id}`)).includes('left'), true);

  // push the to-do aside and delete it
  await swipeLeft(`tool-${todo.id}`);
  await press(`tool-delete-${todo.id}`);
  check('asks', text('dialog-text'), 'Delete this tool?');
  await press('dialog-ok', 900);
  check('deleted', `${exists(`tool-${todo.id}`)} ${tools.list().length}`, 'false 3');
  check('on the tools', router.tab(), '/tools');
};

export const again = async () => {
  await go('tools');
  const habit = byTitle('Read 20 pages');
  const focus = byTitle('Deep work');
  check('the tools were kept', tools.list().map((t) => t.title).join(), 'Birthday,Read 20 pages,Deep work');
  check('check-in kept', !!habit && !!habit.habit?.checkInDates.includes(todayKey()) && String(text(`tool-sub-${habit.id}`)).endsWith('-day streak'), true);
  check('days count kept', text(`tool-days-${byTitle('Birthday')?.id}`), '10');
  check('paused timer kept', (focus?.focus?.remainingSeconds || 0) > 50, true);
  await shot('tools-again');
};
