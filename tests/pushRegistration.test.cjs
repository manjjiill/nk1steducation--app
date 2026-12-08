const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
function load(file, mocks = {}, clock = {setTimeout, clearTimeout}) {
  const output = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', 'setTimeout', 'clearTimeout', output)((name) => {
    if (!(name in mocks)) throw new Error(`Unexpected dependency ${name}`);
    return mocks[name];
  }, mod, mod.exports, clock.setTimeout, clock.clearTimeout);
  return mod.exports;
}
const deferred = () => { let resolve; const promise = new Promise(r => {resolve = r;}); return { promise, resolve }; };
const flush = async () => { for (let i = 0; i < 15; i++) await Promise.resolve(); };
function fixture() {
  const gateModule = load('lib/notifications/sessionGate.ts');
  const status = load('lib/notifications/registrationStatus.ts');
  const state = { access: 'session-A', token: 'ExponentPushToken[test-token]', granted: true, canAskAgain: true, calls: [], memory: new Map(), prompts: 0, acquisitions: 0 };
  class ApiError extends Error { constructor(message, status) { super(message); this.status = status; } }
  const push = load('lib/notifications/push.ts', {
    '@react-native-async-storage/async-storage': { getItem: async k => state.memory.get(k) || null, setItem: async (k,v) => state.memory.set(k,v), removeItem: async k => state.memory.delete(k) },
    'expo-constants': { expoConfig: { extra: { eas: { projectId: 'test-project' } } } },
    'react-native': { Platform: { OS: 'android' } },
    'expo-notifications': {
      PermissionStatus: { UNDETERMINED: 'undetermined' }, IosAuthorizationStatus: { PROVISIONAL: 3 },
      AndroidImportance: { HIGH: 4 }, AndroidNotificationVisibility: { PUBLIC: 1 },
      getPermissionsAsync: async () => ({ granted: state.granted, canAskAgain: state.canAskAgain }),
      requestPermissionsAsync: async () => { state.prompts++; state.granted = true; return { granted: true }; },
      setNotificationChannelAsync: async () => state.calls.push('channel'),
      getExpoPushTokenAsync: async () => { state.acquisitions++; return { data: state.waitToken ? await state.waitToken.promise : state.token }; },
      setBadgeCountAsync: async () => {},
    },
    '../api/client': { ApiError }, '../auth/token-store': { getAccessToken: async () => state.access },
    './sessionGate': gateModule, './registrationStatus': status,
    '../api/notification/notification.api': {
      registerPushDevice: async ({token, platform}) => {
        state.calls.push(['POST', state.access, token, platform]);
        if (state.waitPost) await state.waitPost.promise;
        if (state.fail) {state.fail = false; throw new ApiError('temporary failure', 503);}
      },
      unregisterPushDevice: async token => {
        state.calls.push(['DELETE', state.access, token]);
        if (state.failDelete) throw new ApiError('failure', 503);
      },
    },
  });
  return { gate: gateModule.pushSessionGate, state, push, status, ApiError };
}

