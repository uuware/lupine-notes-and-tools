import { openURL, Platform, View } from 'lupine.native.core';
import { Button, col, Icon, router, Screen, T, t, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { banner, REPO } from './shared';

const edition = Platform.select({ ios: 'iOS', android: 'Android', macos: 'macOS', windows: 'Windows', web: 'Web' });

/** The app, its version and where its code is. */
export const About = () => (
  <Screen title={tr('about.title', 'About')} onBack={() => void router.back()} padded grouped testID='page-about'>
    <View style={{ alignItems: 'center', gap: 12, paddingTop: 24, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
      <View style={{ width: 80, height: 80, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: col('primary') }}>
        <Icon name={icons.file} size={44} color={col('onPrimary')} />
      </View>
      <T kind='title' style={{ fontSize: 24 }} testID='about-title'>{tr('app.name', 'Lupine Notes')}</T>
      <T kind='secondary' testID='about-version'>{() => `${t('about.version', 'Version')} ${APP_VERSION} · ${edition}`}</T>
      <T style={{ textAlign: 'center', lineHeight: 24, marginTop: 16 }}>
        {tr('about.text', 'Notes, a diary, finance records and tools in one app, on iOS, Android, macOS, Windows and the web.')}
      </T>
      <T style={{ textAlign: 'center', lineHeight: 24 }}>
        {tr('about.data', 'Your data is on your device, or in your own GitHub, Dropbox or Google Drive. There is no server of ours in between.')}
      </T>
      <T kind='secondary' style={{ textAlign: 'center', lineHeight: 22, marginBottom: 16 }}>
        {tr('about.open', 'Open source, built with Lupine.js: one code base for all platforms.')}
      </T>
      <Button title={tr('about.github', 'The app on GitHub')} kind='outline' icon={icons.externalLink} onPress={() => void openURL(REPO)} testID='about-github' />
      <Button title={tr('about.lupine', 'Lupine.js')} kind='ghost' icon={icons.externalLink} onPress={() => void openURL('https://github.com/uuware/lupine.js')} testID='about-lupine' />
    </View>
  </Screen>
);

/** What could come: a link to ask for features. */
export const Premium = () => (
  <Screen title={tr('premium.title', 'Premium')} onBack={() => void router.back()} padded testID='page-premium'>
    <View style={{ alignItems: 'center', gap: 12, paddingTop: 24, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
      <View style={{ width: 80, height: 80, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundImage: banner }}>
        <Icon name={icons.star} size={44} fill color='#f2a600' />
      </View>
      <T kind='title' style={{ fontSize: 24 }}>{tr('premium.heading', 'Premium features')}</T>
      <T kind='secondary'>{tr('premium.sub', 'Unlock the full potential')}</T>
      <T style={{ textAlign: 'center', lineHeight: 24, marginVertical: 16 }}>
        {tr('premium.text', 'Lupine Notes is free and open source. If you need a special function or a premium feature, open an issue on GitHub and tell us about it.')}
      </T>
      <Button title={tr('premium.request', 'Request custom features')} kind='outline' icon={icons.externalLink} onPress={() => void openURL(`${REPO}/issues/new`)} testID='premium-request' />
    </View>
  </Screen>
);
