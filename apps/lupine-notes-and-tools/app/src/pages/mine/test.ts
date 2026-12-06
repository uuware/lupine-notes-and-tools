// the mine pages in the test of the app (index.test.tsx); first: the first start, again: after the restart.
// mine runs last: it leaves the app with the dark theme and the side menu, which again() checks and resets.
import { isWide, setThemePref, theme, themePref } from 'lupine.native.components';
import { counts, sync } from '../../data/store';
import { layout, setLayout } from '../../shell/layout';
import { check, exists, go, press, shot, shown, sleep, text } from '../../test-kit';

/** the four counts on the page, and those of the data */
const shownCounts = () => ['mine-notes-value', 'mine-diaries-value', 'mine-finances-value', 'mine-tools-value'].map(text).join(' ');
const dataCounts = () => {
  const c = counts();
  return `${c.notes} ${c.diaries} ${c.finances} ${c.tools}`;
};

export const first = async () => {
  await go('mine');
  check('mine page', shown('page-mine'), true);
  check('the counts of what the other parts left', shownCounts(), dataCounts());
  check('on this device', `${text('mine-place')} ${sync.provider()}`, 'This device local');
  await shot('mine');

  await press('mine-premium', 800);
  check('premium', shown('page-premium'), true);
  await press('header-back', 800);

  await press('mine-backup', 800);
  check('backup page', `${shown('page-backup')} ${exists('backup-export')} ${exists('backup-import')}`, 'true true true');
  check('backup into', text('backup-place'), 'Into: This device');
  await shot('mine-backup');
  await press('header-back', 800);

  // the cloud folder: GitHub without settings is refused, nothing is kept
  await press('mine-cloud', 800);
  check('cloud page', shown('page-cloud'), true);
  check('this device in use', text('cloud-local-value'), 'In use');
  check('no form for this device', exists('cloud-test'), false);
  await press('cloud-github', 400);
  check('the GitHub form', `${shown('cloud-github-token')} ${text('cloud-github-path')}`, 'true lupine_data_v2');
  await press('cloud-test', 400);
  check('test refused', text('cloud-result'), 'The settings are not complete');
  await press('cloud-save', 400);
  check('save refused', `${text('cloud-result')} ${sync.provider()}`, 'The settings are not complete local');
  await shot('mine-cloud');
  await press('header-back', 800);
  check('still on this device', `${sync.provider()} ${text('mine-place')}`, 'local This device');

  await press('mine-about', 800);
  check('about', text('about-title'), 'Lupine Notes');
  await press('header-back', 800);

  // settings: theme, language, layout
  await press('mine-settings', 800);
  check('theme', text('settings-theme-value'), 'Light');
  await press('settings-theme');
  await press('option-dark');
  check('dark', `${text('settings-theme-value')} ${theme().mode}`, 'Dark dark');
  await shot('mine-settings-dark');
  await press('settings-language');
  await press('option-zh-CN');
  check('Chinese', `${text('settings-language-value')} ${text('settings-theme-value')} ${text('settings-layout-value')}`, '简体中文 深色 底部标签');
  await shot('mine-settings-chinese');
  await press('settings-language');
  await press('option-en');
  check('English again', text('settings-layout-value'), 'Tabs');
  await press('settings-layout');
  await press('option-sidemenu', 800);
  check('side menu', `${text('settings-layout-value')} ${layout()}`, 'Side menu sidemenu');
  check('no tab bar', exists('frame-nav'), false);
  check('still on the settings', shown('page-settings'), true);
  await shot('mine-sidemenu-settings');
  await press('header-back', 800);
  check('back on mine', shown('page-mine'), true);
  if (isWide()) check('menu column', exists('frame-side'), true);
  else {
    await press('menu-button');
    check('the drawer has the tabs', exists('menu-notes'), true);
    await press('side-menu-mask');
  }
  await shot('mine-sidemenu');
};

export const again = async () => {
  check('the layout was kept', `${layout()} ${exists('frame-nav')}`, 'sidemenu false');
  check('the theme was kept', `${themePref()} ${theme().mode}`, 'dark dark');
  await go('mine');
  check('mine again', shown('page-mine'), true);
  check('the counts', shownCounts(), dataCounts());

  // clear all data
  await press('mine-settings', 800);
  await press('settings-clear-all');
  await shot('mine-clear-all');
  await press('dialog-ok', 800);
  check('cleared', `${text('toast-text')} ${dataCounts()}`, 'All data cleared 0 0 0 0');
  await press('header-back', 800);
  await sleep(300);
  check('no counts', shownCounts(), '0 0 0 0');

  // tabs again, then the default
  setLayout('tabs');
  await sleep(500);
  check('tabs again', `${exists('frame-nav')} ${exists('tab-notes')} ${exists('frame-side')}`, 'true true false');
  setLayout(null);
  setThemePref('light');
  await sleep(300);
  await shot('mine-default');
};
