import { desktop, files, pickFiles, Platform, share, Text, View } from 'lupine.native.core';
import { Button, Card, col, Icon, Loading, MessageBox, router, Screen, T, t, Toast, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { dateKey } from '../../data/models';
import { exportBackup, importBackup, sync } from '../../data/store';
import { placeInText, placeName } from './shared';

const CATEGORIES = ['notes', 'diaries', 'finances', 'tools'];

/** Everything in one JSON file (to keep it, or to move it to another device), and that file back. */
export const Backup = () => {
  const save = async () => {
    try {
      const text = await Loading.during(exportBackup());
      const name = `lupine-notes-backup-${dateKey(new Date())}.json`;
      // desktops: a file where the user wants it
      if (Platform.OS === 'macos' || Platform.OS === 'windows') {
        const path = await desktop.saveFile(name);
        if (!path) return;
        await files.write(path, text);
        return Toast.success(t('backup.saved', 'Backup saved'));
      }
      const file = `${files.cache}/${name}`;
      await files.write(file, text);
      // in a browser: a download on a computer, the share sheet on a phone
      await share({ file, title: t('backup.fileTitle', 'Lupine Notes backup') });
    } catch (e: any) {
      MessageBox.alert({ message: t('backup.saveFailed', 'Could not make the backup: {error}', { error: e?.message || String(e) }) });
    }
  };
  const restore = async () => {
    // Android knows mime types only, and a .json file may come as another one
    const [path] = await pickFiles({ types: Platform.OS === 'android' ? '' : 'application/json,.json' });
    if (!path) return;
    let text: string;
    let n = 0;
    try {
      text = await files.readText(path);
      const data = JSON.parse(text);
      if (!data || typeof data !== 'object' || !CATEGORIES.some((c) => Array.isArray(data[c]))) throw new Error();
      for (const c of CATEGORIES) if (Array.isArray(data[c])) n += data[c].length;
    } catch {
      return Toast.error(t('backup.invalid', 'This is not a backup of the app'));
    }
    const ok = await MessageBox.confirm({
      title: t('backup.import', 'Import a backup'),
      message: t('backup.confirm', 'Add the {n} items of this backup to {place}? Items with the same id are replaced.', { n, place: placeInText(sync.provider()) }),
      okText: t('backup.importOk', 'Import'),
    });
    if (!ok) return;
    try {
      const count = await Loading.during(importBackup(text));
      Toast.success(t('backup.imported', '{n} items imported', { n: count }));
    } catch (e: any) {
      MessageBox.alert({ message: t('backup.importFailed', 'Could not import the backup: {error}', { error: e?.message || String(e) }) });
    }
  };
  return (
    <Screen title={tr('backup.title', 'Backup and restore')} onBack={() => void router.back()} grouped padded testID='page-backup'>
      <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', gap: 16, paddingTop: 8 }}>
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name={icons.upload} size={22} color={col('primary')} />
            <T kind='subtitle'>{tr('backup.export', 'Export')}</T>
          </View>
          <T kind='secondary' style={{ fontSize: 14, lineHeight: 20 }}>
            {tr('backup.exportText', 'One file with all notes, diary entries, finance records and tools. Keep it somewhere safe, or import it on another device.')}
          </T>
          <Button title={tr('backup.exportButton', 'Export a backup')} kind='primary' icon={icons.share} onPress={() => void save()} testID='backup-export' />
        </Card>
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name={icons.download} size={22} color={col('primary')} />
            <T kind='subtitle'>{tr('backup.import', 'Import a backup')}</T>
          </View>
          <T kind='secondary' style={{ fontSize: 14, lineHeight: 20 }}>
            {tr('backup.importText', 'The items of the file are added to the data you have; those with the same id are replaced. A backup of the first version of the app can be imported, too.')}
          </T>
          <Text testID='backup-place' style={{ fontSize: 13, color: col('textTertiary') }}>{() => t('backup.into', 'Into: {place}', { place: placeName(sync.provider()) })}</Text>
          <Button title={tr('backup.importButton', 'Choose a backup file')} icon={icons.file} onPress={() => void restore()} testID='backup-import' />
        </Card>
      </View>
    </Screen>
  );
};
