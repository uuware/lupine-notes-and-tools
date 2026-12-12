import { createSignal, Image, share, Show, Text, View } from 'lupine.native.core';
import { col, EmptyView, formatDate, IconButton, router, Screen, tr } from 'lupine.native.components';
import { Html } from 'lupine.native.components/markdown';
import * as icons from 'lupine.core/icons';
import { htmlToText, isHtml, Note } from '../../data/models';
import { notes } from '../../data/store';
import { confirmDelete } from './notes';

/** A note to read (/note/1), with buttons to share, edit and delete it. */
export const NoteDetail = (p: { id: string }) => {
  const id = Number(p.id);
  const [note, setNote] = createSignal<Note | null | undefined>(undefined);
  // read again when the note was changed (it is a new object in the list then)
  let seen: unknown;
  const meta = () => {
    const m = notes.find(id);
    if (m !== seen) {
      seen = m;
      if (!m) setNote(null);
      else void notes.get(id).then((n) => setNote(n || null));
    }
    return m;
  };
  const remove = async () => {
    const m = notes.find(id);
    if (m && (await confirmDelete(m))) router.back();
  };
  const text = (n: Note) => (isHtml(n.content) ? htmlToText(n.content) : n.content);
  return (
    <Screen
      title={tr('detail.title', 'Details')} onBack={() => void router.back()} padded testID='page-note-detail'
      right={
        <Show when={note}>
          <View style={{ flexDirection: 'row' }}>
            <IconButton name={icons.share} color={col('headerText')} onPress={() => void share({ title: note()!.title, text: `${note()!.title}\n\n${text(note()!)}` })} testID='detail-share' />
            <IconButton name={icons.pencil} color={col('headerText')} onPress={() => router.push('/note-edit', { id: p.id })} testID='detail-edit' />
            <IconButton name={icons.trash} color={col('error')} onPress={remove} testID='detail-delete' />
          </View>
        </Show>
      }
    >
      <Show when={() => (meta(), note() !== null)} fallback={<EmptyView icon={icons.search} title={tr('detail.missing', 'This note is not there')} />}>
        <Show when={note}>
          {() => {
            const n = note()!;
            return (
              <View style={{ gap: 12, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
                <Text testID='detail-title' selectable style={{ fontSize: 24, fontWeight: '700', color: col('text') }}>{n.title}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: col('separator') }}>
                  {n.color && <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: n.color }} />}
                  <Text style={{ fontSize: 13, color: col('textSecondary') }}>{() => formatDate(new Date(n.updatedAt), 'datetime')}</Text>
                </View>
                {isHtml(n.content) ? <Html html={n.content} /> : <Text testID='detail-content' selectable style={{ fontSize: 16, lineHeight: 26, color: col('text') }}>{n.content}</Text>}
                {(n.images || []).map((src) => <Image src={src} style={{ width: '100%', height: 240, borderRadius: 12 }} resizeMode='contain' />)}
              </View>
            );
          }}
        </Show>
      </Show>
    </Screen>
  );
};
