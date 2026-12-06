import { files, secureStorage, storage } from 'lupine.native.core';

// Where the data is: on this device, or in a GitHub repository, a Dropbox folder or a Google Drive folder of the user.
// The layout is the same everywhere: <category>/list.json (the list) and <category>/<id>.json (one item).
// The app talks to GitHub, Dropbox and Google directly; there is no server of its own.

export type ProviderId = 'local' | 'github' | 'dropbox' | 'gdrive';

export interface Provider {
  id: ProviderId;
  /** a path: notes/list.json; null: not there. Throws when it can't be read (network, rights): an empty list would replace the one there. */
  read(path: string): Promise<any | null>;
  /** false: it failed */
  write(path: string, data: any): Promise<boolean>;
  remove(path: string): Promise<boolean>;
}

// ---- settings: the keys of a provider; the secret ones are in the keychain (secureStorage), the others in storage

type Field = { key: string; secret?: boolean };
export const FIELDS: Record<Exclude<ProviderId, 'local'>, Field[]> = {
  github: [{ key: 'token', secret: true }, { key: 'owner' }, { key: 'repo' }, { key: 'path' }],
  dropbox: [{ key: 'appKey' }, { key: 'appSecret', secret: true }, { key: 'refreshToken', secret: true }, { key: 'token', secret: true }, { key: 'path' }],
  gdrive: [{ key: 'clientId' }, { key: 'clientSecret', secret: true }, { key: 'refreshToken', secret: true }, { key: 'token', secret: true }, { key: 'folderId' }],
};
export const DEFAULT_PATH = { github: 'lupine_data_v2', dropbox: '/lupine_data_v2' };

export type Config = { [key: string]: string };
const configs: Record<string, Config> = { github: {}, dropbox: {}, gdrive: {} };
const keyOf = (provider: string, key: string) => `cloud.${provider}.${key}`;

/** reads the settings (the secrets are read once, before the first use) */
export const loadConfigs = async () => {
  for (const [provider, fields] of Object.entries(FIELDS))
    for (const f of fields) configs[provider][f.key] = (f.secret ? await secureStorage.get(keyOf(provider, f.key)).catch(() => null) : storage.get(keyOf(provider, f.key))) || '';
};
export const getConfig = (provider: Exclude<ProviderId, 'local'>): Config => ({ ...configs[provider] });
export const setConfig = async (provider: Exclude<ProviderId, 'local'>, values: Config) => {
  for (const f of FIELDS[provider]) {
    const v = (values[f.key] ?? configs[provider][f.key] ?? '').trim();
    configs[provider][f.key] = v;
    if (!f.secret) storage.set(keyOf(provider, f.key), v || null);
    else if (v) await secureStorage.set(keyOf(provider, f.key), v);
    else await secureStorage.remove(keyOf(provider, f.key)).catch(() => {});
  }
  if (provider === 'dropbox' || provider === 'gdrive') tokens[provider] = '';
  if (provider === 'gdrive') for (const k in gdriveIds) delete gdriveIds[k];
  if (provider === 'github') for (const k in shas) delete shas[k];
};

/** true: the settings (those kept, or c) are enough to try */
export const isConfigured = (id: ProviderId, c: Config = configs[id]) => {
  if (id === 'github') return !!(c.token && c.owner && c.repo);
  if (id === 'dropbox') return !!(c.token || (c.refreshToken && c.appKey && c.appSecret));
  if (id === 'gdrive') return !!((c.token || (c.refreshToken && c.clientId && c.clientSecret)) && c.folderId);
  return true;
};

/** one request after the other: GitHub answers 409 to commits at the same time, Drive would make a folder twice */
const queue = () => {
  let last: Promise<any> = Promise.resolve();
  return <T>(fn: () => Promise<T>): Promise<T> => {
    const next = last.then(fn, fn);
    last = next.catch(() => {});
    return next;
  };
};

