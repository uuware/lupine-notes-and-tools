import { createSignal, openURL, Show, Text, View } from 'lupine.native.core';
import { ActionSheet, Button, Card, col, Icon, Loading, MessageBox, PasswordField, router, Row, Screen, Section, T, t, TextField, Toast, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { Config, DEFAULT_PATH, dropboxAuthorizeUrl, dropboxRefreshToken, FIELDS, getConfig, isConfigured, ProviderId, setConfig, testConnection } from '../../data/providers';
import { counts, reload, switchProvider, sync } from '../../data/store';
import { cloud, placeInText, placeName } from './shared';

type CloudId = Exclude<ProviderId, 'local'>;
const IDS: ProviderId[] = ['local', 'github', 'dropbox', 'gdrive'];

/** the label and the placeholder of a field */
const label = (id: CloudId, key: string): [string, string] =>
  (({
    github: {
      token: [t('cloud.githubToken', 'Fine-grained token'), 'github_pat_…'],
      owner: [t('cloud.owner', 'Owner (user name)'), 'octocat'],
      repo: [t('cloud.repo', 'Repository'), 'my-notes'],
      path: [t('cloud.folder', 'Folder'), DEFAULT_PATH.github],
    },
    dropbox: {
      appKey: [t('cloud.appKey', 'App key'), ''],
      appSecret: [t('cloud.appSecret', 'App secret'), ''],
      refreshToken: [t('cloud.refreshToken', 'Refresh token'), ''],
      token: [t('cloud.dropboxToken', 'Access token (expires after 4 hours)'), 'sl.…'],
      path: [t('cloud.folder', 'Folder'), DEFAULT_PATH.dropbox],
    },
    gdrive: {
      clientId: [t('cloud.clientId', 'Client ID'), '…apps.googleusercontent.com'],
      clientSecret: [t('cloud.clientSecret', 'Client secret'), ''],
      refreshToken: [t('cloud.refreshToken', 'Refresh token'), '1//04…'],
      token: [t('cloud.gdriveToken', 'Access token (expires after 1 hour)'), 'ya29.…'],
      folderId: [t('cloud.folderId', 'Folder ID'), '1kZ8abcXyz…'],
    },
  }) as { [id: string]: { [key: string]: [string, string] } })[id][key];

type Step = { text: string; url?: string };
/** how to get the settings, step by step */
const help = (id: CloudId): Step[] =>
  ({
    github: [
      { text: t('cloud.github1', 'Create an empty private repository for the data on GitHub.'), url: 'https://github.com/new' },
      {
        text: t('cloud.github2', 'Make a fine-grained personal access token: Repository access "Only select repositories" with that repository, and the permission Contents: Read and write.'),
        url: 'https://github.com/settings/personal-access-tokens/new',
      },
      { text: t('cloud.github3', 'Enter the token, your user name (the owner) and the name of the repository. The data is kept in the folder below (lupine_data_v2).') },
    ],
    dropbox: [
      { text: t('cloud.dropbox1', 'Open the Dropbox App Console and create an app: Scoped access, App folder.'), url: 'https://www.dropbox.com/developers/apps' },
      { text: t('cloud.dropbox2', 'On the tab Permissions, check files.content.read and files.content.write, then press Submit.') },
      { text: t('cloud.dropbox3', 'Copy the App key and the App secret from the tab Settings into the fields below.') },
      { text: t('cloud.dropbox4', 'Press "Get a code", allow the access, copy the code that Dropbox shows and paste it below. "Get the refresh token" fills in the refresh token.') },
      { text: t('cloud.dropbox5', 'Or generate an access token on the tab Settings; it works for 4 hours only.') },
    ],
    gdrive: [
      { text: t('cloud.gdrive1', 'In the Google Cloud Console, create a project.'), url: 'https://console.cloud.google.com/' },
      { text: t('cloud.gdrive2', 'APIs & Services → Library: enable the Google Drive API.') },
      { text: t('cloud.gdrive3', 'OAuth consent screen: choose External and fill in what is required. Add your own Google account to the test users.') },
      {
        text: t('cloud.gdrive4', 'Credentials → Create credentials → OAuth client ID, type Web application, with https://developers.google.com/oauthplayground as an authorized redirect URI. Copy the client ID and the client secret.'),
      },
      { text: t('cloud.gdrive5', 'Open the OAuth 2.0 Playground, press the gear at the top right, check "Use your own OAuth credentials" and enter the client ID and secret.'), url: 'https://developers.google.com/oauthplayground/' },
      { text: t('cloud.gdrive6', 'Under Drive API v3 choose https://www.googleapis.com/auth/drive, press "Authorize APIs" and sign in with your test account.') },
      { text: t('cloud.gdrive7', 'Press "Exchange authorization code for tokens" and copy the refresh token into the field below.') },
      { text: t('cloud.gdrive8', 'Make a folder in Google Drive and open it: the folder ID is the last part of its address (drive.google.com/drive/folders/<ID>).') },
    ],
  })[id];

/** an error of a service: its message instead of the whole JSON answer ('401 {"message": "Bad credentials", ...}') */
const readable = (e: any) => {
  const text: string = e?.message || String(e);
  const m = /\{[\s\S]*?"(?:message|error_summary|error_description)"\s*:\s*"([^"]*)"[\s\S]*/.exec(text);
  return m ? text.slice(0, m.index) + m[1] : text;
};

