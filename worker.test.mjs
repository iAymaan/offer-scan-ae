import {test} from 'node:test';
import assert from 'node:assert/strict';
import {searchOffers,STORES,variantOffers} from './worker.mjs';
const shop=STORES[0];
const title='Shokz OpenRun Pro 2';
const listing={id:42,title,available:true,url:'/products/shokz-openrun-pro-2',price_min:'559.00',price_max:'799.00'};
const variants=[
  {id:1,title:'Black',available:true,price:55900,compare_at_price:69900},
  {id:2,title:'Orange',available:true,price:74900,compare_at_price:79900},
  {id:3,title:'Mini',available:false,price:39900,compare_at_price:89900},
  {id:4,title:'Blue',available:true,price:70000,compare_at_price:70000},
  {id:5,title:'Subscription',available:true,requires_selling_plan:true,price:10000,compare_at_price:20000}
];
function mock({currency='AED',detailFails=false,productId=42}={}){
  return async address=>{
    const url=new URL(address);
    const json=(d)=>Response.json(d);
    if(url.pathname==='/cart.js')return json({currency});
    if(url.pathname==='/search/suggest.json')return json({resources:{results:{products:url.origin===shop.origin?[listing]:[]}}});
    if(url.origin===shop.origin&&url.pathname==='/products/shokz-openrun-pro-2.js'){
      return detailFails?new Response(null,{status:404}):json({id:productId,title,available:true,variants});
    }
    throw new Error('unexpected request '+address);
  };
}
const read=async(q,opts,mode)=>(await searchOffers(q,mock(opts),mode)).json();
test('search only lists the cheapest buyable option, not the out-of-stock price',async()=>{
  const d=await read(title); assert.deepEqual(d.offers.map(x=>[x.min,x.compareAt,x.savings,x.percent,x.option]),[[559,699,140,20,'Black']]);
});
test('discount-only mode compares each available variant against its own reference',async()=>{
  const d=await read(title,{},true);assert.deepEqual(d.offers.map(x=>[x.min,x.compareAt,x.url]),[
    [559,699,shop.origin+listing.url+'?variant=1'],[749,799,shop.origin+listing.url+'?variant=2']]);
});
test('currency and missing or mismatched variant details cannot produce a discount',async()=>{
  for(const o of [{currency:'USD'},{detailFails:true},{productId:43}])assert.equal((await read(title,o,true)).offers.length,0);
  assert.equal((await read(title,{detailFails:true})).offers.length,0);
});
test('numeric strings and mismatched product names are not evidence',()=>{
  assert.equal(variantOffers({id:42,title:'Other',available:true,variants}, {title,url:shop.origin+listing.url},42),null);
  assert.equal(variantOffers({id:42,title,available:true,variants:[{...variants[0],compare_at_price:'69900'}]}, {title,url:shop.origin+listing.url},42)[0].savings,undefined);
});
test('use portable manual redirect mode and never follow retailer redirects',async()=>{
  let requests=0;
  const r=await searchOffers(title, async (url,init)=>{
    assert.equal(init.redirect,'manual');
    requests++;
    return new Response(null,{status:302,headers:{location:'https://example.org/'}});
  },true,'sports');
  assert.equal(requests,2);
  const d=await r.json();
  assert.equal(d.offers.length,0);
  assert.equal(d.sources[0].name,'Decathlon UAE');
  assert.equal(d.sources[0].state,'unavailable');
});
test('fallback expires, respects category and source status and exact model',async()=>{
  const {matchSnapshot}=await import('./worker.mjs');
  const now=Date.UTC(2026,11,8,19);
  const listing={title:'Apple iPhone 17 Pro',store:'SER Mobile',category:'electronics',checkedAt:new Date(now-1000).toISOString(),min:4200,max:4200,savings:50,url:'https://sermobile.me/products/iphone?variant=1'};
  const old={...listing,checkedAt:new Date(now-2*86400000).toISOString()};
  assert.deepEqual(matchSnapshot([old,listing],'iPhone 17 Pro',true,'electronics',['SER Mobile'],now),[listing]);
  assert.equal(matchSnapshot([old,listing],'iPhone 17',false,null,['SER Mobile'],now).length,0);
  assert.equal(matchSnapshot([listing],'iPhone 17 Pro',false,null,[],now).length,0);
  assert.equal(matchSnapshot([listing],'iPhone 17 Pro',false,'sports',['SER Mobile'],now).length,0);
});