const json = (data: any) => JSON.stringify(data, null, 2);
/** the message of a service's answer (GitHub: message, Dropbox: error_summary, Google: error_description), else its start */
const failure = async (name: string, res: any) => {
  if (!res) return new Error(`${name}: network error`);
  const body = await res.text().catch(() => '');
  const m = /"(?:message|error_summary|error_description)"\s*:\s*"([^"]*)"/.exec(body);
  return new Error(`${name}: ${res.status} ${m ? m[1] : body.slice(0, 160)}`);
};
const utf8ToBase64 = (text: string) => {
  const bytes = new TextEncoder().encode(text);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const base64ToUtf8 = (b64: string) => {
  const s = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return new TextDecoder().decode(bytes);
};

// ---- this device: files in documents/lupine_data_v2 (on the web: the files of the browser)

const localPath = (path: string) => `${files.documents}/lupine_data_v2/${path}`;
export const local: Provider = {
  id: 'local',
  read: async (path) => {
    try {
      return JSON.parse(await files.readText(localPath(path)));
    } catch {
      return null;
    }
  },
  write: async (path, data) => {
    try {
      await files.write(localPath(path), JSON.stringify(data));
      return true;
    } catch (e) {
      console.error('local write', path, e);
      return false;
    }
  },
  remove: async (path) => {
    await files.remove(localPath(path)).catch(() => {});
    return true;
  },
};

// ---- GitHub: the contents API of a repository (a fine-grained token with Contents: read and write)

const shas: Record<string, string> = {};
const inGithub = queue();
const github: Provider = {
  id: 'github',
  read: (path) =>
    inGithub(async () => {
      const res = await githubFetch(path, 'GET');
      if (res?.status === 404) return null;
      if (!res?.ok) throw await failure('GitHub', res);
      const body = await res.json();
      shas[path] = body.sha;
      return JSON.parse(base64ToUtf8(body.content));
    }),
  write: (path, data) =>
    inGithub(async () => {
      const put = () => githubFetch(path, 'PUT', { message: `Update ${path}`, content: utf8ToBase64(json(data)), sha: shas[path] });
      let res = await put();
      // the file is there but its sha isn't known yet (it was never read)
      if (res && (res.status === 409 || res.status === 422)) {
        const head = await githubFetch(path, 'GET');
        if (head?.ok) shas[path] = (await head.json()).sha;
        res = await put();
      }
      if (!res?.ok) return false;
      shas[path] = (await res.json()).content?.sha;
      return true;
    }),
  remove: (path) =>
    inGithub(async () => {
      if (!shas[path]) {
        const head = await githubFetch(path, 'GET');
        if (!head?.ok) return head?.status === 404;
        shas[path] = (await head.json()).sha;
      }
      const res = await githubFetch(path, 'DELETE', { message: `Delete ${path}`, sha: shas[path] });
      delete shas[path];
      return !!res?.ok;
    }),
};
const githubFetch = async (path: string, method: string, body?: any) => {
  const c = configs.github;
  const url = `https://api.github.com/repos/${c.owner}/${c.repo}/contents/${c.path || DEFAULT_PATH.github}/${path}`;
  try {
    return await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch (e) {
    console.error('github', method, path, e);
    return null;
  }
};

// ---- Dropbox and Google: a refresh token (with the key and secret of your app) gives short-lived access tokens

const tokens = { dropbox: '', gdrive: '' };
const accessToken = async (provider: 'dropbox' | 'gdrive', fresh = false): Promise<string> => {
  const c = configs[provider];
  if (tokens[provider] && !fresh) return tokens[provider];
  if (!c.refreshToken) return c.token;
  const [url, id, secret] = provider === 'dropbox' ? ['https://api.dropbox.com/oauth2/token', c.appKey, c.appSecret] : ['https://oauth2.googleapis.com/token', c.clientId, c.clientSecret];
  try {
    const res = await fetch(url, {
      method: 'POST',
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: c.refreshToken, client_id: id, client_secret: secret }),
    });
    if (res.ok) return (tokens[provider] = (await res.json()).access_token);
    console.error(provider, 'refresh', res.status, await res.text());
  } catch (e) {
    console.error(provider, 'refresh', e);
  }
  return c.token;
};
/** a request with the access token; once more with a new one when it has expired */
const authorized = async (provider: 'dropbox' | 'gdrive', url: string, init: { method?: string; headers?: { [k: string]: string }; body?: any } = {}) => {
  try {
    let res = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${await accessToken(provider)}` } });
    if (res.status === 401 && configs[provider].refreshToken) res = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${await accessToken(provider, true)}` } });
    return res;
  } catch (e) {
    console.error(provider, url, e);
    return null;
  }
};

