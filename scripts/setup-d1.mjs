import {writeFileSync} from 'node:fs';
const account=process.env.CLOUDFLARE_ACCOUNT_ID;
const token=process.env.CLOUDFLARE_API_TOKEN;
if(!account||!token)throw new Error('Missing Cloudflare configuration');
const name='fitrooted-members';
async function api(path,body){
 const r=await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/d1/database${path}`,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});
 const d=await r.json();if(!r.ok||!d.success)throw new Error(`D1 request failed: HTTP ${r.status}; codes ${d.errors?.map(e=>e.code).join(',')}`);return d.result;
}
const all=await api('?per_page=100');
const matches=all.filter(db=>db.name===name);
if(matches.length>1)throw new Error('Ambiguous FitRooted database');
const db=matches[0]||await api('',{name});
if(db.name!==name||!/^[a-f0-9-]{36}$/i.test(db.uuid))throw new Error('Unexpected database identity');
writeFileSync('.d1-setup.json',JSON.stringify({name:'fitrooted-d1-setup',compatibility_date:'2026-09-06',d1_databases:[{binding:'DB',database_name:name,database_id:db.uuid,migrations_dir:'migrations'}]},null,2));
console.log('FITROOTED_DATABASE_ID='+db.uuid);
