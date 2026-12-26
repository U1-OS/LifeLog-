import {readFileSync,statSync} from 'node:fs';
import {dirname,extname,resolve,sep} from 'node:path';
import {brotliCompressSync,constants,gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {fail,fields} from './validation.js';

const project=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const web=resolve(project,'dist');
const mobile=resolve(project,'dist-mobile');
const types={
  '.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2',
  '.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml',
  '.ico':'image/x-icon','.gz':'application/gzip','.wasm':'application/wasm',
  '.webmanifest':'application/manifest+json','.mp4':'video/mp4','.m4a':'audio/mp4',
};

export function securityHeaders(response,camera){
  response.setHeader('Cache-Control','no-store');
  response.setHeader('X-Content-Type-Options','nosniff');
  response.setHeader('Referrer-Policy','no-referrer');
  response.setHeader('X-Frame-Options','SAMEORIGIN');
  response.setHeader('Permissions-Policy',(camera?'camera=(self)':'camera=()')+', microphone=(), geolocation=(), display-capture=()');
  response.setHeader('Content-Security-Policy',[
    "default-src 'none'",
    "script-src 'self'"+(camera?" 'wasm-unsafe-eval'":""),
    "worker-src 'self'","style-src 'self' 'unsafe-inline'","img-src 'self' data: blob:",
    "media-src 'self' blob:","font-src 'self'","connect-src 'self'","manifest-src 'self'",
    "frame-src 'self'","base-uri 'none'","frame-ancestors 'self'","form-action 'none'",
    "object-src 'none'",
  ].join('; '));
}

export function requestUrl(request,transport){
  const host=request.headers.host||'';
  if(transport){
    if(host!==new URL(transport.origin).host||!transport.allows(request))fail(403,'Trusted device required.');
  }else if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host))fail(403,'Local access only.');
  return new URL(request.url,transport?.origin||'http://'+host);
}

export function replyJson(response,value,status=200){
  response.writeHead(status,{'Content-Type':'application/json'});
  response.end(JSON.stringify(value));
}

export function serveAsset(request,response,path){
  if(request.method!=='GET'&&request.method!=='HEAD')fail(405,'Method unavailable.');
  if(path==='/mobile'){
    response.writeHead(302,{Location:'/mobile/'});
    response.end();
    return;
  }
  const isMobile=path.startsWith('/mobile/');
  const base=isMobile?mobile:web;
  const relative=isMobile?path.slice('/mobile'.length):path;
  let filename;
  try{filename=resolve(base,'.'+decodeURIComponent(relative==='/'?'/index.html':relative));}
  catch{fail(400,'Invalid asset path.');}
  const type=types[extname(filename)];
  const info=filename.startsWith(base+sep)&&type&&statSync(filename,{throwIfNoEntry:false});
  if(!info?.isFile()){
    fail(404,'Page unavailable.');
  }
  if(type==='audio/mp4'){
    serveAudio(request,response,filename,info.size);
    return;
  }
  const headers={'Content-Type':type,...cachePolicy(filename,type,info)};
  if(headers.ETag&&(request.headers['if-none-match']||'').split(/,\s*/).includes(headers.ETag)){
    response.writeHead(304,headers);
    response.end();
    return;
  }
  let body;
  if(compressible.has(type)){
    headers.Vary='Accept-Encoding';
    const encoding=preferredEncoding(request.headers['accept-encoding']);
    if(encoding){
      headers['Content-Encoding']=encoding;
      body=compressed(filename,info,encoding);
    }
  }
  body??=readFileSync(filename);
  headers['Content-Length']=body.length;
  response.writeHead(200,headers);
  response.end(request.method==='HEAD'?undefined:body);
}

// Only public build files are compressed or cached. API replies keep no-store.
const compressible=new Set(['text/html','text/javascript','text/css','image/svg+xml','application/wasm','application/manifest+json','application/json']);
const compressedFiles=new Map();

function cachePolicy(filename,type,info){
  // Pages and service workers must always come from the current build.
  if(type==='text/html'||/[\\/]sw\.js$/.test(filename))return {};
  // Vite puts a content hash in these names, so a changed file has a new address.
  if(/[\\/]assets[\\/][^\\/]+-[\w-]{8}\.\w+$/.test(filename)){
    return {'Cache-Control':'private, max-age=31536000, immutable'};
  }
  // Weak, because the compressed and plain copies share one tag.
  return {'Cache-Control':'private, no-cache',ETag:`W/"${info.size.toString(36)}-${Math.trunc(info.mtimeMs).toString(36)}"`};
}

function preferredEncoding(header=''){
  const accepted=new Set(header.split(',').map(part=>part.trim().split(/\s*;\s*/))
    .filter(([,weight])=>!/^q=0(\.0*)?$/.test(weight||'')).map(([name])=>name.toLowerCase()));
  return ['br','gzip'].find(name=>accepted.has(name));
}

function compressed(filename,info,encoding){
  const key=encoding+':'+filename;
  const saved=compressedFiles.get(key);
  if(saved?.mtimeMs===info.mtimeMs&&saved.size===info.size)return saved.body;
  const source=readFileSync(filename);
  const body=encoding==='br'
    ?brotliCompressSync(source,{params:{[constants.BROTLI_PARAM_QUALITY]:5,[constants.BROTLI_PARAM_SIZE_HINT]:source.length}})
    :gzipSync(source);
  compressedFiles.set(key,{mtimeMs:info.mtimeMs,size:info.size,body});
  return body;
}

function serveAudio(request,response,filename,size){
  const headers={'Content-Type':'audio/mp4','Accept-Ranges':'bytes'};
  let start=0,end=size-1,status=200;
  if(request.headers.range){
    const match=/^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
    if(match&&(match[1]||match[2])){
      start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
      end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
    }
    if(!match||(!match[1]&&!match[2])||start>end||start>=size){
      response.writeHead(416,{...headers,'Content-Range':`bytes */${size}`});
      response.end();
      return;
    }
    headers['Content-Range']=`bytes ${start}-${end}/${size}`;
    status=206;
  }
  headers['Content-Length']=end-start+1;
  response.writeHead(status,headers);
  response.end(request.method==='HEAD'?undefined:readFileSync(filename).subarray(start,end+1));
}

export function sessionToken(request){
  return (request.headers.cookie||'').split(';').map(part=>part.trim())
    .find(part=>part.startsWith('lifelog='))?.slice(8)||'';
}

export function setSessionCookie(response,token,secure){
  response.setHeader('Set-Cookie','lifelog='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+
    (token?86400:0)+(secure?'; Secure':''));
}

export async function readJson(request,origin,maxBytes){
  if(request.headers.origin!==origin||request.headers['sec-fetch-site']==='cross-site')fail(403,'Origin rejected.');
  if(request.headers['content-type']!=='application/json')fail(415,'JSON only.');
  if(Number(request.headers['content-length'])>maxBytes)fail(413,'Request too large.');
  const chunks=[];
  let size=0;
  for await(const chunk of request.iterator({destroyOnReturn:false})){
    size+=chunk.length;
    if(size>maxBytes)fail(413,'Request too large.');
    chunks.push(chunk);
  }
  let body;
  try{body=JSON.parse(Buffer.concat(chunks));}
  catch{fail(400,'Invalid JSON.');}
  fields(body,Object.keys(body||{}));
  return body;
}
