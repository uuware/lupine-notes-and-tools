import { Show, Text, View } from 'lupine.native.core';
import { Button, col, Icon, Spin, t, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { reload, switchProvider, sync } from '../data/store';

const name = (id: string) => ({ github: 'GitHub', dropbox: 'Dropbox', gdrive: 'Google Drive' })[id] || t('cloud.device', 'This device');

/** Under the header of a tab: while the lists are read from a cloud folder, and when that failed (try again, or use this device). */
export const SyncBar = () => (
  <>
    <Show when={() => sync.status() === 'loading' && sync.provider() !== 'local'}>
      <View testID='sync-loading' style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 8, backgroundColor: col('primaryBg') }}>
        <Spin>
          <Icon name={icons.refreshCw} size={16} color={col('primary')} />
        </Spin>
        <Text style={{ fontSize: 13, color: col('primary') }}>{() => t('sync.reading', 'Reading from {name}…', { name: name(sync.provider()) })}</Text>
      </View>
    </Show>
    <Show when={() => sync.status() === 'error'}>
      <View testID='sync-error' style={{ padding: 12, gap: 8, backgroundColor: col('errorBg') }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: col('error') }}>{() => t('sync.failed', 'Could not read from {name}', { name: name(sync.provider()) })}</Text>
        <Text numberOfLines={3} style={{ fontSize: 12, color: col('textSecondary') }}>{sync.problem}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title={tr('sync.retry', 'Try again')} size='small' kind='primary' onPress={() => void reload()} testID='sync-retry' />
          <Button title={tr('sync.useDevice', 'Use this device')} size='small' onPress={() => void switchProvider('local')} testID='sync-local' />
        </View>
      </View>
    </Show>
  </>
);
