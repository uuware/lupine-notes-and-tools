import { createSignal, share, Show, Text, View } from 'lupine.native.core';
import { col, EmptyView, IconButton, router, Screen, tr } from 'lupine.native.components';
import { Html } from 'lupine.native.components/markdown';
import * as icons from 'lupine.core/icons';
import { Diary, htmlToText, isHtml } from '../../data/models';
import { diaries } from '../../data/store';
import { confirmDelete, dayText } from './diary';

/** A diary entry to read (/diary/1), with buttons to share, edit and delete it. */
export const DiaryDetail = (p: { id: string }) => {
  const id = Number(p.id);
  const [entry, setEntry] = createSignal<Diary | null | undefined>(undefined);
  // read again when the entry was changed (it is a new object in the list then)
  let seen: unknown;
  const meta = () => {
    const m = diaries.find(id);
    if (m !== seen) {
      seen = m;
      if (!m) setEntry(null);
      else void diaries.get(id).then((d) => setEntry(d || null));
    }
    return m;
  };
  const remove = async () => {
    const m = diaries.find(id);
    if (m && (await confirmDelete(m))) router.back();
  };
  const text = (d: Diary) => (isHtml(d.content) ? htmlToText(d.content) : d.content);
  const shareIt = () => {
    const d = entry()!;
    void share({ title: d.title || dayText(d.date), text: [dayText(d.date), d.title, text(d)].filter(Boolean).join('\n\n') });
  };
  return (
    <Screen
      title={tr('diary.detail', 'Diary')} onBack={() => void router.back()} padded testID='page-diary-detail'
      right={
        <Show when={entry}>
          <View style={{ flexDirection: 'row' }}>
            <IconButton name={icons.share} color={col('headerText')} onPress={shareIt} testID='diary-detail-share' />
            <IconButton name={icons.pencil} color={col('headerText')} onPress={() => router.push('/diary-edit', { id: p.id })} testID='diary-detail-edit' />
            <IconButton name={icons.trash} color={col('error')} onPress={remove} testID='diary-detail-delete' />
          </View>
        </Show>
      }
    >
      <Show when={() => (meta(), entry() !== null)} fallback={<EmptyView icon={icons.search} title={tr('diary.missing', 'This entry is not there')} />}>
        <Show when={entry}>
          {() => {
            const d = entry()!;
            return (
              <View style={{ gap: 12, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  {d.color && <View testID='diary-detail-color' style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: d.color }} />}
                  <Text testID='diary-detail-date' style={{ fontSize: 14, fontWeight: '600', color: col('primary') }}>{() => dayText(d.date)}</Text>
                </View>
                {d.title && <Text testID='diary-detail-title' selectable style={{ fontSize: 24, fontWeight: '700', color: col('text') }}>{d.title}</Text>}
                <View style={{ height: 1, backgroundColor: col('separator'), marginBottom: 4 }} />
                {isHtml(d.content) ? <Html html={d.content} /> : <Text testID='diary-detail-content' selectable style={{ fontSize: 16, lineHeight: 26, color: col('text') }}>{d.content}</Text>}
              </View>
            );
          }}
        </Show>
      </Show>
    </Screen>
  );
};
