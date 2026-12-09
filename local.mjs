import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {publicCatalog} from './public-catalog.mjs';
import {searchOffers,couponResponse} from './worker.mjs';
const html=await readFile(new URL('./index.html',import.meta.url));
const coupons=JSON.parse(await readFile(new URL('./coupons.json',import.meta.url),'utf8'));
const localCatalog=new URL('./catalog.json',import.meta.url);
http.createServer(async(req,res)=>{
  try{
    if(req.method!=='GET'){res.writeHead(405).end();return;}
    const u=new URL(req.url,'http://127.0.0.1:8787');
    if(u.pathname==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end(html);return;}
    if(u.pathname==='/api/coupons'){
      const r=couponResponse(coupons);res.writeHead(r.status,Object.fromEntries(r.headers)).end(await r.text());return;
    }
    if(u.pathname==='/api/search'){
      let snapshot=[];
      try{const data=JSON.parse(await readFile(localCatalog,'utf8'));if(Array.isArray(data))snapshot=data;}catch(e){if(e.code!=='ENOENT')console.warn('Ignoring unreadable local catalog.');}
      const r=await searchOffers(u.searchParams.get('q'),publicCatalog,u.searchParams.get('mode')==='deals',u.searchParams.get('category')||null,true,snapshot);
      res.writeHead(r.status,Object.fromEntries(r.headers)).end(await r.text());return;
    }
    res.writeHead(404).end();
  }catch{res.writeHead(500,{'content-type':'application/json; charset=utf-8'}).end(JSON.stringify({error:'تعذّر تشغيل البحث.'}));}
}).listen(8787,'127.0.0.1',()=>console.log('Open http://127.0.0.1:8787'));
