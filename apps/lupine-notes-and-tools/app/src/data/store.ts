import { createSignal, Platform, readWebStorage, storage } from 'lupine.native.core';
import { t, Toast } from 'lupine.native.components';
import { Category, CATEGORIES, Diary, DiaryMeta, Finance, FinanceMeta, isHtml, Note, NoteMeta, preview, ToolItem } from './models';
import { FIELDS, isConfigured, loadConfigs, local, Provider, ProviderId, providers, setConfig } from './providers';

// The lists of the four categories are in memory (signals); an item's own file is read when it is opened. A change is
// in memory at once and written in the background: on this device at once, to a cloud folder after a short pause
// (a few changes in a row are one request).

export type Status = 'loading' | 'ready' | 'error';
const [status, setStatus] = createSignal<Status>('loading');
const [problem, setProblem] = createSignal('');
const [pending, setPending] = createSignal(0);
const saved = storage.get('provider') as ProviderId | null;
const [providerId, setProviderId] = createSignal<ProviderId>(saved && saved in providers ? saved : 'local');

/** where the data is */
export const sync = {
  status,
  /** what went wrong when status is error */
  problem,
  provider: providerId,
  /** writes that are not done yet */
  pending,
};
const active = (): Provider => providers[providerId()];

// ---- writing: one timer per file; the last change of a file wins. The writes of a file are one after the other (a
// write that started earlier must not end later and leave the older text).

const timers: Record<string, { timer: ReturnType<typeof setTimeout>; run: () => Promise<void> }> = {};
const chains: Record<string, Promise<void>> = {};
const schedule = (key: string, write: (p: Provider) => Promise<boolean>) => {
  const target = active();
  const once = async () => {
    try {
      if (!(await write(target))) throw new Error(key);
    } catch (e) {
      console.error('write', key, e);
      Toast.error(t('sync.writeFailed', 'Could not save: {what}', { what: key }));
    } finally {
      setPending((n) => n - 1);
    }
  };
  const run = () => {
    delete timers[key];
    const next = (chains[key] || Promise.resolve()).then(once);
    chains[key] = next;
    void next.then(() => chains[key] === next && delete chains[key]);
    return next;
  };
  if (timers[key]) {
    clearTimeout(timers[key].timer);
    setPending((n) => n - 1);
  }
  setPending((n) => n + 1);
  timers[key] = { timer: setTimeout(run, target.id === 'local' ? 0 : 1500), run };
};
/** the waiting writes now (before switching the folder, before a backup) */
export const flush = async () => {
  await Promise.all(Object.values(timers).map((w) => (clearTimeout(w.timer), w.run())));
  await Promise.all(Object.values(chains));
};

// ---- a category: its list and its items

interface Options<Item, Meta> {
  meta: (item: Item) => Meta;
  sort: (a: Meta, b: Meta) => number;
  /** a new item: its id and order */
  create: (list: Meta[]) => Partial<Item>;
  /** the items in the order of the list: their order numbers */
  reorder?: (list: Meta[]) => Meta[];
  /** the list has the whole items (tools) */
  whole?: boolean;
  /** the text to search besides the title */
  text?: (item: Item) => string;
}

export interface Collection<Item extends { id: number | string }, Meta extends { id: number | string }> {
  /** sorted; changed items are new objects, the others stay */
  list: () => Meta[];
  find: (id: Item['id']) => Meta | undefined;
  /** the whole item (its file); undefined: not there */
  get: (id: Item['id']) => Promise<Item | undefined>;
  /** a new one without id; returns the item as kept */
  save: (item: Partial<Item>) => Promise<Item>;
  remove: (id: Item['id']) => void;
  /** after dragging: the list in its new order */
  reorder: (list: Meta[]) => void;
  /** title and the text of the list; on this device also the whole texts */
  search: (query: string) => Promise<Meta[]>;
}

const collections: { [C in Category]?: Collection<any, any> & { load(p: Provider): Promise<void>; reset(): void; all(): Promise<any[]>; cache: Map<any, any> } } = {};