const inDropbox = queue();
const dropboxPath = (path: string) => `${(configs.dropbox.path || DEFAULT_PATH.dropbox).replace(/\/$/, '')}/${path}`;
const dropbox: Provider = {
  id: 'dropbox',
  read: (path) =>
    inDropbox(async () => {
      const res = await authorized('dropbox', 'https://content.dropboxapi.com/2/files/download', { method: 'POST', headers: { 'Dropbox-API-Arg': JSON.stringify({ path: dropboxPath(path) }) } });
      // 409: path/not_found
      if (res?.status === 409) return null;
      if (!res?.ok) throw await failure('Dropbox', res);
      return JSON.parse(await res.text());
    }),
  write: (path, data) =>
    inDropbox(async () => {
      const res = await authorized('dropbox', 'https://content.dropboxapi.com/2/files/upload', {
        method: 'POST',
        headers: { 'Dropbox-API-Arg': JSON.stringify({ path: dropboxPath(path), mode: 'overwrite' }), 'Content-Type': 'application/octet-stream' },
        body: new TextEncoder().encode(json(data)),
      });
      return !!res?.ok;
    }),
  remove: (path) =>
    inDropbox(async () => {
      const res = await authorized('dropbox', 'https://api.dropboxapi.com/2/files/delete_v2', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: dropboxPath(path) }) });
      // 409: it isn't there
      return !!res && (res.ok || res.status === 409);
    }),
};

// Google Drive knows files by id: notes/list.json is found folder by folder in the folder of folderId
const gdriveIds: Record<string, string> = {};
const inDrive = queue();
const DRIVE = 'https://www.googleapis.com/drive/v3/files';
const driveFind = async (name: string, parent: string): Promise<string | null> => {
  const q = `name='${name.replace(/'/g, "\\'")}' and '${parent}' in parents and trashed=false`;
  const res = await authorized('gdrive', `${DRIVE}?q=${encodeURIComponent(q)}&fields=files(id)`);
  if (!res?.ok) throw await failure('Google Drive', res);
  return (await res.json()).files?.[0]?.id || null;
};
/** the id of a file (or of its folder: parent), the folders are made when create */
const driveId = async (path: string, p: { parent?: boolean; create?: boolean } = {}): Promise<string | null> => {
  const parts = path.split('/');
  const name = parts.pop()!;
  let parent = configs.gdrive.folderId;
  for (let i = 0; i < parts.length; i++) {
    const dir = parts.slice(0, i + 1).join('/') + '/';
    let id = gdriveIds[dir] || (await driveFind(parts[i], parent));
    if (!id && p.create) {
      const res = await authorized('gdrive', DRIVE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: parts[i], parents: [parent], mimeType: 'application/vnd.google-apps.folder' }) });
      id = res?.ok ? (await res.json()).id : null;
    }
    if (!id) return null;
    parent = gdriveIds[dir] = id;
  }
  if (p.parent) return parent;
  return gdriveIds[path] || (gdriveIds[path] = (await driveFind(name, parent)) || '') || null;
};
const multipart = (meta: any, data: any) => {
  const b = 'lupine_notes_boundary';
  return { type: `multipart/related; boundary=${b}`, body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${json(data)}\r\n--${b}--` };
};
const gdrive: Provider = {
  id: 'gdrive',
  read: (path) =>
    inDrive(async () => {
      const id = await driveId(path);
      if (!id) return null;
      const res = await authorized('gdrive', `${DRIVE}/${id}?alt=media`);
      if (!res?.ok) throw await failure('Google Drive', res);
      return JSON.parse(await res.text());
    }),
  write: (path, data) =>
    inDrive(async () => {
     try {
      const id = await driveId(path, { create: true });
      const m = multipart(id ? {} : { name: path.split('/').pop(), parents: [await driveId(path, { parent: true, create: true })] }, data);
      const url = `https://www.googleapis.com/upload/drive/v3/files${id ? `/${id}` : ''}?uploadType=multipart`;
      const res = await authorized('gdrive', url, { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': m.type }, body: m.body });
      if (!res?.ok) return false;
      if (!id) gdriveIds[path] = (await res.json()).id;
      return true;
     } catch (e) {
      console.error('gdrive write', path, e);
      return false;
     }
    }),
  remove: (path) =>
    inDrive(async () => {
      const id = await driveId(path).catch(() => undefined);
      if (id === undefined) return false;
      if (!id) return true;
      const res = await authorized('gdrive', `${DRIVE}/${id}`, { method: 'DELETE' });
      delete gdriveIds[path];
      return !!res && (res.ok || res.status === 404);
    }),
};