test('mix current verified offers with recent prices only from unavailable stores',async()=>{
  const missing=STORES[1], wrongCurrency=STORES[2];
  const row=(store,min)=>({title,store:store.name,category:'electronics',checkedAt:new Date(Date.now()-1000).toISOString(),min,max:min,url:store.origin+'/products/shokz?variant=1'});
  const fetcher=async(address,init)=>{
    const url=new URL(address);
    if(url.origin===missing.origin)return new Response(null,{status:503});
    if(url.origin===wrongCurrency.origin&&url.pathname==='/cart.js')return Response.json({currency:'USD'});
    return mock()(address,init);
  };
  const response=await searchOffers(title,fetcher,false,'electronics',true,[row(missing,499),row(wrongCurrency,200),row(shop,150)]);
  const result=await response.json();
  assert.equal(result.sourceMode,'mixed');
  assert.deepEqual(result.offers.map(x=>[x.min,x.priceSource]),[[499,'snapshot'],[559,'live']]);
});

test('coupons reject stale, expired, future and untrusted rows without changing eligibility',async()=>{
 const {activeCoupons}=await import('./worker.mjs');
 const now=Date.UTC(2026,11,9,4), checkedAt=new Date(now-3600000).toISOString();
 const row={code:'FIRST',store:'Namshi UAE',headline:'20% off',terms:'App only',kind:'discount',scope:'first_order',source:'https://help.namshi.com/terms',checkedAt,expiresAt:null};
 assert.deepEqual(activeCoupons([row,{...row,code:'STALE',checkedAt:new Date(now-49*3600000).toISOString()},{...row,code:'EXPIRED',expiresAt:new Date(now).toISOString()},{...row,code:'FUTURE',checkedAt:new Date(now+1).toISOString()},{...row,code:'FAKE',source:'https://help.namshi.com.evil.example/terms'},{...row,code:'BAD',kind:'unknown'}],now),[row]);
});

test('advice stays product-specific, supports Arabic and avoids specs for unknown products',async()=>{
 const {productAdvice,normalize}=await import('./worker.mjs');
 assert.equal(productAdvice(normalize('ايفون ١٨ برو')).topic,'الموبايلات');
 assert.equal(productAdvice(normalize('Baseus CarPlay for iPhone')).topic,'محولات CarPlay');
 assert.equal(productAdvice(normalize('Powerbeats Pro 2')).topic,'السماعات');
 assert.equal(productAdvice(normalize('surprise box')),null);
 const data=await read('iPhone 18 Pro');
 assert.equal(data.offers.length,0);
 assert.equal(data.advice.topic,'الموبايلات');
});

test('beauty searches recognize Arabic aliases and request only the beauty merchant',async()=>{
 const {normalize}=await import('./worker.mjs');
 assert.equal(normalize('كوسركس'),'cosrx');
 const hosts=new Set();
 const data=await (await searchOffers('كوسركس',async address=>{
  const u=new URL(address);hosts.add(u.origin);
  return Response.json(u.pathname==='/cart.js'?{currency:'AED'}:{resources:{results:{products:[]}}});
 },false,'beauty')).json();
 assert.deepEqual([...hosts],['https://www.roverisland.com']);
 assert.equal(data.advice.topic,'العناية والجمال');
});

test('Arabic toy and appliance searches stay in the selected catalog',async()=>{
 const {normalize}=await import('./worker.mjs');
 assert.equal(normalize('قلاية هوائية'),'air fryer');
 assert.equal(normalize('طبلة خشبية'),'wooden drum');
 const tested=[];
 const data=await (await searchOffers('قلاية هوائية',async address=>{
   const u=new URL(address);tested.push(u.origin);
   return Response.json(u.pathname==='/cart.js'?{currency:'AED'}:{resources:{results:{products:[]}}});
 },false,'appliances')).json();
 assert.deepEqual([...new Set(tested)],['https://www.orrohomedubai.com','https://triple3electronics.com']);
 assert.equal(data.advice.topic,'الأجهزة المنزلية');
});

