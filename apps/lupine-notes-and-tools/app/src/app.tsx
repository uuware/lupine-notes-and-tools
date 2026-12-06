import './shell/texts';
import { createEffect, insets, media, onBack, serverRequest, untrack, View } from 'lupine.native.core';
import { col, NavBar, OverlayHost, Pages, Route, router, syncAppearance, t, Toast } from 'lupine.native.components';
import { AppMenu, Brand, MenuContent } from './shell/menu';
import { layout, setDefaultLayout } from './shell/layout';
import { navItems } from './shell/nav';
import { startStore } from './data/store';
import { NotFound } from './pages/not-found';
import { NoteDetail, NoteEdit, Notes, NoteSearch } from './pages/notes';
import { Diary, DiaryDetail, DiaryEdit, DiarySearch } from './pages/diary';
import { Finance, FinanceDetail, FinanceEdit, FinanceSearch } from './pages/finance';
import { ToolDetail, ToolEdit, Tools } from './pages/tools';
import { About, Backup, Cloud, Mine, Premium, Settings } from './pages/mine';

// 'tabs' | 'sidemenu' (npx create-lupine sets it); Settings can change it on the device
const DEFAULT_LAYOUT = 'tabs';
setDefaultLayout(DEFAULT_LAYOUT);

/** the width of the menu column on wide windows */
const SIDE = 240;

const tabs = [
  { path: '/', page: Notes },
  { path: '/finance', page: Finance },
  { path: '/diary', page: Diary },
  { path: '/tools', page: Tools },
  { path: '/mine', page: Mine },
];
// pages with an id get it from the path (/note/1), the others from the query (router.push('/note-edit', { id }))
const routes: Route[] = [
  { path: '/note/:id', page: ({ id }) => <NoteDetail id={id} /> },
  { path: '/note-edit', page: ({ id }) => <NoteEdit id={id} /> },
  { path: '/note-search', page: () => <NoteSearch /> },
  { path: '/diary/:id', page: ({ id }) => <DiaryDetail id={id} /> },
  { path: '/diary-edit', page: ({ id, date }) => <DiaryEdit id={id} date={date} /> },
  { path: '/diary-search', page: () => <DiarySearch /> },
  { path: '/finance/:id', page: ({ id }) => <FinanceDetail id={id} /> },
  { path: '/finance-edit', page: ({ id, date }) => <FinanceEdit id={id} date={date} /> },
  { path: '/finance-search', page: () => <FinanceSearch /> },
  { path: '/tool/:id', page: ({ id }) => <ToolDetail id={id} /> },
  { path: '/tool-edit', page: ({ id, type }) => <ToolEdit id={id} type={type} /> },
  { path: '/settings', page: () => <Settings /> },
  { path: '/cloud', page: () => <Cloud /> },
  { path: '/backup', page: () => <Backup /> },
  { path: '/about', page: () => <About /> },
  { path: '/premium', page: () => <Premium /> },
];

/** tabs: one NavBar, a tab bar at the bottom on phones and a column on the left on wide windows (css, also on the server). */
const TabsFrame = () => (
  <Pages side={SIDE} tabs={tabs} routes={routes} notFound={() => <NotFound />}>
    <NavBar items={navItems} active={router.tab} onPress={router.navigate} width={SIDE} header={<Brand />} />
  </Pages>
);

/** sidemenu: the menu is a column on wide windows; on phones the menu button of the headers opens it as a drawer (AppMenu). */
const SideMenuFrame = () => (
  <Pages side={SIDE} tabs={tabs} routes={routes} notFound={() => <NotFound />}>
    <View testID='frame-side' style={{ display: media<'none' | 'flex'>({ base: 'none', mobileAbove: 'flex' }), width: SIDE, flexDirection: 'row', backgroundColor: col('sidebar') }}>
      <View style={{ flex: 1, paddingTop: () => insets().top }}>
        <MenuContent prefix='side' nav={() => true} />
      </View>
      <View style={{ width: 1, backgroundColor: col('separator') }} />
    </View>
  </Pages>
);

export const App = () => {
  untrack(syncAppearance); // before the first control is created
  createEffect(syncAppearance);
  // the data is on the device or in a cloud folder: read in the app, not on the server
  if (!serverRequest()) void startStore();
  let last = 0;
  onBack(() => {
    if (Date.now() - last < 2000) return false;
    last = Date.now();
    Toast.info(t('ln.pressAgainToExit', 'Press back again to exit'));
  });
  return (
    // the background of the tab pages: it shows in the space above the tab bar, where the raised tab is
    <View style={{ flex: 1, backgroundColor: col('bgSecondary') }}>
      {/* the pages stay where they are when the layout changes */}
      {() => (layout() === 'sidemenu' ? <SideMenuFrame /> : <TabsFrame />)}
      <AppMenu />
      <OverlayHost />
    </View>
  );
};
