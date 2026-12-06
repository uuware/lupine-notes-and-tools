import { Text } from 'lupine.native.core';
import { Card, col, router, t, tr } from 'lupine.native.components';
import { DiaryMeta } from '../../data/models';
import { diaries } from '../../data/store';
import { SearchScreen } from '../../shell/search';
import { dayText } from './diary';

/** Search the titles and texts of the diary. */
export const DiarySearch = () => (
  <SearchScreen<DiaryMeta>
    id='diary' testID='page-diary-search' search={diaries.search}
    placeholder={tr('diary.searchPlaceholder', 'Search the diary…')} hint={tr('diary.searchHint', 'Search the titles and the texts of your diary')} none={tr('diary.searchNone', 'No entries found')}
    row={(d, open) => (
      <Card onPress={() => (open(), router.push(`/diary/${d.id}`))} style={{ gap: 4, overflow: 'hidden', borderLeftWidth: d.color ? 6 : 0, borderLeftColor: d.color }} testID={`search-result-${d.id}`}>
        <Text style={{ fontSize: 12, fontWeight: '600', color: col('primary') }}>{() => dayText(d.date)}</Text>
        <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600', color: col('text') }}>{d.title || t('diary.untitled', 'Untitled')}</Text>
        {d.preview && <Text numberOfLines={2} style={{ fontSize: 14, color: col('textSecondary') }}>{d.preview}</Text>}
      </Card>
    )}
  />
);