const collection = <Item extends { id: number | string; updatedAt?: number }, Meta extends { id: number | string }>(category: Category, o: Options<Item, Meta>): Collection<Item, Meta> => {
  const [list, setList] = createSignal<Meta[]>([]);
  const cache = new Map<Item['id'], Item>();
  const keepList = (next: Meta[]) => {
    setList(next);
    schedule(`${category}/list.json`, (p) => p.write(`${category}/list.json`, next));
  };
  const writable = () => {
    if (status() === 'ready') return true;
    Toast.error(status() === 'loading' ? t('sync.loading', 'Loading…') : problem());
    return false;
  };
  const find = (id: Item['id']) => list().find((m) => m.id === id);
  const get = async (id: Item['id']): Promise<Item | undefined> => {
    if (cache.has(id)) return cache.get(id);
    const meta = find(id);
    if (!meta) return undefined;
    if (o.whole) return JSON.parse(JSON.stringify(meta));
    const item = ((await active().read(`${category}/${id}.json`).catch(() => null)) as Item | null) || undefined;
    if (item) cache.set(id, item);
    return item;
  };
  const c = {
    list,
    find,
    get,
    save: async (changes: Partial<Item>): Promise<Item> => {
      if (!writable()) throw new Error('not ready');
      // { id: undefined } is a new one
      const item = Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== undefined)) as Partial<Item>;
      const old = item.id !== undefined ? find(item.id) : undefined;
      const full = { ...(old ? (await get(item.id!)) || old : o.create(list())), ...item, updatedAt: Date.now() } as Item;
      cache.set(full.id, full);
      const meta = o.meta(full);
      keepList((old ? list().map((m) => (m.id === full.id ? meta : m)) : [...list(), meta]).sort(o.sort));
      schedule(`${category}/${full.id}.json`, (p) => p.write(`${category}/${full.id}.json`, full));
      return full;
    },
    remove: (id: Item['id']) => {
      if (!writable()) return;
      cache.delete(id);
      keepList(list().filter((m) => m.id !== id));
      schedule(`${category}/${id}.json`, (p) => p.remove(`${category}/${id}.json`));
    },
    reorder: (next: Meta[]) => {
      if (o.reorder && writable()) keepList(o.reorder(next));
    },
    search: async (query: string) => {
      const q = query.trim().toLowerCase();
      if (!q) return [];
      const has = (s?: string) => !!s && s.toLowerCase().includes(q);
      const byList = list().filter((m: any) => has(m.title) || has(m.preview) || (o.whole && o.text && has(o.text(m))));
      if (active().id !== 'local' || !o.text) return byList;
      const found: Meta[] = [];
      for (const m of list()) {
        if (byList.includes(m)) found.push(m);
        else {
          const item = await get(m.id);
          if (item && has(o.text(item))) found.push(m);
        }
      }
      return found;
    },
    load: async (p: Provider) => {
      cache.clear();
      const data = await p.read(`${category}/list.json`);
      setList((Array.isArray(data) ? data : []).sort(o.sort));
    },
    reset: () => {
      cache.clear();
      setList([]);
    },
    all: async () => {
      const out: Item[] = [];
      for (const m of list()) out.push((await get(m.id)) || (m as any));
      return out;
    },
    cache,
  };
  collections[category] = c;
  return c;
};

/** a new number id: the time, larger than all there */
const newId = (list: { id: number | string }[]) => list.reduce((max, m) => Math.max(max, Number(m.id) + 1), Date.now());
const byOrderDesc = (a: { id: number | string; orderIndex?: number }, b: { id: number | string; orderIndex?: number }) => (b.orderIndex ?? Number(b.id)) - (a.orderIndex ?? Number(a.id));
const newest = (a: { date: string; time?: string; updatedAt: number }, b: { date: string; time?: string; updatedAt: number }) =>
  b.date.localeCompare(a.date) || (b.time || '').localeCompare(a.time || '') || b.updatedAt - a.updatedAt;
const plain = (text: string) => (isHtml(text) ? preview(text) : text);

/** Notes: the one dragged to the top first. */
export const notes = collection<Note, NoteMeta>('notes', {
  meta: ({ id, title, updatedAt, color, orderIndex, content }) => ({ id, title, updatedAt, color, orderIndex, preview: preview(content || '') }),
  sort: byOrderDesc,
  create: (list) => ({ id: newId(list), title: '', content: '', color: '', orderIndex: list.reduce((max, m) => Math.max(max, m.orderIndex ?? m.id), Date.now()) + 1 }),
  reorder: (list) => list.map((m, i) => ({ ...m, orderIndex: list.length - i })),
  text: (n) => plain(n.content),
});

/** The diary: the newest day first. */
export const diaries = collection<Diary, DiaryMeta>('diaries', {
  meta: ({ content, ...rest }) => ({ ...rest, preview: preview(content || '') }),
  sort: newest,
  create: (list) => ({ id: newId(list), title: '', content: '', color: '' }),
  text: (d) => plain(d.content),
});

/** Finance records: the newest first. */
export const finances = collection<Finance, FinanceMeta>('finances', {
  meta: ({ remark, ...rest }) => rest,
  sort: newest,
  create: (list) => ({ id: newId(list), title: '', color: '#4080ff', items: [], remark: '', orderIndex: Date.now() }),
  text: (f) => [f.remark, ...f.items.map((i) => i.remark)].join(' '),
});

/** Tools: in the order the user put them. */
export const tools = collection<ToolItem & { updatedAt?: number }, ToolItem & { updatedAt?: number }>('tools', {
  meta: (item) => item,
  sort: (a, b) => a.sortIndex - b.sortIndex,
  create: (list) => ({ id: String(newId(list)), sortIndex: list.reduce((max, m) => Math.max(max, m.sortIndex), 0) + 1 }),
  reorder: (list) => list.map((m, i) => (m.sortIndex === i ? m : { ...m, sortIndex: i })),
  whole: true,
  text: (item) => item.todo?.description || '',
});

// ---- starting, and changing the folder

const load = async (p: Provider) => {
  setStatus('loading');
  try {
    for (const c of CATEGORIES) await collections[c]!.load(p);
    setStatus('ready');
  } catch (e: any) {
    for (const c of CATEGORIES) collections[c]!.reset();
    setProblem(e?.message || String(e));
    setStatus('error');
  }
};

