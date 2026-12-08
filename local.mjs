import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {searchOffers} from './worker.mjs';
const html=await readFile(new URL('./index.html',import.meta.url));
const run=promisify(execFile);
const curl=process.platform==='win32'?'curl.exe':'curl';
async function publicCatalog(url){
  const {stdout}=await run(curl,['-fsS','--max-time','9','-H','Accept: application/json','--',url],
    {maxBuffer:4_000_000,windowsHide:true});
  return new Response(stdout,{headers:{'content-type':'application/json'}});
}
http.createServer(async(req,res)=>{
  try{
    if(req.method!=='GET'){res.writeHead(405).end();return;}
    const u=new URL(req.url,'http://127.0.0.1:8787');
    if(u.pathname==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end(html);return;}
    if(u.pathname==='/api/search'){
      const r=await searchOffers(u.searchParams.get('q'),publicCatalog,u.searchParams.get('mode')==='deals',u.searchParams.get('category')||null);
      res.writeHead(r.status,Object.fromEntries(r.headers)).end(await r.text());return;
    }
    res.writeHead(404).end();
  }catch{res.writeHead(500,{'content-type':'application/json; charset=utf-8'}).end(JSON.stringify({error:'تعذّر تشغيل البحث.'}));}
}).listen(8787,'127.0.0.1',()=>console.log('Open http://127.0.0.1:8787'));
