import { NavItem, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { finance, tools } from './icons';

/** The tabs, in the tab bar and in the side menu. key: the path of the tab. The diary is the raised one in the middle. */
export const navItems: NavItem[] = [
  { key: '/', label: tr('nav.notes', 'Notes'), icon: icons.file, testID: 'tab-notes' },
  { key: '/finance', label: tr('nav.finance', 'Finance'), icon: finance, testID: 'tab-finance' },
  { key: '/diary', label: tr('nav.diary', 'Diary'), icon: icons.calendar, raised: true, testID: 'tab-diary' },
  { key: '/tools', label: tr('nav.tools', 'Tools'), icon: tools, testID: 'tab-tools' },
  { key: '/mine', label: tr('nav.mine', 'Mine'), icon: icons.user, testID: 'tab-mine' },
];