let started: Promise<void> | undefined;
/** reads the settings and the lists (once; in the app, not on the server) */
export const startStore = () =>
  (started ||= (async () => {
    await loadConfigs();
    await migrate();
    if (!isConfigured(providerId())) setProviderId('local');
    await load(active());
  })());
/** loads the lists again (after an error) */
export const reload = () => load(active());

/**
 * Uses another folder. copy: the data that is shown now is copied there, too (items with the same id are replaced),
 * else what is there is shown.
 */
export const switchProvider = async (id: ProviderId, p: { copy?: boolean } = {}) => {
  if (!isConfigured(id)) throw new Error(t('cloud.notConfigured', 'The settings are not complete'));
  await flush();
  const target = providers[id];
  if (p.copy && status() === 'ready') await copyAll(target);
  setProviderId(id);
  storage.set('provider', id === 'local' ? null : id);
  await load(target);
};

/** everything that is shown now into another folder, merged with what is there */
const copyAll = async (target: Provider) => {
  for (const c of CATEGORIES) {
    const col = collections[c]!;
    const there = ((await target.read(`${c}/list.json`)) as any[] | null) || [];
    const items = await col.all();
    for (const item of items) if (!(await target.write(`${c}/${item.id}.json`, item))) throw new Error(`${c}/${item.id}.json`);
    const ids = new Set(col.list().map((m: any) => m.id));
    if (!(await target.write(`${c}/list.json`, [...there.filter((m) => !ids.has(m.id)), ...col.list()]))) throw new Error(`${c}/list.json`);
  }
};

// ---- backups: one JSON file with every item (the format of the first version)

export interface Backup {
  notes: Note[];
  diaries: Diary[];
  finances: Finance[];
  tools: ToolItem[];
  timestamp: string;
}
export const exportBackup = async (): Promise<string> => {
  await flush();
  const data: any = { timestamp: new Date().toISOString() };
  for (const c of CATEGORIES) data[c] = await collections[c]!.all();
  return JSON.stringify(data, null, 2);
};
/** the items of a backup are added (those with the same id replaced); returns how many */
export const importBackup = async (text: string): Promise<number> => {
  const data = JSON.parse(text) as Partial<Backup>;
  if (!data || typeof data !== 'object' || !CATEGORIES.some((c) => Array.isArray(data[c]))) throw new Error(t('backup.invalid', 'This is not a backup of the app'));
  let n = 0;
  for (const c of CATEGORIES)
    for (const item of (data[c] as any[]) || [])
      if (item && item.id !== undefined) {
        await collections[c]!.save(item);
        n++;
      }
  await flush();
  return n;
};

/** deletes every item in the folder that is used now */
export const clearAllData = async () => {
  for (const c of CATEGORIES) {
    const col = collections[c]!;
    for (const m of col.list()) col.remove(m.id);
  }
  await flush();
};

export const counts = () => ({ notes: notes.list().length, diaries: diaries.list().length, finances: finances.list().length, tools: tools.list().length });

// ---- the first start after the first version (a web app in a shell): its data was in the localStorage of the WebView

const OLD_ORIGIN: { [os: string]: string } = { android: 'https://localhost', ios: 'capacitor://localhost', web: '' };
const migrate = async () => {
  if (storage.get('migrated') || !(Platform.OS in OLD_ORIGIN)) return;
  try {
    const old = await readWebStorage(OLD_ORIGIN[Platform.OS]);
    const json = (key: string) => {
      try {
        return old[key] ? JSON.parse(old[key]) : null;
      } catch {
        return null;
      }
    };
    for (const c of CATEGORIES) {
      if (await local.read(`${c}/list.json`)) continue;
      const list = json(`lj_v2_${c}_list`);
      if (!Array.isArray(list)) continue;
      for (const meta of list) {
        const item = json(`lj_v2_${c}_${meta.id}`) || meta;
        await local.write(`${c}/${meta.id}.json`, item);
      }
      await local.write(`${c}/list.json`, c === 'notes' || c === 'diaries' ? list.map((m) => ({ ...m, preview: m.preview ?? preview(json(`lj_v2_${c}_${m.id}`)?.content || '') })) : list);
    }
    // the settings of the cloud folders: github_sync_token, dropbox_sync_refresh_token ...
    for (const [provider, fields] of Object.entries(FIELDS)) {
      const values: { [k: string]: string } = {};
      for (const f of fields) {
        const v = old[`${provider}_sync_${f.key.replace(/[A-Z]/g, (ch) => `_${ch.toLowerCase()}`)}`];
        if (v) values[f.key] = v;
      }
      if (Object.keys(values).length) await setConfig(provider as Exclude<ProviderId, 'local'>, values);
    }
    const was = old.active_storage_provider as ProviderId;
    if (was && was !== 'local' && was in providers && !storage.get('provider')) {
      storage.set('provider', was);
      setProviderId(was);
    }
  } catch (e) {
    console.error('migrate', e);
  }
  storage.set('migrated', '1');
};
