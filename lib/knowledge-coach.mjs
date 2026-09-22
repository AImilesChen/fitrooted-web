import {publicSearch} from './content-gate.mjs';

export function coachAudience(member,caps={}){
 if(!member)return caps.google===false?'guest-unavailable':'guest';
 if(!member.onboarded)return 'setup';
 if(member.entitlement?.active)return 'member';
 return 'trial';
}

export function coachSearch(nodes,sources,query,limit=3){
 const text=typeof query==='string'?query.trim().slice(0,120):'';
 if(!text)return [];
 const bySlug=new Map(nodes.map(item=>[item.slug,item]));
 return publicSearch(nodes,sources,text).slice(0,limit).map(item=>bySlug.get(item.slug)).filter(Boolean);
}

export function coachContext(member,article,sources){
 const profile=member?.profile||{},facts=[];
 if(Number.isInteger(profile.minutes)&&profile.minutes>0)facts.push(`${profile.minutes} minutes available`);
 if(typeof profile.equipment==='string'&&profile.equipment)facts.push(`Equipment: ${profile.equipment.replaceAll('-',' ')}`);
 if(typeof profile.experience==='string'&&profile.experience)facts.push(`Experience: ${profile.experience.replaceAll('-',' ')}`);
 const ids=article?.source_ids||(article?.claims||[]).map(claim=>claim.source_id);
 return {facts,article:article?{slug:article.slug,title:article.title}:null,sources:[...new Set(ids||[])].map(id=>sources.find(source=>source.id===id)).filter(Boolean)};
}
