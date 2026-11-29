import { VNode } from 'lupine.web';
import { MediaQueryMaxWidth, ResponsiveFrame, SliderFrame, SliderFrameHookProps } from 'lupine.components';
import { SideMenuContent } from '../components/side-menu-content';
import { StorageManager } from '../services/cloud/storage-manager';
import { LoadingSpin } from '../components/loading-spin';

// Note: Replace with true site config loading if available
const getSiteTitle = async () => 'My Note App';
const getSiteFooter = async () => '© 2026 My Note App';

export const AppResponsiveFrame = async (placeholderClassname: string, vnode: VNode<any>) => {
  if (typeof window !== 'undefined' && !(window as any).__memo_route_cleanup_bound) {
    (window as any).__memo_route_cleanup_bound = true;
    window.addEventListener('popstate', () => {
      document.querySelectorAll('.slider-helper-box, .slider-helper-root').forEach((el) => el.remove());
    });
  }

  // special login for github pages
  let subDir = '';
  if (typeof window !== 'undefined' && window.location.hostname === 'uuware.github.io') {
    // first section is subDir
    subDir = '/' + window.location.pathname.split('/')[1];
  }
  const mobileBottomMenu = [
    { icon: 'ma-home-outline', url: subDir + '/', text: 'Notes' },
    { icon: 'icon-finance', url: subDir + '/finance', text: 'Finance' },
    { icon: 'ma-book-outline', url: subDir + '/diary', text: 'Diary', topout: true },
    { icon: 'ma-tools', url: subDir + '/tools', text: 'Tools' },
    { icon: 'ma-account-cog-outline', url: subDir + '/mine', text: 'Mine' },
  ];

  const layout: 'sidebar' | 'tabs' = (localStorage.getItem('app-layout') as any) || 'tabs';
  const sliderFrameHook: SliderFrameHookProps = {};

  return ResponsiveFrame({
    placeholderClassname,
    mainContent: vnode,
    desktopHeaderTitle: await getSiteTitle(),
    desktopFooterTitle: await getSiteFooter(),
    desktopTopMenu: layout === 'sidebar' ? undefined : mobileBottomMenu,
    mobileBottomMenu: layout === 'sidebar' ? undefined : mobileBottomMenu,
    sharedContents: (
      <>
        <SliderFrame hook={sliderFrameHook} />
      </>
    ),
    mobileSideMenuContent: (
      <SideMenuContent
        navItems={layout === 'sidebar' ? mobileBottomMenu : undefined}
        settingSliderHook={sliderFrameHook}
        title='My Note App'
        footer='Powered by Lupine.js'
      />
    ),
    maxWidth: MediaQueryMaxWidth.DesktopMax,
    autoExtendSidemenu: layout === 'sidebar',
    onLoad: async () => {
      const closeLoading = await LoadingSpin.show();
      try {
        await StorageManager.initialize();
      } finally {
        closeLoading();
      }
    },
  });
};
