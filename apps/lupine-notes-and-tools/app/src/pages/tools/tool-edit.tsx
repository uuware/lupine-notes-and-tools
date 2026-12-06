import { Canvas, createSignal, Show, Text, View } from 'lupine.native.core';
import { Button, Chips, col, ColorGrid, DatePicker, EmptyView, Field, Icon, router, Screen, SegmentedControl, t, TextField, theme, Toast, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { COLORS, DaysMatterCycle, FocusAnimation, ToolItem, ToolType } from '../../data/models';
import { tools } from '../../data/store';
import { animationName, cycleName, isKind, keptTarget, kindColor, kindIcon, kindName, monthDay, targetDate } from './common';
import { drawFocus } from './focus-anim';

const CYCLES: DaysMatterCycle[] = ['one-off', 'monthly', 'yearly'];
const ANIMATIONS: FocusAnimation[] = ['hourglass', 'candle', 'incense'];
const MINUTES = [15, 25, 45, 60];

/** A new tool (/tool-edit?type=habit), or one to change (/tool-edit?id=123). The kind of a tool stays. */
export const ToolEdit = (p: { id?: string; type?: string }) => {
  const id = p.id || undefined;
  const [state, setState] = createSignal<'loading' | 'ready' | 'missing'>(id ? 'loading' : 'ready');
  const [kind, setKind] = createSignal<ToolType>(isKind(p.type) ? p.type : 'days_matter');
  const [title, setTitle] = createSignal('');
  const [color, setColor] = createSignal('');
  const [cycle, setCycle] = createSignal<DaysMatterCycle>('one-off');
  const [date, setDate] = createSignal(new Date());
  const [description, setDescription] = createSignal('');
  const [minutes, setMinutes] = createSignal('25');
  const [animation, setAnimation] = createSignal<FocusAnimation>('hourglass');
  let old: ToolItem | undefined;
  if (id)
    void tools.get(id).then((item) => {
      if (!item) return setState('missing');
      old = item;
      setKind(item.type);
      setTitle(item.title);
      setColor(item.color || '');
      if (item.daysMatter) {
        setCycle(item.daysMatter.cycle || 'one-off');
        setDate(targetDate(item.daysMatter.targetDate));
      }
      setDescription(item.todo?.description || '');
      if (item.focus) {
        setMinutes(String(item.focus.durationMinutes || 25));
        setAnimation(item.focus.animationTheme || 'hourglass');
      }
      setState('ready');
    });

  const back = () => void router.back();
  const save = async () => {
    if (state() !== 'ready') return;
    if (!title().trim()) return Toast.error(t('tools.needTitle', 'Please enter a title'));
    const m = Number(minutes());
    if (kind() === 'focus' && !(m >= 1 && m <= 600)) return Toast.error(t('tools.needMinutes', 'Minutes: 1 to 600'));
    const item: Partial<ToolItem> = { id, type: kind(), title: title().trim(), color: color() };
    if (kind() === 'days_matter') item.daysMatter = { cycle: cycle(), targetDate: keptTarget(date(), cycle()) };
    else if (kind() === 'habit') item.habit = old?.habit || { checkInDates: [] };
    else if (kind() === 'todo') item.todo = { description: description().trim(), isCompleted: !!old?.todo?.isCompleted };
    else {
      const left = old?.focus?.remainingSeconds;
      // a paused timer keeps its time while its length stays
      item.focus = { durationMinutes: m, animationTheme: animation(), ...(left && old?.focus?.durationMinutes === m ? { remainingSeconds: left } : null) };
    }
    await tools.save(item);
    Toast.success(id ? t('tools.saved', 'Saved') : t('tools.added', 'Tool added'));
    back();
  };

  /** when a day that repeats comes */
  const dateHint = () =>
    cycle() === 'yearly'
      ? t('tools.everyYear', 'Every year on {date}', { date: monthDay(date()) })
      : cycle() === 'monthly'
        ? t('tools.everyMonth', 'Every month on day {d}', { d: date().getDate() })
        : '';
  return (
    <Screen
      title={() => (id ? t('tools.editTitle', 'Edit tool') : t('tools.newTitle', 'New tool'))} onBack={back} padded testID='page-tool-edit'
      right={<Button title={tr('tools.save', 'Save')} kind='ghost' size='small' onPress={() => void save()} testID='tool-edit-save' />}
    >
      <Show when={() => state() !== 'missing'} fallback={<EmptyView icon={icons.search} title={tr('tools.missing', 'This tool is not there')} />}>
        <View style={{ gap: 18, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: () => kindColor(kind()) }}>
              <Icon name={() => kindIcon(kind())} size={18} color='#ffffff' />
            </View>
            <Text testID='tool-edit-kind' style={{ fontSize: 17, fontWeight: '600', color: col('text') }}>{() => kindName(kind())}</Text>
          </View>
          <TextField label={tr('tools.title', 'Title')} value={title} onChangeText={setTitle} placeholder={tr('tools.titlePlaceholder', 'Title…')} maxLength={40} autoFocus={!id} testID='tool-edit-title' />
          <Field label={tr('tools.color', 'Color tag')}>
            <ColorGrid value={color} onChange={(c) => setColor(c === color() ? '' : c)} colors={COLORS} size={32} testID='tool-edit-color' />
          </Field>

          <Show when={() => kind() === 'days_matter'}>
            <Field label={tr('tools.repeat', 'Repeats')}>
              <SegmentedControl options={CYCLES.map((c) => ({ value: c, label: () => cycleName(c) }))} value={cycle} onChange={setCycle} testID='tool-edit-cycle' />
            </Field>
            <DatePicker label={tr('tools.date', 'Date')} value={date} onChange={setDate} hint={dateHint} testID='tool-edit-date' />
          </Show>

          <Show when={() => kind() === 'habit'}>
            <Text style={{ fontSize: 14, color: col('textSecondary') }}>{() => t('tools.habitHint', 'Check in every day in the list or on the page of the habit.')}</Text>
          </Show>

          <Show when={() => kind() === 'todo'}>
            <TextField
              label={tr('tools.description', 'Description')} value={description} onChangeText={setDescription} placeholder={tr('tools.descriptionPlaceholder', 'Add more details…')} multiline
              style={{ minHeight: 140, paddingVertical: 8 }} testID='tool-edit-description'
            />
          </Show>

          <Show when={() => kind() === 'focus'}>
            <Field label={tr('tools.duration', 'Minutes')}>
              <Chips options={MINUTES.map((n) => ({ value: n, label: String(n) }))} value={() => Number(minutes())} onChange={(n) => setMinutes(String(n))} testID='tool-edit-minutes-chips' />
            </Field>
            <TextField value={minutes} onChangeText={(v) => setMinutes(v.replace(/\D/g, '').slice(0, 3))} keyboardType='number' clearable placeholder='25' testID='tool-edit-minutes'
              right={<Text style={{ fontSize: 14, color: col('textTertiary') }}>{() => t('tools.min', 'min')}</Text>}
            />
            <Field label={tr('tools.animation', 'Animation')}>
              <SegmentedControl options={ANIMATIONS.map((a) => ({ value: a, label: () => animationName(a) }))} value={animation} onChange={setAnimation} testID='tool-edit-anim' />
            </Field>
            <View style={{ alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: col('bgElevated') }}>
              <Canvas
                testID='tool-edit-preview' style={{ width: 160, height: 170 }}
                draw={(ctx, { width, height }) => drawFocus(ctx, animation(), width, height, { progress: 0.35, lit: true, time: 0, ink: theme().c.textSecondary })}
              />
            </View>
          </Show>
        </View>
      </Show>
    </Screen>
  );
};
