const HTML=/*INLINE_HTML*/ null;
const SNAPSHOT=/*INLINE_SNAPSHOT*/ [];
const COUPONS=/*INLINE_COUPONS*/ [];
export const STORES=[
  {name:'incrediDeals',origin:'https://incredideals.ae'},
  {name:'Clik2Buy',origin:'https://clik2buy.com'},
  {name:'SkiTeck',origin:'https://skiteck.com'},
  {name:'Shokz UAE',origin:'https://shokz.ae'},
  {name:'SER Mobile',origin:'https://sermobile.me'},
  {name:'Samsung MDS',origin:'https://mdsmobile.ae'},
  {name:'iSTYLE UAE',origin:'https://istyle.ae'},
  {name:'ECity UAE',origin:'https://ecityuae.ae'},
  {name:'Decathlon UAE',origin:'https://decathlon.ae',category:'sports'},
  {name:'HomeKode',origin:'https://homekode.com',category:'home'},
  {name:'Sunglass Hut UAE',origin:'https://ae.sunglasshut.com',category:'fashion'},
  {name:'Rover Island',origin:'https://www.roverisland.com',category:'beauty'},
  {name:'Edu Fun UAE',origin:'https://ae.edu-fun.com',category:'toys'},
  {name:'Plumotoys',origin:'https://plumotoys.com',category:'toys'},
  {name:'ORRO HOME',origin:'https://www.orrohomedubai.com',category:'appliances'},
  {name:'Triple 3 Electronics',origin:'https://triple3electronics.com',category:'appliances'}
];
const protectedTypes=/\b(gun|firearm|ammo|airsoft|taser|pepper spray|weapon|bullet|rifle|knife|suppressor|fireworks|tactical|spy camera|narcotic|vape|nicotine)\b|مسدس|ذخيرة|بندقية|سلاح|صاعق|مفرقعات|كاميرا تجسس/i;
const accessory=/\b(protector|tempered glass|case|cover|pouch|skin|holder|charger|charging cable|cable|adapter|carplay|mount|wallet|screen guard|lens frame|replacement|(?:mag )?leather back|magsafe back)\b|جراب|كفر|شاحن|لاصق|حامي/i;
const used=/\b(refurbished|renewed|pre-owned|used|open box|preowned)\b|مستعمل|مجدّد|مجدد/i;
const aliases=[[/قلا(?:ية|يه) هوا(?:ئية|ئيه)|اير فراير|إير فراير/gi,'air fryer'],[/ماكينة قهوة|آلة قهوة|الة قهوة/gi,'coffee machine'],[/طبلة خشب(?:ية)?/gi,'wooden drum'],[/ليجو|ليغو/gi,'lego'],[/كوس\s?ركس|كوز\s?ركس/gi,'cosrx'],[/أنوا|انوا/gi,'anua'],[/مجدد|مجدّد/gi,"refurbished"],[/مستعمل/gi,"used"],[/[أإا]يفون|[أإا]ي فون/gi,'iphone'],[/[اأ]ير ?بود[زس]/gi,'airpods'],[/سامسونج|سامسونغ/gi,'samsung'],[/جالاكسي|جالكسي|غالاكسي/gi,'galaxy'],[/شو[كک]ز|شوكز/gi,'shokz'],[/برو ماكس/gi,'pro max'],[/برو/gi,'pro'],[/ماكس/gi,'max'],[/بيسوس|بيزوس/gi,'baseus'],[/كار بلاي/gi,'carplay'],[/جراب|كفر/gi,'case'],[/شاحن/gi,'charger'],[/لاصق|حماية شاشة/gi,'protector'],[/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16)]];
const storagePattern=/(?<![\p{L}\p{N}])(\d+)\s*(gb|tb|جيجا(?:\s*بايت)?|غيغا(?:\s*بايت)?|جيجابايت|تيرا(?:\s*بايت)?)(?![\p{L}\p{N}])/giu;
function normalizeStorage(s){
  return s.replace(storagePattern,(_,n,unit)=>n+(/^(tb|تيرا)/i.test(unit)?'tb':'gb'));
}
const storageTerms=s=>[...normalizeStorage(s).matchAll(/\b\d+(?:gb|tb)\b/gi)].map(x=>x[0].toLowerCase());
const withoutStorage=s=>normalizeStorage(s).replace(/\b\d+(?:gb|tb)\b/gi,' ').replace(/\s+/g,' ').trim();
function matchOption(title,option,context,q){
  const sizes=storageTerms(q), base=withoutStorage(q);
  if(sizes.length){
    const specs=storageTerms(option), offered=new Set(specs.length?specs:storageTerms(title));
    if(!sizes.every(x=>offered.has(x)))return false;
  }
  return !base?sizes.length>0:isMatch(title+' '+context,base);
}
export function normalize(input){
  let s=input.normalize('NFKC').trim().replace(/[\u064b-\u065f\u0670_]/g,'');
  for(const [pattern,value] of aliases)s=s.replace(pattern,value);
  return normalizeStorage(s).replace(/\s+/g,' ').trim();
}
const buyingChecks=[
  [/\b(air fryer|coffee machine|airfryer|microwave|blender|oven)\b/i,'الأجهزة المنزلية',['قارن رقم الموديل والسعة، مش الشكل أو اسم الماركة بس.','راجع الضمان المحلي وتكلفة التوصيل، واتأكد هل تركيب الجهاز أو ملحقاته داخلين في السعر.']],
  [/\b(lego|wooden drum|toy|puzzle|treasure box)\b|لعبة|ألعاب/i,'الألعاب والأطفال',['راجع العمر الموصى به وتحذيرات القطع الصغيرة على العبوة.','قارن رقم الطقم وعدد القطع، وراجع هل البطاريات أو الملحقات بتيجي معاه.']],
  [/\b(cosrx|anua|skincare|serum|cleanser|sunscreen)\b|سيروم|غسول/i,'العناية والجمال',['قارن نفس الحجم ونفس المنتج، العبوة الواحدة غير الباقة.','راجع مكونات المنتج على العبوة والبائع وسياسة إرجاع منتجات العناية المفتوحة.']],
  [/\b(carplay|android auto)\b/i,'محولات CarPlay',['اتأكد إن عربيتك فيها CarPlay سلكي أصلًا لو الجهاز بيحوّله للاسلكي.','راجع توافق موديل العربية وسنتها وسياسة الإرجاع لو الاتصال مش ثابت.']],
  [/\b(iphone|galaxy|smartphone|pixel)\b|هاتف|موبايل/i,'الموبايلات',['قارن نفس الموديل والسعة وحالة الجهاز، مش الاسم المختصر بس.','راجع نسخة الجهاز وتوافق الشريحة والضمان المحلي، ومين البائع الفعلي.']],
  [/\b(airpods|powerbeats|beats fit|headphones|earbuds|shokz|openrun|openfit)\b|سماعات|سماعة/i,'السماعات',['لو الثبات يهمك، شوف مراجعات ناس جرّبوها في الحركة وراجع سياسة إرجاع السماعة بعد فتحها.','قارن البطارية مع تشغيل العزل لو الموديل بيدعمه، مش رقم البطارية مع العلبة بس.']],
  [/\b(tv|oled|qled|television)\b|تلفزيون|تليفزيون/i,'التلفزيونات',['طابق رقم الموديل ومقاس الشاشة.','اتأكد من تكلفة التوصيل والتركيب والضمان قبل ما تقارن السعر.']],
  [/\b(laptop|macbook|thinkpad)\b|لابتوب|لابتب/i,'اللابتوبات',['طابق رقم المعالج والرام والتخزين، حتى لو اسم الجهاز واحد.','راجع لغة الكيبورد، البائع الفعلي، وحالة الجهاز والضمان.']],
  [/\b(ssd|hard drive|portable storage)\b|هارد|قرص تخزين/i,'وحدات التخزين',['قارن نفس السعة ورقم الموديل، وراجع نوع المنفذ والسرعة اللي جهازك يدعمها.','لو هتوصله بموبايل، اتأكد من توافق الكابل ونظام الملفات مع جهازك.']],
  [/\b(chair|sofa|table|bed|furniture)\b|كرسي|كنبة|طاولة|سرير/i,'الأثاث',['قِس مكان القطعة والممر والباب قبل الطلب.','اتأكد هل التوصيل والتركيب مشمولين، وإيه تكلفة الإرجاع لو المقاس ما ناسبكش.']],
  [/\b(shoes|sneakers|boots)\b|حذاء|جزمة|كوتشي/i,'الأحذية',['استخدم جدول المقاس بتاع الماركة وقارن طول القدم بالسنتيمتر.','شوف شروط تبديل المقاس، وهل الشحن والرجوع عليهم رسوم.']],
  [/\b(dumbbell|yoga mat|tennis racket)\b|دمبل|يوجا|مضرب/i,'المعدات الرياضية',['راجع الوزن أو الأبعاد والوحدات المكتوبة في الوصف.','اتأكد السعر للقطعة ولا للطقم وراجع تكلفة الشحن.']]
];
export function productAdvice(q){
  const match=buyingChecks.find(([rule])=>rule.test(q));
  return match?{topic:match[1],tips:match[2]}:null;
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
const couponHosts=new Set(['help.namshi.com','namshi.com','www.namshi.com','www.noon.com','www.amazon.ae','uae.sharafdg.com','www.roverisland.com']);
export function activeCoupons(rows,now=Date.now()){
  return rows.filter(x=>{
    if(!x||typeof x.code!=='string'||!/^[A-Z0-9_-]{3,24}$/.test(x.code)||!['discount','cashback'].includes(x.kind)||
      !['general','first_order','selected','bank'].includes(x.scope)||
      ![x.store,x.headline,x.terms].every(v=>typeof v==='string'&&v.trim()&&v.length<=400))return false;
    let url;try{url=new URL(x.source);}catch{return false;}
    if(url.protocol!=='https:'||!couponHosts.has(url.hostname)||url.username||url.password||url.port)return false;
    const age=now-Date.parse(x.checkedAt);
    return age>=0&&age<48*3600000&&(x.expiresAt===null||Date.parse(x.expiresAt)>now);
  }).sort((a,b)=>(a.kind==='cashback')-(b.kind==='cashback')||a.store.localeCompare(b.store));
}
export const couponResponse=(data=COUPONS)=>out({coupons:activeCoupons(data)});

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
export function variantOffers(product,offer,expectedId,accept=()=>true){
  if(product?.id!==expectedId||typeof product.title!=='string'||product.title!==offer.title||typeof product.available!=='boolean')return null;
  if(!product.available)return [];
  if(!Array.isArray(product.variants))return null;
  return product.variants.filter(v=>v?.available===true&&!product.requires_selling_plan&&!v.requires_selling_plan&&
    Number.isSafeInteger(v.id)&&v.id>0&&variantPrice(v.price)&&typeof v.title==='string'&&!used.test(v.title))
    .map(v=>{
      const url=new URL(offer.url);url.searchParams.set('variant',String(v.id));
      const discount=variantPrice(v.compare_at_price)&&v.compare_at_price>v.price;
      return {...offer,url:url.href,min:v.price/100,max:v.price/100,option:v.title==='Default Title'?'':v.title.slice(0,120),
        ...(discount?{compareAt:v.compare_at_price/100,savings:(v.compare_at_price-v.price)/100,
        percent:Math.floor((v.compare_at_price-v.price)*100/v.compare_at_price)}:{})};
    }).filter(accept).sort((a,b)=>a.min-b.min).slice(0,16);
}
export async function one(store,q,fetcher=fetch,onlyDiscounts=false,detailLimit=3,allVerifiedVariants=false){
  const search=new URL('/search/suggest.json',store.origin);
  const broadQuery=withoutStorage(q)||q;
  const storeQ=store.name==='SER Mobile'&&/^iphone\b/i.test(q)&&!accessory.test(q)?'Apple '+broadQuery:broadQuery;
  search.search=new URLSearchParams({q:storeQ,'resources[type]':'product','resources[limit]':'10','resources[options][unavailable_products]':'hide','resources[options][fields]':'title,product_type,variants.sku'});
  try{
    const [data,cart]=await Promise.all([getJSON(search.href,fetcher),getJSON(new URL('/cart.js',store.origin).href,fetcher)]);
    if(cart.currency!=='AED')return {name:store.name,state:'currency',count:0,offers:[]};
    const items=data?.resources?.results?.products;
    if(!Array.isArray(items))throw Error('missing product list');
    const seen=new Set(),pending=[];
    for(const p of items.slice(0,12)){
      if(p?.available!==true||typeof p.title!=='string'||typeof p.url!=='string'||protectedTypes.test(p.title)||(!used.test(q)&&used.test(p.title))||!isMatch(p.title+' '+(typeof p.vendor==='string'?p.vendor:'')+' '+store.name,broadQuery))continue;
      let link;try{link=new URL(p.url,store.origin);}catch{continue;}
      if(link.origin!==store.origin||!/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?products\/[a-z0-9][a-z0-9-]*\/?$/i.test(link.pathname))continue;
      link.search='';link.hash='';
      if(seen.has(link.href))continue;
      const min=amount(p.price_min??p.price),max=amount(p.price_max??p.price);
      if(!Number.isFinite(min)||!Number.isFinite(max)||max<min)continue;
      seen.add(link.href);pending.push({id:p.id,context:(typeof p.vendor==='string'?p.vendor:'')+' '+store.name,title:p.title.slice(0,210),store:store.name,min,max,url:link.href});
      if(pending.length>=detailLimit)break;
    }
    let verified=0;const unverifiedProducts=[];
    const offers=(await Promise.all(pending.map(async ({id,context,...offer})=>{
      if(!Number.isSafeInteger(id)){unverifiedProducts.push(offer.url);return [];}
      try{
        const endpoint=new URL(offer.url);
        endpoint.pathname=endpoint.pathname.replace(/\/$/,'')+'.js';
        const variants=variantOffers(await getJSON(endpoint.href,fetcher),offer,id,
          storageTerms(q).length?v=>matchOption(v.title,v.option,context,q):undefined);
        if(variants!==null){
          verified++;
          return onlyDiscounts?variants.filter(v=>v.savings>0):allVerifiedVariants?variants:variants.slice(0,1);
        }
      }catch{/* A search suggestion alone is not proof of a buyable price. */}
      unverifiedProducts.push(offer.url);return [];
    }))).flat();
    return {name:store.name,state:unverifiedProducts.length?'partial':'ok',count:offers.length,checkedVariants:verified,matchedProducts:pending.length,unverifiedProducts,offers};
  }catch(e){console.warn('Catalog check',store.name,e.name,String(e.message).slice(0,100));return {name:store.name,state:'unavailable',count:0,offers:[]};}
}
function productKey(link){try{const u=new URL(link);return u.origin+u.pathname.replace(/\/$/,'');}catch{return '';}}
export function matchSnapshot(snapshot,q,onlyDiscounts,category,failedNames,now=Date.now(),failedProducts=[]){
  const cohort=new Set(failedNames), products=new Set(failedProducts.map(productKey).filter(Boolean));
  const origins=new Map(STORES.map(store=>[store.name,store.origin]));
  return snapshot.filter(x=>{
    if(!x||typeof x.title!=='string'||typeof x.url!=='string'||(x.option!==undefined&&typeof x.option!=='string')||
      !Number.isFinite(x.min)||x.min<=0||x.min>=1000000||x.min!==x.max)return false;
    let url;try{url=new URL(x.url);}catch{return false;}
    if(url.origin!==origins.get(x.store)||url.protocol!=='https:'||url.username||url.password||url.hash||
      !/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?products\/[a-z0-9][a-z0-9-]*\/?$/i.test(url.pathname)||
      !/^\?variant=[1-9]\d*$/.test(url.search))return false;
    const age=now-Date.parse(x.checkedAt);
    return age>=0&&age<24*60*60*1000&&(cohort.has(x.store)||products.has(productKey(x.url)))&&(!category||x.category===category)&&
      (!onlyDiscounts||x.savings>0)&&!protectedTypes.test(x.title)&&
      (used.test(q)||!used.test(x.title))&&(storageTerms(q).length
        ?matchOption(x.title,x.option||'',x.store,q):isMatch(x.title+' '+(x.option||''),q));
  }).sort((a,b)=>a.min-b.min).slice(0,30);
}
export async function searchOffers(raw,fetcher=fetch,onlyDiscounts=false,category=null,allowSnapshot=true,snapshot=SNAPSHOT,allVerifiedVariants=false){
  if(typeof raw!=='string'||raw.length>90)return out({error:'اكتب اسم منتج من حرفين إلى ٩٠ حرفًا.'},400);
  const q=normalize(raw);
  if(q.length<2||!words(q).length||q.length>110)return out({error:'اكتب اسم منتج من حرفين على الأقل.'},400);
  if(protectedTypes.test(q))return out({error:'الفئة دي خارج نطاق المتاجر المدعومة.'},400);
  const checkedAt=new Date().toISOString();
  const selected=STORES.filter(s=>!category||(s.category??'electronics')===category);
  if(!selected.length)return out({error:'الفئة دي مش متاحة.'},400);
  const detailLimit=Math.max(1,Math.min(3,Math.floor(48/selected.length)-2));
  const results=await Promise.all(selected.map(s=>one(s,q,fetcher,onlyDiscounts,detailLimit,allVerifiedVariants)));
  const live=results.flatMap(s=>s.offers.map(x=>({...x,priceSource:'live',checkedAt})));
  const sources=results.map(({offers:_,unverifiedProducts:_internal,...s})=>s);
  const fallback=allowSnapshot
    ?matchSnapshot(snapshot,q,onlyDiscounts,category,sources.filter(s=>s.state==='unavailable').map(s=>s.name),Date.now(),results.flatMap(s=>s.unverifiedProducts??[]))
      .map(x=>({...x,priceSource:'snapshot'})):[];
  const dedup=new Map();
  for(const x of [...live,...fallback])if(!dedup.has(x.url))dedup.set(x.url,x);
  const offers=[...dedup.values()].sort((a,b)=>a.min-b.min||a.max-b.max||a.store.localeCompare(b.store));
  return out({checkedAt,onlyDiscounts,outboundQuery:q,sourceMode:fallback.length?(live.length?'mixed':'snapshot'):'live',offers,sources,advice:productAdvice(q)});
}
const MAX_SAVED=40;
const categories=new Set(STORES.map(s=>s.category??'electronics'));
function savedItem(raw){
  if(!raw||typeof raw.query!=='string'||raw.query.length<2||raw.query.length>90||protectedTypes.test(normalize(raw.query)))return null;
  const query=raw.query.trim();if(query.length<2||!words(normalize(query)).length)return null;
  const category=raw.category||'';if(category&&!categories.has(category))return null;
  const onlyDiscounts=raw.onlyDiscounts===true;
  const kind=raw.kind;
  if(kind==='search')return {kind,query,category,onlyDiscounts};
  if(kind!=='offer'||typeof raw.title!=='string'||!raw.title.trim()||raw.title.length>210||
    protectedTypes.test(raw.title)||!Number.isFinite(raw.price)||raw.price<=0||raw.price>=1000000)return null;
  let url;try{url=new URL(raw.url);}catch{return null;}
  const store=STORES.find(x=>x.origin===url.origin);
  if(!store||url.protocol!=='https:'||url.username||url.password||url.hash||
    !/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?products\/[a-z0-9][a-z0-9-]*\/?$/i.test(url.pathname)||
    !/^\?variant=[1-9]\d*$/.test(url.search))return null;
  const option=typeof raw.option==='string'?raw.option.slice(0,120):'';
  return {kind,query,category,onlyDiscounts,title:raw.title,option,price:raw.price,url:url.href,store:store.name};
}
async function requestData(req){
  if(!(req.headers.get('content-type')||'').toLowerCase().startsWith('application/json')||!req.body)return null;
  const reader=req.body.getReader(),decoder=new TextDecoder();let total=0,raw='';
  while(true){
    const {value,done}=await reader.read();if(done)break;
    total+=value.byteLength;if(total>2400){await reader.cancel();return null;}
    raw+=decoder.decode(value,{stream:true});
  }
  try{return JSON.parse(raw+decoder.decode());}catch{return null;}
}
export async function memberRoute(req,db){
  const u=new URL(req.url);
  const user=req.headers.get('oai-authenticated-user-id');
  if(u.pathname==='/api/member/session')return req.method==='GET'?out({signedIn:Boolean(user),enabled:Boolean(db)}):out({error:'غير متاح.'},405);
  if(!db)return out({error:'قائمة العضوية مش متاحة في النسخة دي.'},503);
  if(!user||user.length>240)return out({error:'سجّل الدخول عشان تفتح قائمتك.'},401);
  try{
    if(req.method==='GET'){
      const {results}=await db.prepare('SELECT item_key,item_json,added_at FROM member_saved WHERE owner_id=? ORDER BY added_at DESC,item_key LIMIT 40').bind(user).all();
      return out({items:results.map(row=>({id:row.item_key,addedAt:row.added_at,...JSON.parse(row.item_json)}))});
    }
    if(!['POST','DELETE'].includes(req.method))return out({error:'غير متاح.'},405);
    if(req.headers.get('origin')!==u.origin)return out({error:'افتح القائمة من الموقع نفسه.'},403);
    const data=await requestData(req);
    if(req.method==='DELETE'){
      if(typeof data?.id!=='string'||data.id.length>350)return out({error:'العنصر مش معروف.'},400);
      await db.prepare('DELETE FROM member_saved WHERE owner_id=? AND item_key=?').bind(user,data.id).run();
      return out({ok:true});
    }
    const item=savedItem(data);if(!item)return out({error:'ما قدرناش نحدد العرض أو البحث.'},400);
    const key=item.kind==='offer'?'offer:'+item.url:'search:'+JSON.stringify([normalize(item.query).toLowerCase(),item.category,item.onlyDiscounts]);
    const now=new Date().toISOString();
    const result=await db.prepare('INSERT INTO member_saved (owner_id,item_key,item_json,added_at) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM member_saved WHERE owner_id=? AND item_key=?) OR (SELECT count(*) FROM member_saved WHERE owner_id=?) < ? ON CONFLICT (owner_id,item_key) DO UPDATE SET item_json=excluded.item_json, added_at=excluded.added_at').bind(user,key,JSON.stringify(item),now,user,key,user,MAX_SAVED).run();
    if(!result.meta?.changes)return out({error:'القائمة فيها ٤٠ عنصر. احذف واحد قبل ما تحفظ غيره.'},409);
    return out({ok:true});
  }catch{return out({error:'تعذّر تحميل القائمة. جرّب مرة تانية.'},503);}
}
export default {async fetch(req,env){
  const u=new URL(req.url);
  if(u.pathname==='/api/member/session'||u.pathname==='/api/member/saved')return memberRoute(req,env?.DB);
  if(req.method!=='GET')return out({error:'غير متاح.'},405);
  if(u.pathname==='/api/coupons')return couponResponse();
  if(u.pathname==='/api/search')return searchOffers(u.searchParams.get('q'),fetch,u.searchParams.get('mode')==='deals',u.searchParams.get('category')||null);
  if(u.pathname==='/')return new Response(HTML,{headers:{'content-type':'text/html; charset=utf-8','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}});
  return out({error:'الصفحة غير موجودة.'},404);
}};
