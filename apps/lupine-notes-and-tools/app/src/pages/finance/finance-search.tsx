import { Text, View } from 'lupine.native.core';
import { Card, col, router, t, tr } from 'lupine.native.components';
import { amountOf, FinanceMeta, money } from '../../data/models';
import { finances } from '../../data/store';
import { SearchScreen } from '../../shell/search';
import { dayName } from './finance';

/** Search the titles and remarks of the finance records. */
export const FinanceSearch = () => (
  <SearchScreen<FinanceMeta>
    id='finance' testID='page-finance-search' search={finances.search}
    placeholder={tr('finance.searchPlaceholder', 'Search titles and remarks…')} hint={tr('finance.searchHint', 'Search the titles and the remarks of your records')} none={tr('finance.searchNone', 'No records found')}
    row={(f, open) => (
      <Card onPress={() => (open(), router.push(`/finance/${f.id}`))} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden', borderLeftWidth: f.color ? 6 : 0, borderLeftColor: f.color }} testID={`finance-result-${f.id}`}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600', color: col('text') }}>{f.title || t('finance.untitled', 'Untitled')}</Text>
          <Text style={{ fontSize: 12, color: col('textTertiary') }}>{() => `${dayName(f.date)} ${f.time}`}</Text>
        </View>
        <Text testID={`finance-result-amount-${f.id}`} style={{ fontSize: 16, fontWeight: '600', color: col('text') }}>{money(amountOf(f.items))}</Text>
      </Card>
    )}
  />
);