export const providers: Record<ProviderId, Provider> = { local, github, dropbox, gdrive };

/**
 * Tries the settings before they are kept: the name of the account (or of the repository) when they work, else throws
 * an Error with what went wrong.
 */
export const testConnection = async (id: Exclude<ProviderId, 'local'>, c: Config): Promise<string> => {
  const fail = async (res: any) => {
    throw new Error(res ? `${res.status} ${(await res.text()).slice(0, 200)}` : 'network error');
  };
  if (id === 'github') {
    const res = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}`, { headers: { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json' } }).catch(() => null);
    if (!res?.ok) return fail(res);
    return (await res.json()).full_name;
  }
  let token = c.token;
  if (c.refreshToken) {
    const [url, cid, secret] = id === 'dropbox' ? ['https://api.dropbox.com/oauth2/token', c.appKey, c.appSecret] : ['https://oauth2.googleapis.com/token', c.clientId, c.clientSecret];
    const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: c.refreshToken, client_id: cid, client_secret: secret }) }).catch(() => null);
    if (!res?.ok) return fail(res);
    token = (await res.json()).access_token;
  }
  if (id === 'dropbox') {
    const res = await fetch('https://api.dropboxapi.com/2/users/get_current_account', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
    if (!res?.ok) return fail(res);
    return (await res.json()).name?.display_name || 'Dropbox';
  }
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(c.folderId)}?fields=name`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
  if (!res?.ok) return fail(res);
  return (await res.json()).name || 'Google Drive';
};

/**
 * Dropbox: the code of https://www.dropbox.com/oauth2/authorize?client_id=<app key>&response_type=code&token_access_type=offline
 * for a refresh token.
 */
export const dropboxRefreshToken = async (appKey: string, appSecret: string, code: string): Promise<string> => {
  const res = await fetch('https://api.dropbox.com/oauth2/token', { method: 'POST', body: new URLSearchParams({ code: code.trim(), grant_type: 'authorization_code', client_id: appKey, client_secret: appSecret }) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.refresh_token) throw new Error(body.error_description || `${res.status}`);
  return body.refresh_token;
};
export const dropboxAuthorizeUrl = (appKey: string) => `https://www.dropbox.com/oauth2/authorize?client_id=${encodeURIComponent(appKey)}&response_type=code&token_access_type=offline`;