test('recent fallback can fill unresolved product details but not confirmed sold-out options',async()=>{
 const row={store:shop.name,title,url:shop.origin+listing.url+'?variant=1',category:'electronics',min:559,max:559,checkedAt:new Date(Date.now()-1000).toISOString()};
 const degraded=await (await searchOffers(title,mock({detailFails:true}),false,'electronics',true,[row])).json();
 assert.equal(degraded.sourceMode,'snapshot');
 assert.equal(degraded.sources[0].state,'partial');
 const unavailable=async(address,init)=>new URL(address).pathname.endsWith('.js')&&!new URL(address).pathname.includes('cart')
   ? Response.json({id:42,title,available:false}):mock()(address,init);
 const soldOut=await (await searchOffers(title,unavailable,false,'electronics',true,[row])).json();
 assert.equal(soldOut.offers.length,0);
 assert.equal(soldOut.sources[0].state,'ok');
});

test('scheduled refresh can gather confirmed options in one pass',async()=>{
 const data=await (await searchOffers(title,mock(),false,'electronics',false,[],true)).json();
 assert.deepEqual(data.offers.map(x=>x.min),[559,700,749]);
});

test('storage on a verified variant controls Arabic and English capacity searches',async()=>{
 const {one,normalize}=await import('./worker.mjs');
 const title='Apple iPhone 18 Pro 512GB';
 const detail={id:42,title,available:true,variants:[
   {id:7,title:'512 GB / Silver',available:true,price:510000},
   {id:8,title:'256 GB / Burgundy',available:true,price:539000},
 ]};
 let query;
 const fetcher=async(address)=>{
   const u=new URL(address);
   if(u.pathname==='/cart.js')return Response.json({currency:'AED'});
   if(u.pathname.includes('suggest')){query=u.searchParams.get('q');return Response.json({resources:{results:{products:[{id:42,title,url:'/products/iphone',available:true,price:'5100.00'}]}}});}
   return Response.json(detail);
 };
 for(const input of ['iphone 18 pro 256GB','ايفون ١٨ برو ٢٥٦ جيجابايت','iPhone 18 Pro 256 GB']){
   const result=await one(shop,normalize(input),fetcher);
   assert.equal(query.toLowerCase(),'iphone 18 pro');
   assert.deepEqual(result.offers.map(v=>v.min),[5390]);
 }
 assert.equal((await one(shop,normalize('iphone 18 pro 1 تيرا'),fetcher)).offers.length,0);
});

test('snapshot storage cannot fall back to a cheaper wrong variant or model',async()=>{
 const {matchSnapshot,normalize}=await import('./worker.mjs');
 const now=Date.now();
 const row={store:shop.name,title:'Apple iPhone 18 Pro 256 GB',option:'512GB',url:shop.origin+'/products/iphone?variant=1',min:5000,max:5000,checkedAt:new Date(now-1000).toISOString()};
 const match={...row,option:'256 GB / Burgundy',url:shop.origin+'/products/iphone?variant=2',min:5390,max:5390};
 assert.deepEqual(matchSnapshot([row,match],normalize('ايفون ١٨ برو ٢٥٦ جيجا'),false,null,[shop.name],now),[match]);
 assert.equal(matchSnapshot([match],normalize('iphone 18 256gb'),false,null,[shop.name],now).length,0);
});

test('local saved offers only accept a verified storefront and exact product variant link',async()=>{
 const {matchSnapshot}=await import('./worker.mjs');
 const now=Date.now(), row={store:shop.name,title,min:559,max:559,url:shop.origin+listing.url+'?variant=1',checkedAt:new Date(now-1000).toISOString()};
 const rows=[row,{...row,url:shop.origin+'/cart?variant=1'},{...row,url:'https://example.org/products/offer?variant=1'},{...row,url:row.url+'&anything=1'},{...row,min:1}];
 assert.deepEqual(matchSnapshot(rows,title,false,null,[shop.name],now),[row]);
});