test('first login: channel before permission and registration; exact account and platform', async () => {
  const f = fixture(); f.state.granted = false;
  await f.gate.change('A', async () => {});
  const result = await f.push.registerDeviceForPushNotifications({promptIfNeeded: true});
  assert.equal(result.status, 'registered'); assert.equal(f.state.prompts, 1);
  assert.equal(f.state.calls[0], 'channel');
  assert.deepEqual(f.state.calls[1], ['POST', 'session-A', f.state.token, 'android']);
});
test('restored session with granted permission registers without prompting', async () => {
  const f = fixture(); f.gate.restore('A');
  await f.push.registerDeviceForPushNotifications();
  assert.equal(f.state.prompts, 0); assert.equal(f.status.getPushDeliveryStatus().state, 'registered');
});
for (const nextUser of ['A', 'B']) {
  test(`logout then login ${nextUser}: unchanged token is re-registered with new session`, async () => {
    const f = fixture(); f.gate.restore('A');
    await f.push.registerDeviceForPushNotifications();
    await f.gate.change(null, async () => { await f.push.unregisterDeviceForPushNotifications(); f.state.access = null; });
    await f.gate.change(nextUser, async () => { f.state.access = `session-${nextUser}`; });
    await f.push.registerDeviceForPushNotifications();
    const writes = f.state.calls.filter(Array.isArray);
    assert.deepEqual(writes.map(c => c.slice(0,2)), [['POST','session-A'],['DELETE','session-A'],['POST',`session-${nextUser}`]]);
  });
}
test('denial does not request again automatically or register', async () => {
  const f = fixture(); f.gate.restore('A'); f.state.granted = false; f.state.canAskAgain = false;
  const result = await f.push.registerDeviceForPushNotifications({promptIfNeeded: true});
  assert.equal(result.reason, 'permission-denied'); assert.equal(f.state.prompts, 0);
  assert.equal(f.state.acquisitions, 0); assert.equal(f.status.getPushDeliveryStatus().state, 'permission-denied');
});
test('failed registration stays failed and retry confirms success', async () => {
  const f = fixture(); f.gate.restore('A'); f.state.fail = true;
  await assert.rejects(f.push.registerDeviceForPushNotifications());
  assert.equal(f.status.getPushDeliveryStatus().state, 'failed');
  assert.equal(await f.push.readCachedPushToken(), f.state.token);
  await f.push.registerDeviceForPushNotifications({event: 'retry'});
  assert.equal(f.status.getPushDeliveryStatus().state, 'registered');
});
test('token change obtains and registers the new Expo token', async () => {
  const f = fixture(); f.gate.restore('A'); await f.push.registerDeviceForPushNotifications();
  f.state.token = 'ExponentPushToken[rotated-token]';
  await f.push.registerDeviceForPushNotifications({event: 'token-change'});
  assert.equal(f.state.acquisitions, 2); assert.equal(await f.push.readCachedPushToken(), f.state.token);
});
test('concurrent registration requests share one operation', async () => {
  const f = fixture(); f.gate.restore('A'); f.state.waitToken = deferred();
  const a = f.push.registerDeviceForPushNotifications(); const b = f.push.registerDeviceForPushNotifications();
  assert.equal(a, b); f.state.waitToken.resolve(f.state.token); await a;
  assert.equal(f.state.calls.filter(Array.isArray).length, 1);
});
test('switch while token acquisition pending prevents stale POST', async () => {
  const f = fixture(); f.gate.restore('A'); f.state.waitToken = deferred();
  const old = f.push.registerDeviceForPushNotifications(); await flush();
  await f.gate.change('B', async () => { f.state.access = 'session-B'; });
  f.state.waitToken.resolve(f.state.token);
  assert.equal((await old).reason, 'stale-session');
  assert.equal(f.state.calls.filter(Array.isArray).length, 0);
});
test('pending POST drains before logout DELETE and new-account POST', async () => {
  const f = fixture(); f.gate.restore('A'); f.state.waitPost = deferred();
  const old = f.push.registerDeviceForPushNotifications(); await flush();
  const logout = f.gate.change(null, async () => { await f.push.unregisterDeviceForPushNotifications(); f.state.access = null; });
  const login = f.gate.change('B', async () => { f.state.access = 'session-B'; });
  f.state.waitPost.resolve(); await Promise.all([old,logout,login]);
  f.state.waitPost = null; await f.push.registerDeviceForPushNotifications();
  assert.deepEqual(f.state.calls.filter(Array.isArray).map(c=>c.slice(0,2)), [['POST','session-A'],['DELETE','session-A'],['POST','session-B']]);
});
test('unregister failure does not trap logout', async () => {
  const f = fixture(); f.gate.restore('A'); await f.push.registerDeviceForPushNotifications(); f.state.failDelete = true;
  await f.gate.change(null, async () => { await f.push.unregisterDeviceForPushNotifications(); f.state.access = null; });
  assert.equal(f.gate.snapshot(), null); assert.equal(f.state.access, null);
});
test('backend confirmation rejects fail/malformed responses and native tokens', async () => {
  class ApiError extends Error {constructor(m,s){super(m); this.status=s;}}
  let body = {success:false}; let code = 200; let requests = 0;
  const api = load('lib/api/notification/notification.api.ts', {'../client': {ApiError, apiFetch: async (_,options) => { requests++; options.onResponse(code); return body; }}});
  const input = {token:'ExponentPushToken[test]',platform:'ios'};
  await assert.rejects(api.registerPushDevice(input)); body = {success:true}; await api.registerPushDevice(input);
  body = undefined; code = 204; await api.registerPushDevice(input);
  const before = requests; await assert.rejects(api.registerPushDevice({token:'native-fcm-token',platform:'android'})); assert.equal(requests,before);
});

