import { createMemo, createSignal, For, Show, Text, View } from 'lupine.native.core';
import { Button, col, ColorGrid, DatePicker, EmptyView, Field, IconButton, router, Screen, t, TextField, TimePicker, Toast, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { amountOf, COLORS, dateKey, Finance, FinanceItem, htmlToText, isHtml, money, parseDate, timeKey, todayKey } from '../../data/models';
import { finances } from '../../data/store';

/** a row being edited: its amount and remark; key: its number on the page (0, 1, ...: the test IDs) */
interface ItemRow {
  key: number;
  amount: [() => string, (v: string) => void];
  remark: [() => string, (v: string) => void];
}

/** A new finance record (/finance-edit, ?date=2026-12-06), or one to change (/finance-edit?id=1). */
export const FinanceEdit = (p: { id?: string; date?: string }) => {
  const id = p.id ? Number(p.id) : undefined;
  const now = new Date();
  let keys = 0;
  const itemRow = (i: FinanceItem = { amount: '', remark: '' }): ItemRow => ({ key: keys++, amount: createSignal(i.amount || ''), remark: createSignal(i.remark || '') });
  // a new record starts with three empty rows
  const emptyRows = () => [itemRow(), itemRow(), itemRow()];
  const [state, setState] = createSignal<'loading' | 'ready' | 'missing'>(id ? 'loading' : 'ready');
  const [title, setTitle] = createSignal('');
  const [date, setDate] = createSignal(p.date && /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : todayKey());
  const [time, setTime] = createSignal(timeKey(now));
  const [color, setColor] = createSignal(id ? '' : COLORS[3]);
  const [rows, setRows] = createSignal<ItemRow[]>(id ? [] : emptyRows());
  const [remark, setRemark] = createSignal('');
  if (id)
    void finances.get(id).then((f?: Finance) => {
      if (!f) return setState('missing');
      setTitle(f.title || '');
      setDate(f.date || todayKey());
      setTime(f.time || timeKey(now));
      setColor(f.color || '');
      setRows(f.items?.length ? f.items.map((i) => itemRow(i)) : emptyRows());
      // an old remark with HTML becomes plain text
      setRemark(isHtml(f.remark || '') ? htmlToText(f.remark) : f.remark || '');
      setState('ready');
    });
  const items = () => rows().map((r): FinanceItem => ({ amount: r.amount[0]().trim(), remark: r.remark[0]().trim() }));
  const total = createMemo(() => amountOf(items()));
  const back = () => void router.back();
  const save = async () => {
    if (state() !== 'ready') return;
    const kept = items().filter((i) => i.amount || i.remark);
    if (!title().trim() && !kept.length) return Toast.error(t('finance.needText', 'Please fill in a title or an amount'));
    await finances.save({ id, title: title().trim(), date: date(), time: time(), color: color(), items: kept, remark: remark().trim() });
    Toast.success(id ? t('finance.saved', 'Saved') : t('finance.added', 'Record added'));
    back();
  };
  return (
    <Screen
      title={id ? tr('finance.editTitle', 'Edit record') : tr('finance.newTitle', 'New record')} onBack={back} padded testID='page-finance-edit'
      right={<Button title={tr('finance.save', 'Save')} kind='ghost' size='small' onPress={() => void save()} testID='finance-save' />}
    >
      <Show when={() => state() !== 'missing'} fallback={<EmptyView icon={icons.search} title={tr('finance.missing', 'This record is not there')} />}>
        <View style={{ gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          <TextField label={tr('finance.title', 'Title')} value={title} onChangeText={setTitle} placeholder={tr('finance.titlePlaceholder', 'Title…')} maxLength={50} testID='finance-edit-title' />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 3 }}>
              <DatePicker label={tr('finance.date', 'Date')} value={() => parseDate(date())} onChange={(d) => setDate(dateKey(d))} testID='finance-edit-date' />
            </View>
            <View style={{ flex: 2 }}>
              <TimePicker label={tr('finance.time', 'Time')} value={() => parseDate(date(), time())} onChange={(d) => setTime(timeKey(d))} testID='finance-edit-time' />
            </View>
          </View>
          <Field label={tr('finance.color', 'Color tag')}>
            <ColorGrid value={color} onChange={(c) => setColor(c === color() ? '' : c)} colors={COLORS} size={32} testID='finance-edit-color' />
          </Field>
          <Field label={tr('finance.itemsLabel', 'Items')}>
            <View style={{ gap: 8 }}>
              <For each={rows}>
                {(row) => (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TextField
                      containerStyle={{ flex: 2 }} value={row.amount[0]} onChangeText={row.amount[1]} keyboardType='decimal' maxLength={11}
                      placeholder={tr('finance.amount', 'Amount')} testID={`finance-item-amount-${row.key}`}
                    />
                    <TextField containerStyle={{ flex: 3 }} value={row.remark[0]} onChangeText={row.remark[1]} maxLength={100} placeholder={tr('finance.remark', 'Remark')} testID={`finance-item-remark-${row.key}`} />
                    <IconButton name={icons.close} size={20} color={col('textTertiary')} onPress={() => setRows(rows().filter((r) => r !== row))} testID={`finance-item-remove-${row.key}`} />
                  </View>
                )}
              </For>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 4 }}>
                <Button title={tr('finance.addRow', 'Add row')} icon={icons.plus} kind='ghost' size='small' onPress={() => setRows([...rows(), itemRow()])} testID='finance-add-row' />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 4 }}>
                  <Text style={{ fontSize: 14, color: col('textSecondary') }}>{tr('finance.total', 'Total')}</Text>
                  <Text testID='finance-edit-total' style={{ fontSize: 18, fontWeight: '700', color: col('text') }}>{() => money(total())}</Text>
                </View>
              </View>
            </View>
          </Field>
          <TextField
            label={tr('finance.remark', 'Remark')} value={remark} onChangeText={setRemark} placeholder={tr('finance.remarkPlaceholder', 'Add a remark…')} multiline
            style={{ minHeight: 100, paddingVertical: 8 }} testID='finance-edit-remark'
          />
        </View>
      </Show>
    </Screen>
  );
};
