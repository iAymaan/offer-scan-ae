import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
const curl=process.platform==='win32'?'curl.exe':'curl';
export async function publicCatalog(url){
  const {stdout}=await run(curl,['-fsS','--max-time','9','-w','\n%{http_code} %{content_type}','-H','Accept: application/json','--',url],
    {maxBuffer:4_000_000,windowsHide:true});
  const split=stdout.lastIndexOf('\n'), meta=stdout.slice(split+1).match(/^(\d{3}) (.*)$/);
  if(!meta||meta[1]!=='200'||!/(?:json|javascript)/i.test(meta[2]))throw Error('Unexpected storefront response');
  return new Response(stdout.slice(0,split),{headers:{'content-type':meta[2]}});
}
