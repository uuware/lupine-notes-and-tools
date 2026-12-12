import { Canvas, createSignal, haptics, keepAwake, onCleanup, Text, untrack, vibrate, View } from 'lupine.native.core';
import { Button, col, t, theme, Toast, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { ToolItem } from '../../data/models';
import { tools } from '../../data/store';
import { animationName, clockText, setStartOnOpen, startOnOpen } from './common';
import { drawFocus } from './focus-anim';

type State = 'ready' | 'running' | 'paused' | 'done';

/** keeps the seconds left of a paused timer (none: from the start) */
const keepLeft = (id: string, seconds?: number) => {
  const item = tools.find(id);
  if (!item?.focus) return;
  const { remainingSeconds, ...focus } = item.focus;
  if (remainingSeconds === seconds) return;
  void tools.save({ id, focus: seconds === undefined ? focus : { ...focus, remainingSeconds: seconds } });
};

/**
 * The focus timer: a picture that follows the time left, the time, start / pause and reset. The screen stays on while it
 * runs; a paused timer keeps its time (also when the page is closed).
 */
export const FocusTimer = (p: { id: string; bindPause: (pause: () => void) => void }) => {
  const item = () => tools.find(p.id) as ToolItem;
  const first = untrack(item);
  const total = () => (item()?.focus?.durationMinutes || 25) * 60;
  const kept = first.focus?.remainingSeconds;
  const [left, setLeft] = createSignal(kept && kept > 0 && kept < total() ? kept : total());
  const [state, setState] = createSignal<State>(kept && kept > 0 && kept < total() ? 'paused' : 'ready');
  const [now, setNow] = createSignal(Date.now());
  let endAt = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let awake = false;
  const setAwake = (on: boolean) => {
    if (awake === on) return;
    awake = on;
    keepAwake(on);
  };
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
    setAwake(false);
  };
  /** the seconds left, also between the ticks */
  const remaining = () => (state() === 'running' ? Math.max(0, (endAt - now()) / 1000) : left());
  const finish = () => {
    stop();
    setLeft(0);
    setState('done');
    keepLeft(p.id);
    Toast.success(t('tools.timeUp', 'Time is up! Well done.'));
    haptics('success');
    vibrate([300, 150, 300]);
  };
  const start = () => {
    if (state() === 'running') return;
    if (left() <= 0) setLeft(total());
    endAt = Date.now() + left() * 1000;
    setNow(Date.now());
    setState('running');
    setAwake(true);
    timer = setInterval(() => {
      setNow(Date.now());
      if (endAt - Date.now() <= 0) finish();
    }, 100);
  };
  const pause = () => {
    if (state() !== 'running') return;
    const rest = Math.max(1, Math.ceil((endAt - Date.now()) / 1000));
    stop();
    setLeft(rest);
    setState('paused');
    keepLeft(p.id, rest);
  };
  const reset = () => {
    stop();
    setLeft(total());
    setState('ready');
    keepLeft(p.id);
  };
  p.bindPause(pause);
  // the page is closed: a running timer is paused (unless the tool was deleted)
  onCleanup(() => {
    if (state() === 'running' && tools.find(p.id)) pause();
    stop();
  });
  // the start button of the list
  if (startOnOpen() === p.id) {
    setStartOnOpen('');
    start();
  }

  const status = () =>
    ({ ready: t('tools.ready', 'Ready'), running: t('tools.focusing', 'Focusing…'), paused: t('tools.paused', 'Paused'), done: t('tools.timeUpShort', 'Time is up') })[state()];
  return (
    <View style={{ alignItems: 'center', gap: 14, paddingTop: 8 }}>
      <Text testID='focus-title' style={{ fontSize: 22, fontWeight: '700', color: col('text'), textAlign: 'center' }}>{() => item()?.title || ''}</Text>
      <Text style={{ fontSize: 14, color: col('textSecondary') }}>
        {() => `${t('tools.minutes', '{n} min', { n: item()?.focus?.durationMinutes || 25 })} · ${animationName(item()?.focus?.animationTheme)}`}
      </Text>
      <Canvas
        testID='focus-canvas'
        style={{ width: '100%', maxWidth: 300, height: 280 }}
        draw={(ctx, { width, height }) =>
          drawFocus(ctx, item()?.focus?.animationTheme || 'hourglass', width, height, {
            progress: Math.min(1, Math.max(0, 1 - remaining() / total())),
            lit: state() === 'running',
            time: now(),
            ink: theme().c.textSecondary,
          })
        }
      />
      <Text testID='focus-time' style={{ fontSize: 56, fontWeight: '300', color: col('text') }}>{() => clockText(remaining())}</Text>
      <Text testID='focus-status' style={{ fontSize: 15, color: () => (state() === 'done' ? '#43a047' : theme().c.textSecondary) }}>{status}</Text>
      <View style={{ flexDirection: 'row', gap: 12, paddingTop: 6 }}>
        <Button
          kind='primary' size='large' style={{ minWidth: 140 }} testID='focus-toggle'
          icon={() => (state() === 'running' ? icons.pause : icons.play)}
          title={() => (state() === 'running' ? t('tools.pause', 'Pause') : state() === 'paused' ? t('tools.resume', 'Resume') : t('tools.start', 'Start'))}
          onPress={() => (state() === 'running' ? pause() : start())}
        />
        <Button size='large' icon={icons.rotateCcw} title={tr('tools.reset', 'Reset')} onPress={reset} disabled={() => state() === 'ready'} testID='focus-reset' />
      </View>
    </View>
  );
};