const Help = (p: { id: CloudId }) => (
  <Card style={{ gap: 10 }}>
    {help(p.id).map((s, i) => (
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Text style={{ width: 18, fontSize: 14, fontWeight: '600', color: col('primary') }}>{`${i + 1}.`}</Text>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 14, lineHeight: 20, color: col('textSecondary') }}>{s.text}</Text>
          {s.url && (
            <Text testID={`cloud-${p.id}-link-${i}`} onPress={() => void openURL(s.url!)} numberOfLines={1} style={{ fontSize: 14, color: col('link') }}>
              {s.url.replace(/^https:\/\//, '')}
            </Text>
          )}
        </View>
      </View>
    ))}
  </Card>
);

/** Where the data is: this device, or a GitHub repository, a Dropbox folder or a Google Drive folder of the user. */
export const Cloud = () => {
  const [chosen, setChosen] = createSignal<ProviderId>(sync.provider());
  const initial = (id: CloudId): Config => {
    const c = getConfig(id);
    if (id !== 'gdrive' && !c.path) c.path = DEFAULT_PATH[id];
    return c;
  };
  const values = { github: createSignal(initial('github')), dropbox: createSignal(initial('dropbox')), gdrive: createSignal(initial('gdrive')) };
  const value = (id: CloudId, key: string) => values[id][0]()[key] || '';
  const setValue = (id: CloudId, key: string, v: string) => values[id][1]({ ...values[id][0](), [key]: v });
  // what the test of the settings said
  const [result, setResult] = createSignal<{ ok: boolean; text: string } | null>(null);
  const [testing, setTesting] = createSignal(false);
  const [code, setCode] = createSignal('');

  const choose = (id: ProviderId) => {
    setChosen(id);
    setResult(null);
  };
  const trimmed = (id: CloudId): Config => Object.fromEntries(Object.entries(values[id][0]()).map(([k, v]) => [k, (v || '').trim()]));

  const test = async () => {
    const id = chosen();
    if (id === 'local') return;
    const c = trimmed(id);
    if (!isConfigured(id, c)) return setResult({ ok: false, text: t('cloud.notConfigured', 'The settings are not complete') });
    setTesting(true);
    setResult(null);
    try {
      const name = await testConnection(id, c);
      setResult({ ok: true, text: t('cloud.connected', 'Connected: {name}', { name }) });
    } catch (e: any) {
      setResult({ ok: false, text: readable(e) });
    } finally {
      setTesting(false);
    }
  };

  const authorize = () => {
    const key = value('dropbox', 'appKey').trim();
    if (!key) return Toast.error(t('cloud.needAppKey', 'Enter the app key first'));
    void openURL(dropboxAuthorizeUrl(key));
  };
  const exchange = async () => {
    const key = value('dropbox', 'appKey').trim();
    const secret = value('dropbox', 'appSecret').trim();
    if (!key || !secret || !code().trim()) return Toast.error(t('cloud.needCode', 'Enter the app key, the app secret and the code'));
    try {
      const token = await Loading.during(dropboxRefreshToken(key, secret, code()));
      setValue('dropbox', 'refreshToken', token);
      setCode('');
      Toast.success(t('cloud.gotToken', 'The refresh token is filled in'));
    } catch (e: any) {
      MessageBox.alert({ message: t('cloud.tokenFailed', 'Could not get the refresh token: {error}', { error: readable(e) }) });
    }
  };

  const use = async () => {
    const id = chosen();
    if (id !== 'local') {
      const c = trimmed(id);
      if (!isConfigured(id, c)) return setResult({ ok: false, text: t('cloud.notConfigured', 'The settings are not complete') });
      await setConfig(id, c);
    } else if (sync.provider() === 'local') return;
    // the data shown now: copy it there, or show what is there
    const n = Object.values(counts()).reduce((a, b) => a + b, 0);
    let copy = false;
    if (n > 0 && sync.status() === 'ready') {
      const answer = await ActionSheet.select({
        title: t('cloud.askCopy', 'Copy the {n} items shown now to {place}? Items with the same id there are replaced.', { n, place: placeInText(id) }),
        options: [
          { label: t('cloud.copy', 'Copy them there'), value: 'copy' },
          { label: t('cloud.noCopy', "Don't copy, show what is there"), value: 'keep' },
        ],
      });
      if (!answer) return;
      copy = answer === 'copy';
    }
    try {
      await Loading.during(switchProvider(id, { copy }), t('cloud.connecting', 'Connecting…'));
      if (sync.status() === 'error') return MessageBox.alert({ message: t('sync.failed', 'Could not read from {name}', { name: placeName(id) }) + '\n' + readable(sync.problem()) });
      setResult(null);
      Toast.success(t('cloud.using', 'The data is on {place} now', { place: placeInText(id) }));
    } catch (e: any) {
      MessageBox.alert({ message: readable(e) });
    }
  };

  const Fields = (p: { id: CloudId }) => (
    <View style={{ gap: 14 }}>
      {FIELDS[p.id].map((f) => {
        const [name, placeholder] = label(p.id, f.key);
        const props = {
          label: name, placeholder, value: () => value(p.id, f.key), onChangeText: (v: string) => setValue(p.id, f.key, v),
          // the keyboard of e-mail addresses: no capitals, no corrections
          keyboardType: 'email' as const, testID: `cloud-${p.id}-${f.key}`,
        };
        return (
          <>
            {p.id === 'dropbox' && f.key === 'refreshToken' && (
              <View style={{ gap: 10 }}>
                <Button title={tr('cloud.getCode', 'Get a code')} icon={icons.externalLink} size='small' style={{ alignSelf: 'flex-start' }} onPress={authorize} testID='cloud-dropbox-authorize' />
                <TextField label={tr('cloud.code', 'Code from Dropbox')} value={code} onChangeText={setCode} keyboardType='email' testID='cloud-dropbox-code' />
                <Button title={tr('cloud.getToken', 'Get the refresh token')} size='small' style={{ alignSelf: 'flex-start' }} onPress={() => void exchange()} testID='cloud-dropbox-exchange' />
              </View>
            )}
            {f.key === 'token' && p.id !== 'github' && <T kind='caption' style={{ marginTop: 6 }}>{tr('cloud.orToken', 'Or, for a short time: an access token')}</T>}
            {f.secret ? <PasswordField {...props} /> : <TextField {...props} />}
          </>
        );
      })}
    </View>
  );

  const inUse = (id: ProviderId) => sync.provider() === id;
  return (
    <Screen title={tr('cloud.title', 'Cloud sync')} onBack={() => void router.back()} grouped testID='page-cloud'>
      <View style={{ width: '100%', maxWidth: 760, alignSelf: 'center', paddingBottom: 24 }}>
        <T kind='secondary' style={{ marginHorizontal: 32, marginTop: 16, fontSize: 14, lineHeight: 20 }}>
          {tr('cloud.intro', 'Keep the data on this device, or in your own GitHub repository, Dropbox or Google Drive to use it on all your devices. The app talks to them directly: there is no server of its own.')}
        </T>
        <Section title={tr('cloud.where', 'Where the data is')}>
          {IDS.map((id) => (
            <Row
              label={() => placeName(id)} icon={id === 'local' ? icons.home : cloud} iconColor={{ local: '#8e8e93', github: '#6e40c9', dropbox: '#0061fe', gdrive: '#1fa463' }[id]}
              value={() => (inUse(id) ? t('cloud.inUse', 'In use') : '')} chevron={false} onPress={() => choose(id)} testID={`cloud-${id}`}
              right={
                <View style={{ width: 22, alignItems: 'center' }}>
                  <Show when={() => chosen() === id}>
                    <Icon name={icons.check} size={20} color={col('primary')} />
                  </Show>
                </View>
              }
            />
          ))}
        </Section>

        <Show when={() => sync.provider() !== 'local' && chosen() === sync.provider()}>
          <Section>
            <Row label={() => t('cloud.reload', 'Read again from {place}', { place: placeName(sync.provider()) })} icon={icons.refreshCw} iconColor='#30b0c7' onPress={() => void Loading.during(reload())} testID='cloud-reload' />
          </Section>
        </Show>

        <View style={{ marginHorizontal: 16, marginTop: 18, gap: 14 }}>
          {() => {
            const id = chosen();
            if (id === 'local')
              return <T kind='secondary' style={{ marginHorizontal: 16, fontSize: 14, lineHeight: 20 }}>{tr('cloud.localText', 'The data stays on this device only and works without a network. Make a backup now and then.')}</T>;
            return (
              <>
                <Help id={id} />
                <Card style={{ gap: 14 }}>
                  <Fields id={id} />
                </Card>
              </>
            );
          }}
          <Show when={result}>
            <View testID='cloud-result-box' style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10, backgroundColor: () => col(result()?.ok ? 'successBg' : 'errorBg')() }}>
              <Icon name={() => (result()?.ok ? icons.circleCheck : icons.circleAlert)} size={18} color={() => col(result()?.ok ? 'success' : 'error')()} />
              <Text testID='cloud-result' numberOfLines={4} style={{ flex: 1, fontSize: 14, color: col('text') }}>{() => result()?.text || ''}</Text>
            </View>
          </Show>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Show when={() => chosen() !== 'local'}>
              <Button title={tr('cloud.test', 'Test')} loading={testing} onPress={() => void test()} style={{ flex: 1 }} testID='cloud-test' />
            </Show>
            <Button
              title={() => (inUse(chosen()) && chosen() === 'local' ? t('cloud.inUse', 'In use') : chosen() === 'local' ? t('cloud.useDevice', 'Use this device') : t('cloud.save', 'Save and use'))}
              kind='primary' disabled={() => chosen() === 'local' && inUse('local')} onPress={() => void use()} style={{ flex: 1 }} testID='cloud-save'
            />
          </View>
        </View>
      </View>
    </Screen>
  );
};
