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
  assert.equal((await read(title,{detailFails:true})).offers[0].compareAt,undefined);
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
