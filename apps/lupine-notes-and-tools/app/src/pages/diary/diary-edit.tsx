import { createEffect, createSignal, Show, Text, untrack, View } from 'lupine.native.core';
import { Button, col, ColorGrid, DatePicker, EmptyView, Field, router, Screen, t, TextField, Toast, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { COLORS, dateKey, Diary, htmlToText, isHtml, parseDate, todayKey } from '../../data/models';
import { diaries, sync } from '../../data/store';
import { entryOf } from './diary';

/**
 * A diary entry to change (/diary-edit?id=1), or a new one for a day (/diary-edit?date=2026-12-06; today without a date).
 * A day that has an entry already: that entry is opened instead.
 */
export const DiaryEdit = (p: { id?: string; date?: string }) => {
  const [id, setId] = createSignal(p.id ? Number(p.id) : undefined);
  const [state, setState] = createSignal<'loading' | 'ready' | 'missing'>('loading');
  // a new entry for a day that has one: that one was opened
  const [opened, setOpened] = createSignal(false);
  const [date, setDate] = createSignal(parseDate(p.date || todayKey()));
  const [title, setTitle] = createSignal('');
  const [content, setContent] = createSignal('');
  const [color, setColor] = createSignal('');
  const load = async (entryId: number) => {
    const d: Diary | undefined = await diaries.get(entryId);
    if (!d) return setState('missing');
    setId(d.id);
    setDate(parseDate(d.date));
    setTitle(d.title);
    // an entry of the first version (HTML) becomes plain text when it is edited
    setContent(isHtml(d.content) ? htmlToText(d.content) : d.content);
    setColor(d.color || '');
    setState('ready');
  };
  // the list is needed to find the entry: wait until it is read
  let started = false;
  createEffect(() => {
    if (sync.status() !== 'ready' || started) return;
    started = true;
    untrack(() => {
      if (p.id) return void load(Number(p.id));
      const there = entryOf(dateKey(date()));
      if (!there) return setState('ready');
      setOpened(true);
      void load(there.id);
    });
  });
  // another entry on the chosen day
  const taken = () => {
    const there = entryOf(dateKey(date()));
    return !!there && there.id !== id();
  };
  const back = () => void router.back();
  const save = async () => {
    if (state() !== 'ready') return;
    if (!title().trim() && !content().trim()) return Toast.error(t('diary.needText', 'Please write something'));
    try {
      await diaries.save({ id: id(), date: dateKey(date()), title: title().trim(), content: content().trim(), color: color() });
    } catch (e: any) {
      return Toast.error(e?.message || String(e));
    }
    Toast.success(id() ? t('diary.saved', 'Saved') : t('diary.added', 'Entry added'));
    back();
  };
  return (
    <Screen
      title={() => (id() ? t('diary.editEntry', 'Edit entry') : t('diary.newEntry', 'New entry'))} onBack={back} padded testID='page-diary-edit'
      right={<Button title={tr('diary.save', 'Save')} kind='ghost' size='small' onPress={() => void save()} testID='diary-edit-save' />}
    >
      <Show when={() => state() !== 'missing'} fallback={<EmptyView icon={icons.search} title={tr('diary.missing', 'This entry is not there')} />}>
        <View style={{ gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          <Show when={opened}>
            <View testID='diary-edit-opened' style={{ flexDirection: 'row', padding: 12, borderRadius: 10, backgroundColor: col('primaryBg') }}>
              <Text style={{ flex: 1, fontSize: 14, color: col('primary') }}>{() => t('diary.opened', 'There is an entry for this day already: here it is.')}</Text>
            </View>
          </Show>
          <DatePicker
            label={tr('diary.date', 'Date')} value={date} onChange={setDate} testID='diary-edit-date'
            error={() => (taken() ? t('diary.taken', 'There is another entry on this day') : '')}
          />
          <TextField label={tr('diary.title', 'Title')} value={title} onChangeText={setTitle} placeholder={tr('diary.titlePlaceholder', 'Title…')} maxLength={80} autoFocus={!p.id} testID='diary-edit-title' />
          <Field label={tr('diary.color', 'Color tag')}>
            <ColorGrid value={color} onChange={(c) => setColor(c === color() ? '' : c)} colors={COLORS} size={32} testID='diary-edit-color' />
          </Field>
          <TextField
            label={tr('diary.content', 'Diary')} value={content} onChangeText={setContent} placeholder={tr('diary.contentPlaceholder', 'How was your day?')} multiline
            style={{ minHeight: 260, paddingVertical: 8 }} testID='diary-edit-content'
          />
        </View>
      </Show>
    </Screen>
  );
};
