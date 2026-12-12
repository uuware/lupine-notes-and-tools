import { openURL } from 'lupine.native.core';
import { ActionSheet, lang, languages, Loading, MessageBox, router, Row, Screen, Section, setLang, setThemePref, t, themePref, themes, Toast, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { clearAllData, sync } from '../../data/store';
import { layout, setLayout } from '../../shell/layout';
import { cloud, placeInText, placeName, REPO } from './shared';

const themeName = (n: string) =>
  ({ system: t('ln.themeSystem', 'System'), light: t('ln.themeLight', 'Light'), dark: t('ln.themeDark', 'Dark'), ocean: t('settings.ocean', 'Ocean'), sand: t('settings.sand', 'Sand') })[n] || n;
const layoutName = (l: string) => (l === 'sidemenu' ? t('settings.sidemenu', 'Side menu') : t('settings.tabs', 'Tabs'));

/** The look of the app, where the data is, and deleting it all. */
export const Settings = () => {
  const pickTheme = async () => {
    const v = await ActionSheet.select({ title: t('settings.theme', 'Theme'), selected: themePref(), options: ['system', ...Object.keys(themes)].map((n) => ({ label: themeName(n), value: n })) });
    if (v) setThemePref(v);
  };
  const pickLang = async () => {
    const v = await ActionSheet.select({ title: t('settings.language', 'Language'), selected: lang(), options: languages.map((l) => ({ label: l.name, value: l.code })) });
    if (v) setLang(v);
  };
  const pickLayout = async () => {
    const v = await ActionSheet.select({ title: t('settings.layout', 'Menu'), selected: layout(), options: ['tabs', 'sidemenu'].map((l) => ({ label: layoutName(l), value: l })) });
    if (v === 'tabs' || v === 'sidemenu') setLayout(v);
  };
  const clearAll = async () => {
    const ok = await MessageBox.confirm({
      title: t('settings.clearAll', 'Clear all data'),
      message: t('settings.clearAllText', 'All notes, diary entries, finance records and tools are deleted from {place}. This cannot be undone.', { place: placeInText(sync.provider()) }),
      okText: t('settings.erase', 'Erase everything'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await Loading.during(clearAllData());
      Toast.success(t('settings.cleared', 'All data cleared'));
    } catch (e: any) {
      Toast.error(e?.message || String(e));
    }
  };
  const language = () => languages.find((l) => l.code === lang())?.name || lang();
  return (
    <Screen title={tr('nav.settings', 'Settings')} onBack={() => void router.back()} grouped testID='page-settings'>
      <Section title={tr('settings.appearance', 'Appearance')}>
        <Row label={tr('settings.theme', 'Theme')} icon={icons.palette} iconColor='#5e5ce6' value={() => themeName(themePref())} onPress={pickTheme} testID='settings-theme' />
        <Row label={tr('settings.language', 'Language')} icon={icons.languages} iconColor='#34c759' value={language} onPress={pickLang} testID='settings-language' />
        <Row label={tr('settings.layout', 'Menu')} icon={icons.menu} iconColor='#ff9f0a' value={() => layoutName(layout())} onPress={pickLayout} testID='settings-layout' />
      </Section>
      <Section title={tr('settings.data', 'Data')}>
        <Row label={tr('settings.cloud', 'Where the data is')} icon={cloud} iconColor='#1677ff' value={() => placeName(sync.provider())} onPress={() => router.push('/cloud')} testID='settings-cloud' />
        <Row label={tr('settings.backup', 'Backup and restore')} icon={icons.download} iconColor='#34c759' onPress={() => router.push('/backup')} testID='settings-backup' />
      </Section>
      <Section title={tr('settings.application', 'Application')}>
        <Row label={tr('settings.feedback', 'Feedback & support')} icon={icons.messageCircle} iconColor='#30b0c7' onPress={() => void openURL(`${REPO}/issues`)} testID='settings-feedback' />
        <Row label={tr('settings.about', 'About')} icon={icons.info} iconColor='#1677ff' onPress={() => router.push('/about')} testID='settings-about' />
        <Row label={tr('settings.version', 'Version')} value={APP_VERSION} testID='settings-version' />
      </Section>
      <Section title={tr('settings.danger', 'Danger zone')}>
        <Row label={tr('settings.clearAll', 'Clear all data')} destructive onPress={clearAll} testID='settings-clear-all' />
      </Section>
    </Screen>
  );
};
