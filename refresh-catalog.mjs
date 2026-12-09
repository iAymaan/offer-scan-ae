import {publicCatalog} from './public-catalog.mjs';
import {readFile,rename,writeFile} from 'node:fs/promises';
import {searchOffers} from './worker.mjs';
const examples=[
 ['Baseus CarPlay','electronics'],['iPhone 17','electronics'],['iPhone 18 Pro','electronics'],
 ['AirPods Pro 3','electronics'],['Powerbeats Pro 2','electronics'],['Galaxy S25 Ultra','electronics'],
 ['Shokz OpenRun Pro 2','electronics'],['yoga mat','sports'],['dumbbell','sports'],
 ['tennis racket','sports'],['coffee table','home'],['chair','home'],['ray ban','fashion'],
 ['COSRX','beauty'],['Anua Heartleaf','beauty'],['Beauty of Joseon','beauty'],
 ['wooden drum','toys'],['wooden','toys'],['painting kit','toys'],
 ['air fryer','appliances'],['coffee machine','appliances'],['microwave','appliances']
];
const rows=new Map(), sourceChecks=new Map();
const previous=JSON.parse(await readFile('catalog.json','utf8').catch(e=>{if(e.code==='ENOENT')return '[]';throw e;}));
const selectedCategory=process.argv[2];
const selected=examples.filter(([,category])=>!selectedCategory||category===selectedCategory);
if(!selected.length)throw Error("Unknown catalog category");
async function collect(q,category){
 const data=await (await searchOffers(q,publicCatalog,false,category,false,[],true)).json();
 for(const x of data.sources){const states=sourceChecks.get(x.name)??new Set();states.add(x.state);sourceChecks.set(x.name,states);}
 const confirmed=data.offers.filter(x=>new URL(x.url).searchParams.has('variant')&&x.min===x.max);
 for(const {priceSource,...x} of confirmed)rows.set(x.url,{...x,category});
 console.log(q,confirmed.length);
}
for(let n=0;n<selected.length;n+=2)await Promise.all(selected.slice(n,n+2).map(p=>collect(...p)));
if(rows.size<(selectedCategory?1:4)){console.error('Insufficient verified listings; leaving previous catalog unchanged.');process.exitCode=1}
else {
 let retained=0;
 for(const row of previous){
   const age=Date.now()-Date.parse(row.checkedAt), states=sourceChecks.get(row.store);
   const untouched=selectedCategory&&row.category!==selectedCategory;
   const sourceDidNotReply=states?.size===1&&states.has('unavailable');
   if((untouched||sourceDidNotReply)&&age>=0&&age<24*3600000&&!rows.has(row.url)){rows.set(row.url,row);retained++;}
 }
 console.log('Recent untouched records retained:',retained);
 await writeFile('catalog.new.json',JSON.stringify([...rows.values()])+'\n');
 await rename('catalog.new.json','catalog.json');
 console.log('Verified listings:',rows.size);
}
