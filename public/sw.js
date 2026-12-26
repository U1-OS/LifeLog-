const CACHE = 'lifelog-shell-v5';
const RECEIPTS = 'lifelog-push-receipts';

// The first page loads before this worker controls it, and other screens load
// their code on demand. Save every build asset so both still work offline.
async function saveAssets(shell, resultingClientId) {
  const cache = await caches.open(CACHE);
  const list = await fetch(shell + 'assets/files.json');
  if (!list.ok) return;
  const wanted = (await list.json()).map(name => new URL(shell + 'assets/' + name, self.location.origin).href);
  const saved = new Set((await cache.keys()).map(request => request.url));
  await Promise.all(wanted.filter(url => !saved.has(url)).map(async url => {
    const response = await fetch(url);
    if (!response.ok) throw Error('Asset unavailable');
    await cache.put(url, response);
  }));
  // Drop files from older builds, unless another window may still need them.
  const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
  if (!resultingClientId || windows.some(client => client.id !== resultingClientId)) return;
  const prefix = new URL(shell + 'assets/', self.location.origin).href;
  await Promise.all([...saved].filter(url => url.startsWith(prefix) && !wanted.includes(url)).map(url => cache.delete(url)));
}

async function saveOpenShells() {
  const cache = await caches.open(CACHE);
  const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
  const shells = new Set(windows.map(client => new URL(client.url).pathname.startsWith('/mobile/') ? '/mobile/' : '/'));
  await Promise.all([...shells].map(async shell => {
    const page = await fetch(shell);
    if (page.ok) await cache.put(shell, page);
    await saveAssets(shell);
  }));
}

self.addEventListener('install', event => {
  // A failed download must not block reminders or updates; the next visit retries.
  event.waitUntil(saveOpenShells().catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('lifelog-shell-') && key !== CACHE)
      .map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  // Hash routes all share one of two HTML shells. Visiting an asset directly
  // must never replace the cached HTML used to restart the app offline.
  const navigation = request.mode === 'navigate';
  const isPage = navigation && ['/', '/index.html', '/mobile', '/mobile/', '/mobile/index.html'].includes(url.pathname);
  const isAsset = !navigation && /^\/(mobile\/)?assets\//.test(url.pathname);
  if (!isPage && !isAsset) return;
  const shell = url.pathname.startsWith('/mobile') ? '/mobile/' : '/';

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (isAsset) {
      const cached = await cache.match(request);
      if (cached) return cached;
    }
    try {
      const response = await fetch(request);
      if (response.ok) {
        await cache.put(isPage ? shell : request, response.clone()).catch(() => {});
        if (isPage) event.waitUntil(saveAssets(shell, event.resultingClientId).catch(() => {}));
      }
      return response;
    } catch {
      const cached = await cache.match(isPage ? shell : request);
      return cached || Response.error();
    }
  })());
});

self.addEventListener('push', event => {
  const payload=event.data?.text()||'';
  let message;
  try{message=JSON.parse(payload);}catch{}
  const notice=message?.web_push===8030?message.notification:null;
  const id=notice?.data?.receipt||(payload.startsWith('test:')?payload.slice(5):null);
  const receipt=typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)?id:null;
  const test=Boolean(receipt)||payload==='test';
  event.waitUntil((async()=>{
    await self.registration.showNotification(test?'LifeLog test notification':'LifeLog reminder',{
      body:test?'Push delivery is working on this device.':'Open your private care planner for details.',
      icon:'/icons/icon-192.png',
      tag:test?'lifelog-test':'lifelog-care',
      data:{mobile:typeof notice?.navigate==='string'&&new URL(notice.navigate,self.location.origin).pathname==='/mobile/'},
    });
    if(receipt){
      const at=new Date().toISOString();
      await caches.open(RECEIPTS).then(cache=>cache.put('/__lifelog_push_receipt',new Response(JSON.stringify({receipt,at}))))
        .catch(()=>{});
      const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
      windows.forEach(client=>client.postMessage({type:'lifelog-push-received',receipt}));
    }
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const existing=windows.find(client=>new URL(client.url).origin===self.location.origin);
    const mobile=existing?new URL(existing.url).pathname.startsWith('/mobile/'):event.notification.data?.mobile;
    const target=(mobile?'/mobile/':'/')+'#Care%20planner';
    if(existing){
      const opened=await existing.navigate(target);
      if(opened)return opened.focus();
    }
    return self.clients.openWindow(target);
  })());
});