test('recognized UAE electronics storefronts contribute exact AED options within the request budget',async()=>{
 const title='Apple iPhone 17 256GB';
 const retailers=new Map([['https://istyle.ae',379901],['https://ecityuae.ae',379900]]);
 let requests=0;
 const response=await searchOffers('ايفون ١٧ ٢٥٦ جيجا',async(address)=>{
  requests++;const u=new URL(address),price=retailers.get(u.origin);
  if(u.pathname==='/cart.js')return Response.json({currency:'AED'});
  if(u.pathname.includes('suggest'))return Response.json({resources:{results:{products:price?[{id:42,title,url:'/products/iphone-17',available:true,price:'3799.00'}]:[]}}});
  return Response.json({id:42,title,available:true,variants:[{id:1,title:'White',available:true,price}]});
 });
 const result=await response.json();
 assert.ok(requests<=48);
 assert.equal(result.outboundQuery,'iphone 17 256gb');
 assert.deepEqual(result.offers.map(x=>[x.store,x.min]),[['ECity UAE',3799],['iSTYLE UAE',3799.01]]);
 assert.ok(result.offers.every(x=>x.priceSource==='live'&&new URL(x.url).searchParams.has('variant')));
});

test('guest search remains available while member mutations require verified identity and same origin',async()=>{
 const {memberRoute}=await import('./worker.mjs');
 const root='https://offer.example',saved=root+'/api/member/saved';
 const disabled=await memberRoute(new Request(root+'/api/member/session'),undefined);
 assert.deepEqual(await disabled.json(),{signedIn:false,enabled:false});
 assert.equal((await memberRoute(new Request(saved),{})).status,401);
 const request=(origin)=>new Request(saved,{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'member-a'},body:'{}'});
 assert.equal((await memberRoute(request('https://elsewhere.example'),{})).status,403);
 assert.equal((await memberRoute(request(root),{})).status,400);
});

test('member queries and exact offer references are private, editable and limited',async t=>{
 let DatabaseSync;
 try{({DatabaseSync}=await import('node:sqlite'));}catch{t.skip('SQLite integration checks use Node 22.13 or newer');return;}
 const {readFile}=await import('node:fs/promises');
 const {memberRoute}=await import('./worker.mjs');
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec(await readFile(new URL('./drizzle/0000_members_saved.sql',import.meta.url),'utf8'));
 const db={prepare(sql){const stmt=sqlite.prepare(sql);return {bind(...args){return {all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:stmt.run(...args).changes}})};}};}};
 const root='https://offer.example',saved=root+'/api/member/saved';
 const req=(who,method,data)=>memberRoute(new Request(saved,{method,headers:{origin:root,'content-type':'application/json','oai-authenticated-user-id':who},...(data?{body:JSON.stringify(data)}:{})}),db);
 const search={kind:'search',query:'iphone 17 256gb',category:'electronics'};
 const offer={...search,kind:'offer',title:'iPhone 17 256 GB',price:3799,url:'https://ecityuae.ae/products/iphone?variant=1'};
 assert.equal((await req('a','POST',search)).status,200);
 assert.equal((await req('a','POST',offer)).status,200);
 assert.equal((await req('a','POST',{...offer,url:'https://example.org/products/iphone?variant=1'})).status,400);
 let items=(await (await req('a','GET')).json()).items;
 assert.deepEqual(items.map(x=>x.kind).sort(),['offer','search']);
 assert.deepEqual((await (await req('b','GET')).json()).items,[]);
 await req('b','DELETE',{id:items[0].id});
 assert.equal((await (await req('a','GET')).json()).items.length,2);
 await req('a','DELETE',{id:items[0].id});
 assert.equal((await (await req('a','GET')).json()).items.length,1);
 for(let i=0;i<39;i++)assert.equal((await req('a','POST',{...search,query:'camera '+i})).status,200);
 assert.equal((await req('a','POST',{...search,query:'new camera'})).status,409);
 sqlite.close();
});

