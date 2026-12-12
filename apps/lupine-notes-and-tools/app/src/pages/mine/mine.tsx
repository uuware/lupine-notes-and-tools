import { openURL, Text, View } from 'lupine.native.core';
import { Button, Card, col, Header, Icon, IconName, router, Row, Screen, Section, Statistic, Str, T, t, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { counts, sync } from '../../data/store';
import { MenuButton } from '../../shell/menu';
import { SyncBar } from '../../shell/sync-bar';
import { finance, tools } from '../../shell/icons';
import { banner, cloud, placeName, REPO } from './shared';

const Count = (p: { title: Str; value: () => number; icon: IconName; color: string; testID: string }) => (
  <Card style={{ flex: 1 }}>
    <Statistic title={p.title} value={p.value} icon={p.icon} color={p.color} testID={p.testID} />
  </Card>
);

/** The tab Mine: where the data is, how much there is, and the ways to the settings, the cloud folder and the backups. */
export const Mine = () => (
  <Screen
    header={
      <>
        <Header title={tr('nav.mine', 'Mine')} left={<MenuButton />} />
        <SyncBar />
      </>
    }
    grouped testID='page-mine'
  >
    <View style={{ width: '100%', maxWidth: 760, alignSelf: 'center', paddingBottom: 24 }}>
      {/* the app and where its data is */}
      <View testID='mine-app' onPress={() => router.push('/cloud')} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20 }}>
        <View style={{ width: 64, height: 64, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: col('primary') }}>
          <Icon name={icons.file} size={34} color={col('onPrimary')} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <T kind='title'>{tr('app.name', 'Lupine Notes')}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name={() => (sync.provider() === 'local' ? icons.home : cloud)} size={16} color={col('textSecondary')} />
            <Text numberOfLines={1} testID='mine-place' style={{ flexShrink: 1, fontSize: 15, color: col('textSecondary') }}>{() => placeName(sync.provider())}</Text>
          </View>
          <Text testID='mine-pending' style={{ fontSize: 13, color: () => col(sync.pending() > 0 ? 'warning' : 'textTertiary')() }}>
            {() => (sync.pending() > 0 ? t('mine.pending', '{n} changes not saved yet', { n: sync.pending() }) : t('mine.saved', 'Everything is saved'))}
          </Text>
        </View>
        <Icon name={icons.chevronRight} size={18} color={col('textTertiary')} />
      </View>

      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        <T kind='subtitle'>{tr('mine.overview', 'Data overview')}</T>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Count title={tr('nav.notes', 'Notes')} value={() => counts().notes} icon={icons.file} color='#1677ff' testID='mine-notes' />
          <Count title={tr('mine.diaries', 'Diary entries')} value={() => counts().diaries} icon={icons.calendar} color='#eb2f96' testID='mine-diaries' />
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Count title={tr('mine.finances', 'Finance records')} value={() => counts().finances} icon={finance} color='#52c41a' testID='mine-finances' />
          <Count title={tr('nav.tools', 'Tools')} value={() => counts().tools} icon={tools} color='#fa8c16' testID='mine-tools' />
        </View>
        <View style={{ borderRadius: 16, padding: 20, gap: 12, backgroundImage: banner }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name={icons.star} size={20} fill color='#f2a600' />
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#333333' }}>{tr('mine.premium', 'Upgrade to Premium')}</Text>
          </View>
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#444444' }}>{tr('mine.premiumText', 'Need something special? Ask for the features you would like.')}</Text>
          <Button
            title={tr('mine.plans', 'View plans')} kind='outline' size='small' style={{ alignSelf: 'flex-start', backgroundColor: '#ffffff', borderColor: '#ffffff' }}
            onPress={() => router.push('/premium')} testID='mine-premium'
          />
        </View>
      </View>

      <Section>
        <Row label={tr('mine.cloud', 'Cloud sync')} icon={cloud} iconColor='#1677ff' value={() => placeName(sync.provider())} onPress={() => router.push('/cloud')} testID='mine-cloud' />
        <Row label={tr('mine.backup', 'Backup and restore')} icon={icons.download} iconColor='#34c759' onPress={() => router.push('/backup')} testID='mine-backup' />
      </Section>
      <Section>
        <Row label={tr('nav.settings', 'Settings')} icon={icons.settings} iconColor='#8e8e93' onPress={() => router.push('/settings')} testID='mine-settings' />
        <Row label={tr('mine.about', 'About')} icon={icons.info} iconColor='#5e5ce6' onPress={() => router.push('/about')} testID='mine-about' />
        <Row label={tr('mine.feedback', 'Feedback')} icon={icons.messageCircle} iconColor='#30b0c7' onPress={() => void openURL(`${REPO}/issues`)} testID='mine-feedback' />
      </Section>
    </View>
  </Screen>
);
