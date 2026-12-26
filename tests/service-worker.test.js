import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const origin='http://127.0.0.1:4198';
const code=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');

function worker(){
  const listeners=new Map(), entries=new Map(), fetched=[], pending=[];
  let online=true, files=[], windows=[];
  const key=request=>typeof request==='string'?request:request.url;
  const cache={
    async match(request){return entries.get(key(request));},
    async put(request,response){entries.set(key(request),response);},
    async keys(){return [...entries.keys()].map(url=>({url}));},
    async delete(request){return entries.delete(key(request));}
  };
  runInNewContext(code,{
    self:{location:{origin},skipWaiting:async()=>{},clients:{matchAll:async()=>windows},addEventListener:(event,fn)=>listeners.set(event,fn)},
    caches:{open:async()=>cache}, URL, Response,
    fetch:async request=>{
      const url=new URL(key(request),origin);
      fetched.push(url.href);
      if(!online)throw Error('offline');
      return new Response(url.pathname.endsWith('/files.json')?JSON.stringify(files):url.pathname);
    }
  });
  function request(path,mode='navigate',method='GET',base=origin){
    let result;
    listeners.get('fetch')({request:{url:base+path,mode,method},resultingClientId:'new',
      waitUntil(work){pending.push(work);},respondWith(value){result=value;}});
    return result;
  }
  async function install(){
    let work;
    listeners.get('install')({waitUntil(value){work=value;}});
    await work;
  }
  return {request,install,entries,fetched,setOffline(){online=false;},
    setBuild(names){files=names;},setWindows(list){windows=list;},settle:()=>Promise.all(pending)};
}

test('offline web and mobile shells remain separate after direct asset navigation',async()=>{
  const w=worker();
  assert.equal(await (await w.request('/')).text(),'/');
  assert.equal(await (await w.request('/mobile/?sim=phone')).text(),'/mobile/');
  assert.equal(w.request('/assets/app.js'),undefined);
  assert.equal(w.request('/mobile/assets/app.js'),undefined);
  assert.equal(w.request('/unknown.html'),undefined);
  assert.deepEqual([...w.entries.keys()],['/','/mobile/']);
  w.setOffline();
  assert.equal(await (await w.request('/index.html')).text(),'/');
  assert.equal(await (await w.request('/mobile/index.html')).text(),'/mobile/');
});

test('worker caches requested build assets but never APIs, writes or foreign resources',async()=>{
  const w=worker();
  assert.equal(await (await w.request('/assets/app.js','cors')).text(),'/assets/app.js');
  assert.equal(await (await w.request('/mobile/assets/app.js','cors')).text(),'/mobile/assets/app.js');
  assert.equal(w.request('/api/state','cors'),undefined);
  assert.equal(w.request('/api/state'),undefined);
  assert.equal(w.request('/assets/app.js','cors','POST'),undefined);
  assert.equal(w.request('/assets/app.js','cors','GET','https://example.invalid'),undefined);
  assert.deepEqual([...w.entries.keys()],[origin+'/assets/app.js',origin+'/mobile/assets/app.js']);
  w.setOffline();
  assert.equal(await (await w.request('/assets/app.js','cors')).text(),'/assets/app.js');
});

test('installing saves the open app and every build asset, and survives being offline',async()=>{
  const w=worker();
  w.setBuild(['app.js','later.js']);
  w.setWindows([{id:'open',url:origin+'/mobile/#Overview'}]);
  await w.install();
  assert.deepEqual([...w.entries.keys()].sort(),['/mobile/',origin+'/mobile/assets/app.js',origin+'/mobile/assets/later.js']);
  const offline=worker();
  offline.setWindows([{id:'open',url:origin+'/'}]);
  offline.setOffline();
  await offline.install();
  assert.equal(offline.entries.size,0);
});

test('a new build replaces old assets only when no other window is open',async()=>{
  const w=worker();
  w.setBuild(['old.js']);
  await w.request('/');
  await w.settle();
  w.setBuild(['new.js']);
  w.setWindows([{id:'other',url:origin+'/'},{id:'new',url:origin+'/'}]);
  await w.request('/');
  await w.settle();
  assert.ok(w.entries.has(origin+'/assets/old.js')&&w.entries.has(origin+'/assets/new.js'));
  w.setWindows([{id:'new',url:origin+'/'}]);
  await w.request('/');
  await w.settle();
  assert.deepEqual([...w.entries.keys()],['/',origin+'/assets/new.js']);
});