test('lifecycle hook uses bounded backoff and resumes on activity/connectivity/token changes', async () => {
  let cleanup; let onActive; let onNetwork; let onToken; let onSession;
  let calls = 0; let failing = true; let removals = 0;
  const timers = new Map(); let id = 0; const delays = [];
  const snapshot = {userId:'A', revision:1};
  const clock = {setTimeout: (fn,ms) => {delays.push(ms); timers.set(++id,fn); return id;}, clearTimeout: key => timers.delete(key)};
  const hook = load('lib/notifications/usePushRegistration.ts', {
    'react': {useEffect: fn => {cleanup = fn();}},
    'react-native': {AppState: {addEventListener: (_,fn) => {onActive = fn; return {remove:()=>removals++};}}},
    '@react-native-community/netinfo': {addEventListener: fn => {onNetwork = fn; return ()=>removals++;}},
    'expo-notifications': {addPushTokenListener: fn => {onToken = fn; return {remove:()=>removals++};}},
    '../auth/token-store': {getAccessToken: async () => 'session-A'},
    '../api/client': {ApiError: class extends Error {}},
    './sessionGate': {pushSessionGate: {getRevision:()=>1, snapshot:()=>snapshot, isCurrent:()=>true, restore:()=>{}, subscribe:fn=>{onSession=fn;return ()=>removals++;}}},
    './push': {registerDeviceForPushNotifications: async options => {assert.equal(options.promptIfNeeded,false); calls++; if(failing) throw new Error('offline'); return {status:'registered'};}},
  }, clock);
  hook.usePushRegistration('A'); await flush();
  for(let i=0;i<3;i++) { const [key,fn] = timers.entries().next().value; timers.delete(key); fn(); await flush(); }
  assert.equal(calls,4); assert.deepEqual(delays,[2000,4000,8000]); assert.equal(timers.size,0);
  failing=false; onActive('active'); await flush(); assert.equal(calls,5);
  onNetwork({isConnected:true,isInternetReachable:true}); await flush(); assert.equal(calls,6);
  onToken({data:'native-rotated'}); await flush(); assert.equal(calls,7);
  onToken({data:'native-rotated'}); await flush(); assert.equal(calls,7);
  onSession(); await flush(); assert.equal(calls,8);
  cleanup(); assert.equal(removals,4); assert.equal(timers.size,0);
});

test('real auth lifecycle detaches old device before replacing credentials', async () => {
  const f=fixture(); f.gate.restore('A'); await f.push.registerDeviceForPushNotifications();
  const auth=load('lib/api/auth/auth.api.ts', {
    '@react-native-async-storage/async-storage': {setItem:async()=>{}},
    '../../auth/token-store': {
      getAccessToken:async()=>f.state.access, getRefreshToken:async()=>null,
      saveTokens:async ({accessToken})=>{f.state.calls.push(['SAVE',accessToken]);f.state.access=accessToken;},
    },
    '../client': {ApiError:f.ApiError,isUnauthorizedError:()=>false,apiFetch:async()=>({status:'success',data:{user:{_id:'B'},accessToken:'session-B'}})},
    './auth-storage': {OFFLINE_USER_CACHE_KEY:'profile',clearPersistedAuth:async()=>{f.state.access=null;}},
    '../../notifications/push':f.push,
    '../../notifications/sessionGate':{pushSessionGate:f.gate},
  });
  await auth.loginWithGoogle({idToken:'test-only'});
  assert.equal(f.gate.snapshot().userId,'B');
  const writes=f.state.calls.filter(Array.isArray);
  assert.deepEqual(writes.map(c=>c.slice(0,2)),[['POST','session-A'],['DELETE','session-A'],['SAVE','session-B']]);
  await f.push.registerDeviceForPushNotifications();
  assert.equal(f.state.calls.filter(Array.isArray).at(-1)[1],'session-B');
});