test('coupon filters combine bilingual store and code matching with offer type',async()=>{
 const page=await (await import('node:fs/promises')).readFile(new URL('./index.html',import.meta.url),'utf8');
 const fn=names=>names.map(n=>page.match(new RegExp('function '+n+'\\([^\\n]*\\)(?:\\{[^\\n]*\\}\\n|\\{[\\s\\S]*?\\n\\})'))?.[0]).join('\n');
 const context=(await import('node:vm')).createContext({});
 const filter=(await import('node:vm')).runInContext(fn(['latinDigits','filterCoupons'])+'\nfilterCoupons',context);
 const offers=[
  {store:'نون الإمارات',code:'HOME250',kind:'cashback'},
  {store:'نون الإمارات',code:'LAPTOPS200',kind:'discount'},
  {store:'Namshi UAE',code:'FIRST',kind:'discount'}
 ];
 const ids=(q,k)=>Array.from(filter(offers,q,k),x=>x.code);
 assert.deepEqual(ids('',''),['HOME250','LAPTOPS200','FIRST']);
 assert.deepEqual(ids('noon','cashback'),['HOME250']);
 assert.deepEqual(ids('نون laptops٢٠٠','discount'),['LAPTOPS200']);
 assert.deepEqual(ids('نمشي first','discount'),['FIRST']);
 assert.deepEqual(ids('noon','discount'),['LAPTOPS200']);
 assert.deepEqual(ids('noon laptops200','cashback'),[]);
 assert.deepEqual(ids('<script>',''),[]);
 assert.match(page,/<label for="coupon-query">/);
 assert.match(page,/<label for="coupon-kind">/);
});

test('current price filter keeps checked snapshots by default, filters without refetch and explains an empty live subset', async()=>{
 const {readFile}=await import('node:fs/promises');
 const vm=await import('node:vm');
 const html=await readFile('index.html','utf8');
 const body=html.slice(html.indexOf('let lastResult=null;'),html.indexOf('async function search(){'));
 const make=(tag,text='',cl='')=>({tag,text,cl,hidden:false,children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},addEventListener(_,fn){this.change=fn}});
 const ids=['source-filter','current-prices-only','search-actions','price-note','search-recovery'];
 const els=Object.fromEntries(ids.map(id=>[id,make('div')]));
 const results=make('div'),status={}, sourceList=make('ul'),saveSearch=make('button'),go={disabled:false};
 const req={query:'iPhone 17 256GB',category:'electronics',onlyDiscounts:false};
 const ctx={el:id=>els[id],marketLinks:()=>[],renderAdvice:()=>{},node:make,money:make,results,status,sourceList,saveSearch,go,q:{value:req.query},Intl,aed:new Intl.NumberFormat('en-AE'),canSave:false,lastSearch:null};
 const render=vm.runInNewContext(body+'\nrender',ctx);
 const common={checkedAt:'2026-12-12T03:00:00Z',store:'Example UAE',max:2,min:2};
 const live={...common,title:'Current price',priceSource:'live'};
 const snapshot={...common,title:'Earlier price',priceSource:'snapshot'};
 render({offers:[snapshot,live],sources:[{name:'Example UAE',state:'ok',count:1}],sourceMode:'mixed',checkedAt:common.checkedAt},req);
 assert.equal(els['source-filter'].hidden,false);
 assert.equal(results.children.length,2);
 els['current-prices-only'].checked=true;els['current-prices-only'].change();
 assert.equal(results.children.length,1);
 assert.ok(results.children[0].children.some(x=>x.text==='Current price'));
 assert.match(status.textContent,/1 عرض/);
 render({offers:[snapshot],sources:[{name:'Example UAE',state:'unavailable',count:0}],sourceMode:'snapshot',checkedAt:common.checkedAt},req);
 assert.equal(results.children.length,0);
 assert.equal(els['source-filter'].hidden,false);
 assert.match(status.textContent,/شيل الفلتر/);
 els['current-prices-only'].checked=false;els['current-prices-only'].change();
 assert.equal(results.children.length,1);
 assert.equal(ctx.lastSearch,req);
 assert.match(html,/id="current-prices-only"/);
});
