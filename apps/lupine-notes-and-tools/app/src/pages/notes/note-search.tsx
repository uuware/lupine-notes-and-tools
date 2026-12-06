import { Text } from 'lupine.native.core';
import { Card, col, formatDate, router, tr } from 'lupine.native.components';
import { NoteMeta } from '../../data/models';
import { notes } from '../../data/store';
import { SearchScreen } from '../../shell/search';

/** Search the titles and texts of the notes. */
export const NoteSearch = () => (
  <SearchScreen<NoteMeta>
    id='notes' testID='page-note-search' search={notes.search}
    placeholder={tr('search.placeholder', 'Search titles and notes…')} hint={tr('search.hint', 'Search the titles and the texts of your notes')} none={tr('search.none', 'No notes found')}
    row={(n, open) => (
      <Card onPress={() => (open(), router.push(`/note/${n.id}`))} style={{ gap: 4, overflow: 'hidden', borderLeftWidth: n.color ? 6 : 0, borderLeftColor: n.color }} testID={`search-result-${n.id}`}>
        <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600', color: col('text') }}>{n.title}</Text>
        <Text numberOfLines={2} style={{ fontSize: 14, color: col('textSecondary') }}>{n.preview || ''}</Text>
        <Text style={{ fontSize: 12, color: col('textTertiary') }}>{() => formatDate(new Date(n.updatedAt), 'datetime')}</Text>
      </Card>
    )}
  />
);
