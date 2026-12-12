import { createSignal, share, Show, Text, View } from 'lupine.native.core';
import { col, EmptyView, IconButton, Line, router, Screen, t, theme, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { amountOf, Finance, htmlToText, isHtml, money } from '../../data/models';
import { finances } from '../../data/store';
import { confirmDelete, dayName, filled } from './finance';

/** an amount as a number when it is one, else as typed */
const shown = (amount: string) => (amount.trim() && !isNaN(Number(amount)) ? money(Number(amount)) : amount.trim() || '-');

/** the remark as plain text (it may be HTML in old records) */
const remarkOf = (f: Finance) => (isHtml(f.remark || '') ? htmlToText(f.remark) : (f.remark || '').trim());

/** a record as text, to share */
const asText = (f: Finance) =>
  [
    f.title || t('finance.untitled', 'Untitled'),
    `${f.date} ${f.time}`,
    '',
    ...filled(f.items).map((i) => `${shown(i.amount)}  ${i.remark.trim()}`.trim()),
    `${t('finance.total', 'Total')}: ${money(amountOf(f.items))}`,
    ...(remarkOf(f) ? ['', remarkOf(f)] : []),
  ].join('\n');

/** A finance record to read (/finance/1), with buttons to share, edit and delete it. */
export const FinanceDetail = (p: { id: string }) => {
  const id = Number(p.id);
  const [record, setRecord] = createSignal<Finance | null | undefined>(undefined);
  // read again when the record was changed (it is a new object in the list then)
  let seen: unknown;
  const meta = () => {
    const m = finances.find(id);
    if (m !== seen) {
      seen = m;
      if (!m) setRecord(null);
      else void finances.get(id).then((f) => setRecord(f || null));
    }
    return m;
  };
  const remove = async () => {
    const m = finances.find(id);
    if (m && (await confirmDelete(m))) router.back();
  };
  const box = { backgroundColor: col('bgElevated'), borderRadius: 12, borderWidth: 1, borderColor: () => theme().c[theme().mode === 'dark' ? 'bgElevated' : 'separator'] };
  return (
    <Screen
      title={tr('finance.detail', 'Record')} onBack={() => void router.back()} padded grouped testID='page-finance-detail'
      right={
        <Show when={record}>
          <View style={{ flexDirection: 'row' }}>
            <IconButton name={icons.share} color={col('headerText')} onPress={() => void share({ title: record()!.title, text: asText(record()!) })} testID='finance-detail-share' />
            <IconButton name={icons.pencil} color={col('headerText')} onPress={() => router.push('/finance-edit', { id: p.id })} testID='finance-detail-edit' />
            <IconButton name={icons.trash} color={col('error')} onPress={remove} testID='finance-detail-delete' />
          </View>
        </Show>
      }
    >
      <Show when={() => (meta(), record() !== null)} fallback={<EmptyView icon={icons.search} title={tr('finance.missing', 'This record is not there')} />}>
        <Show when={record}>
          {() => {
            const f = record()!;
            const items = filled(f.items);
            const remark = remarkOf(f);
            return (
              <View style={{ gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
                <View style={{ gap: 8 }}>
                  <Text testID='finance-detail-title' selectable style={{ fontSize: 24, fontWeight: '700', color: col('text') }}>{f.title || t('finance.untitled', 'Untitled')}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {f.color ? <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: f.color }} /> : null}
                    <Text testID='finance-detail-when' style={{ fontSize: 14, color: col('textSecondary') }}>{() => `${dayName(f.date)} ${f.time}`}</Text>
                  </View>
                </View>
                <View style={{ ...box, paddingHorizontal: 16, paddingVertical: 6 }}>
                  <View style={{ flexDirection: 'row', paddingVertical: 8 }}>
                    <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: col('textSecondary') }}>{tr('finance.amount', 'Amount')}</Text>
                    <Text style={{ flex: 2, fontSize: 13, fontWeight: '600', color: col('textSecondary') }}>{tr('finance.remark', 'Remark')}</Text>
                  </View>
                  <Line />
                  {items.length === 0 && <Text style={{ paddingVertical: 12, fontSize: 15, color: col('textTertiary') }}>{tr('finance.noItems', 'No items')}</Text>}
                  {items.map((item, i) => [
                    i > 0 && <Line />,
                    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
                      <Text testID={`finance-detail-amount-${i}`} selectable style={{ flex: 1, fontSize: 16, fontWeight: '600', color: col('text') }}>{shown(item.amount)}</Text>
                      <Text testID={`finance-detail-remark-${i}`} selectable style={{ flex: 2, fontSize: 15, color: col('textSecondary') }}>{item.remark.trim() || '-'}</Text>
                    </View>,
                  ])}
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: col('separator') }}>
                    <Text style={{ flex: 1, fontSize: 17, fontWeight: '700', color: col('text') }}>{tr('finance.total', 'Total')}</Text>
                    <Text testID='finance-detail-total' style={{ fontSize: 20, fontWeight: '700', color: col('text') }}>{money(amountOf(f.items))}</Text>
                  </View>
                </View>
                {remark ? (
                  <View style={{ ...box, padding: 16, gap: 6 }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: col('textSecondary') }}>{tr('finance.remark', 'Remark')}</Text>
                    <Text testID='finance-detail-remark' selectable style={{ fontSize: 16, lineHeight: 24, color: col('text') }}>{remark}</Text>
                  </View>
                ) : null}
              </View>
            );
          }}
        </Show>
      </Show>
    </Screen>
  );
};
