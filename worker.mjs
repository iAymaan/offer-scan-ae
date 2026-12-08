const HTML=/*INLINE_HTML*/ null;
export const STORES=[
  {name:'incrediDeals',origin:'https://incredideals.ae'},
  {name:'Clik2Buy',origin:'https://clik2buy.com'},
  {name:'SkiTeck',origin:'https://skiteck.com'},
  {name:'Shokz UAE',origin:'https://shokz.ae'},
  {name:'SER Mobile',origin:'https://sermobile.me'},
  {name:'Samsung MDS',origin:'https://mdsmobile.ae'},
  {name:'Decathlon UAE',origin:'https://decathlon.ae',category:'sports'},
  {name:'HomeKode',origin:'https://homekode.com',category:'home'},
  {name:'Sunglass Hut UAE',origin:'https://ae.sunglasshut.com',category:'fashion'}
];
const protectedTypes=/\b(gun|firearm|ammo|airsoft|taser|pepper spray|weapon|bullet|rifle|knife|suppressor|fireworks|tactical|spy camera|narcotic|vape|nicotine)\b|مسدس|ذخيرة|بندقية|سلاح|صاعق|مفرقعات|كاميرا تجسس/i;
const accessory=/\b(protector|tempered glass|case|cover|pouch|skin|holder|charger|charging cable|cable|adapter|carplay|mount|wallet|screen guard|lens frame|replacement)\b|جراب|كفر|شاحن|لاصق|حامي/i;
const used=/\b(refurbished|renewed|pre-owned|used|open box|preowned)\b|مستعمل|مجدّد|مجدد/i;
const aliases=[[/مجدد|مجدّد/gi,"refurbished"],[/مستعمل/gi,"used"],[/[أإا]يفون|[أإا]ي فون/gi,'iphone'],[/[اأ]ير ?بود[زس]/gi,'airpods'],[/سامسونج|سامسونغ/gi,'samsung'],[/جالاكسي|جالكسي|غالاكسي/gi,'galaxy'],[/شو[كک]ز|شوكز/gi,'shokz'],[/برو ماكس/gi,'pro max'],[/برو/gi,'pro'],[/ماكس/gi,'max'],[/بيسوس|بيزوس/gi,'baseus'],[/كار بلاي/gi,'carplay'],[/جراب|كفر/gi,'case'],[/شاحن/gi,'charger'],[/لاصق|حماية شاشة/gi,'protector'],[/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16)]];
export function normalize(input){
  let s=input.normalize('NFKC').trim().replace(/[\u064b-\u065f\u0670_]/g,'');
  for(const [pattern,value] of aliases)s=s.replace(pattern,value);
  return s.replace(/\s+/g,' ').trim();
}
const words=s=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[];
export function isMatch(title,query){
  const w=words(query), t=words(title), key=new Set(t);
  const terms=w.filter((v,i)=>w.indexOf(v)===i&&!['the','in','من','في','جديد'].includes(v));
  if(!terms.length||!terms.every(v=>key.has(v)))return false;
  if(/\b(iphone|airpods|galaxy|openrun|openfit)\b/i.test(query)&&!accessory.test(query)&&accessory.test(title))return false;
  const model=query.match(/\biphone\s+(\d+)(?:\s+(pro max|pro|plus|mini|air|e)\b)?/i);
  if(model&&!accessory.test(query)){
    const known=title.match(/\biphone\s+(\d+)(?:\s+(pro max|pro|plus|mini|air|e)\b)?/i);
    if(!known||known[1]!==model[1]||(known[2]||'').toLowerCase()!==(model[2]||'').toLowerCase())return false;
  }
  return true;
}
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
function out(data,status=200){return new Response(JSON.stringify(data),{status,headers});}
async function getJSON(url,fetcher){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8500);
  try{
    const r=await fetcher(url,{headers:{accept:'application/json'},signal:controller.signal,redirect:'manual'});
    if(r.redirected||(r.url&&new URL(r.url).origin!==new URL(url).origin))throw Error('unexpected redirect');
    if(!r.ok)throw Error('HTTP '+r.status);
    const type=r.headers.get('content-type')??'';
    if(!/(?:json|javascript)/i.test(type))throw Error('unsupported content type '+type.slice(0,55));
    return await r.json();
  }finally{clearTimeout(timer);}
}
function amount(v){
  if(typeof v!=='number'&&(typeof v!=='string'||!/^\d+(\.\d{1,2})?$/.test(v)))return NaN;
  const p=Number(v);return p>0&&p<1000000?p:NaN;
}
function variantPrice(value){
  return Number.isSafeInteger(value)&&value>0&&value<100000000;
}
export function variantOffers(product,offer,expectedId){
  if(product?.id!==expectedId||typeof product.title!=='string'||product.title!==offer.title||
     product.available!==true||!Array.isArray(product.variants))return null;
  return product.variants.filter(v=>v?.available===true&&!product.requires_selling_plan&&!v.requires_selling_plan&&
    Number.isSafeInteger(v.id)&&v.id>0&&variantPrice(v.price)&&typeof v.title==='string'&&!used.test(v.title))
    .map(v=>{
      const url=new URL(offer.url);url.searchParams.set('variant',String(v.id));
      const discount=variantPrice(v.compare_at_price)&&v.compare_at_price>v.price;
      return {...offer,url:url.href,min:v.price/100,max:v.price/100,option:v.title==='Default Title'?'':v.title.slice(0,120),
        ...(discount?{compareAt:v.compare_at_price/100,savings:(v.compare_at_price-v.price)/100,
        percent:Math.floor((v.compare_at_price-v.price)*100/v.compare_at_price)}:{})};
    }).sort((a,b)=>a.min-b.min).slice(0,16);
}
export async function one(store,q,fetcher=fetch,onlyDiscounts=false){
  const search=new URL('/search/suggest.json',store.origin);
  const storeQ=store.name==='SER Mobile'&&/^iphone\b/i.test(q)&&!accessory.test(q)?'Apple '+q:q;
  search.search=new URLSearchParams({q:storeQ,'resources[type]':'product','resources[limit]':'10','resources[options][unavailable_products]':'hide','resources[options][fields]':'title,product_type,variants.sku'});
  try{
    const [data,cart]=await Promise.all([getJSON(search.href,fetcher),getJSON(new URL('/cart.js',store.origin).href,fetcher)]);
    if(cart.currency!=='AED')return {name:store.name,state:'currency',count:0,offers:[]};
    const items=data?.resources?.results?.products;
    if(!Array.isArray(items))throw Error('missing product list');
    const seen=new Set(),pending=[];
    for(const p of items.slice(0,12)){
      if(p?.available!==true||typeof p.title!=='string'||typeof p.url!=='string'||protectedTypes.test(p.title)||(!used.test(q)&&used.test(p.title))||!isMatch(p.title+' '+(typeof p.vendor==='string'?p.vendor:'')+' '+store.name,q))continue;
      let link;try{link=new URL(p.url,store.origin);}catch{continue;}
      if(link.origin!==store.origin||!/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?products\/[a-z0-9][a-z0-9-]*\/?$/i.test(link.pathname))continue;
      link.search='';link.hash='';
      if(seen.has(link.href))continue;
      const min=amount(p.price_min??p.price),max=amount(p.price_max??p.price);
      if(!Number.isFinite(min)||!Number.isFinite(max)||max<min)continue;
      seen.add(link.href);pending.push({id:p.id, title:p.title.slice(0,210),store:store.name,min,max,url:link.href});
      if(pending.length>=4)break;
    }
    let verified=0;
    const offers=(await Promise.all(pending.map(async ({id,...offer})=>{
      if(!Number.isSafeInteger(id))return onlyDiscounts?[]:[offer];
      try{
        const endpoint=new URL(offer.url);
        endpoint.pathname=endpoint.pathname.replace(/\/$/,'')+'.js';
        const variants=variantOffers(await getJSON(endpoint.href,fetcher),offer,id);
        if(variants!==null){verified++;return onlyDiscounts?variants.filter(v=>v.savings>0):variants.slice(0,1);}
      }catch{/* Search still works; unavailable detail never creates a discount claim. */}
      return onlyDiscounts?[]:[offer];
    }))).flat();
    return {name:store.name,state:'ok',count:offers.length,checkedVariants:verified,matchedProducts:pending.length,offers};
  }catch(e){console.warn('Catalog check',store.name,e.name,String(e.message).slice(0,100));return {name:store.name,state:'unavailable',count:0,offers:[]};}
}
export async function searchOffers(raw,fetcher=fetch,onlyDiscounts=false,category=null){
  if(typeof raw!=='string'||raw.length>90)return out({error:'اكتب اسم منتج من حرفين إلى ٩٠ حرفًا.'},400);
  const q=normalize(raw);
  if(q.length<2||!words(q).length||q.length>110)return out({error:'اكتب اسم منتج من حرفين على الأقل.'},400);
  if(protectedTypes.test(q))return out({error:'الفئة دي خارج نطاق المتاجر المدعومة.'},400);
  const checkedAt=new Date().toISOString();
  const selected=STORES.filter(s=>!category||(s.category??'electronics')===category);
  if(!selected.length)return out({error:'الفئة دي مش متاحة.'},400);
  const results=await Promise.all(selected.map(s=>one(s,q,fetcher,onlyDiscounts)));
  const offers=results.flatMap(s=>s.offers).sort((a,b)=>a.min-b.min||a.max-b.max||a.store.localeCompare(b.store));
  return out({checkedAt,onlyDiscounts,offers,sources:results.map(({offers:_,...s})=>s)});
}
export default {async fetch(req){
  const u=new URL(req.url);
  if(req.method!=='GET')return out({error:'غير متاح.'},405);
  if(u.pathname==='/api/search')return searchOffers(u.searchParams.get('q'),fetch,u.searchParams.get('mode')==='deals',u.searchParams.get('category')||null);
  if(u.pathname==='/')return new Response(HTML,{headers:{'content-type':'text/html; charset=utf-8','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}});
  return out({error:'الصفحة غير موجودة.'},404);
}};
