import { createSignal, Show, View } from 'lupine.native.core';
import { Button, ColorGrid, EmptyView, Field, router, Screen, t, TextField, Toast, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { COLORS, htmlToText, isHtml, Note } from '../../data/models';
import { notes } from '../../data/store';

/** A new note (/note-edit), or one to change (/note-edit?id=1). */
export const NoteEdit = (p: { id?: string }) => {
  const id = p.id ? Number(p.id) : undefined;
  const [state, setState] = createSignal<'loading' | 'ready' | 'missing'>(id ? 'loading' : 'ready');
  const [title, setTitle] = createSignal('');
  const [content, setContent] = createSignal('');
  const [color, setColor] = createSignal('');
  if (id)
    void notes.get(id).then((n?: Note) => {
      if (!n) return setState('missing');
      setTitle(n.title);
      // a note of the first version (HTML) becomes plain text when it is edited
      setContent(isHtml(n.content) ? htmlToText(n.content) : n.content);
      setColor(n.color || '');
      setState('ready');
    });
  const back = () => void router.back();
  const save = async () => {
    if (state() !== 'ready') return;
    if (!title().trim() && !content().trim()) return Toast.error(t('edit.needText', 'Please write something'));
    await notes.save({ id, title: title().trim(), content: content().trim(), color: color() });
    Toast.success(id ? t('edit.saved', 'Saved') : t('edit.added', 'Note added'));
    back();
  };
  return (
    <Screen
      title={id ? tr('edit.edit', 'Edit note') : tr('edit.new', 'New note')} onBack={back} padded testID='page-note-edit'
      right={<Button title={tr('edit.save', 'Save')} kind='ghost' size='small' onPress={() => void save()} testID='edit-save' />}
    >
      <Show when={() => state() !== 'missing'} fallback={<EmptyView icon={icons.search} title={tr('detail.missing', 'This note is not there')} />}>
        <View style={{ gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          <TextField label={tr('edit.title', 'Title')} value={title} onChangeText={setTitle} placeholder={tr('edit.titlePlaceholder', 'Title…')} maxLength={80} autoFocus={!id} testID='edit-title' />
          <Field label={tr('edit.color', 'Color tag')}>
            <ColorGrid value={color} onChange={(c) => setColor(c === color() ? '' : c)} colors={COLORS} size={32} testID='edit-color' />
          </Field>
          <TextField
            label={tr('edit.content', 'Note')} value={content} onChangeText={setContent} placeholder={tr('edit.contentPlaceholder', 'Write your note…')} multiline
            style={{ minHeight: 260, paddingVertical: 8 }} testID='edit-content'
          />
        </View>
      </Show>
    </Screen>
  );
};
