import { Child, createSignal, For, insets, Show, storage, View } from 'lupine.native.core';
import { Button, col, EmptyView, IconButton, Line, router, Row, Screen, SearchInput, Str, T, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';

/** What was searched for on a search page, the last one first (kept on the device: search.<id>). */
const history = (id: string) => {
  const key = `search.${id}`;
  const read = (): string[] => {
    try {
      return JSON.parse(storage.get(key) || '[]');
    } catch {
      return [];
    }
  };
  const [list, setList] = createSignal<string[]>(read());
  const keep = (next: string[]) => {
    setList(next);
    storage.set(key, next.length ? JSON.stringify(next) : null);
  };
  return {
    list,
    add: (query: string) => {
      const q = query.trim();
      if (q) keep([q, ...list().filter((h) => h !== q)].slice(0, 10));
    },
    clear: () => keep([]),
  };
};

/**
 * A search page: a field in the header, the recent searches below it, the results as the field changes.
 * row: one result (call open(item) when it is pressed: the search is kept).
 */
export const SearchScreen = <M,>(p: {
  id: string;
  placeholder: Str;
  hint: Str;
  none: Str;
  search: (query: string) => Promise<M[]>;
  row: (item: M, open: () => void) => Child;
  testID: string;
}) => {
  const h = history(p.id);
  const [query, setQuery] = createSignal('');
  const [results, setResults] = createSignal<M[]>([]);
  let asked = 0;
  const change = async (q: string) => {
    setQuery(q);
    const n = ++asked;
    const found = await p.search(q);
    if (n === asked) setResults(found);
  };
  const header = (
    <View style={{ backgroundColor: col('header'), paddingTop: () => insets().top }}>
      <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 8, paddingRight: 12 }}>
        <IconButton name={icons.chevronLeft} size={24} color={col('headerText')} onPress={() => void router.back()} testID='header-back' />
        <SearchInput containerStyle={{ flex: 1 }} value={query} onChangeText={(q) => void change(q)} onSubmit={(q) => h.add(q)} autoFocus placeholder={p.placeholder} testID='search-input' />
      </View>
      <Line />
    </View>
  );
  return (
    <Screen header={header} grouped testID={p.testID}>
      <Show
        when={() => !query().trim()}
        fallback={
          <View style={{ padding: 16, gap: 10, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
            <For each={results} fallback={<View testID='search-empty'><EmptyView icon={icons.search} title={p.none} /></View>}>
              {(item) => p.row(item, () => h.add(query()))}
            </For>
          </View>
        }
      >
        <Show when={() => h.list().length > 0} fallback={<T kind='secondary' style={{ padding: 24, textAlign: 'center' }}>{p.hint}</T>}>
          <T kind='secondary' style={{ marginTop: 18, marginLeft: 32, marginBottom: 6, fontSize: 13 }}>{tr('search.history', 'Recent searches')}</T>
          <View style={{ marginHorizontal: 16, borderRadius: 12, overflow: 'hidden', backgroundColor: col('bgElevated') }}>
            {() =>
              h.list().map((item, i) => [
                i > 0 && <Line style={{ marginLeft: 16 }} />,
                <Row label={item} icon={icons.clock} iconColor='#8e8e93' onPress={() => void change(item)} testID={`search-history-${i}`} />,
              ])
            }
          </View>
          <View style={{ alignItems: 'center', padding: 12 }}>
            <Button title={tr('search.clearHistory', 'Clear history')} kind='ghost' size='small' onPress={h.clear} testID='search-clear-history' />
          </View>
        </Show>
      </Show>
    </Screen>
  );
};
