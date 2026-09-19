import {ingredients} from './wellness-ingredients.mjs';
import {dishTypes} from './recipe-taxonomy.mjs';
export const libraryStateKey = 'fitrooted-recipe-library-v2';
export const initialFilters = {technique:'all',style:'any',season:'all',sort:'default',time:10000,category:'all',meal:'all',protein:'all',cuisine:'all',avoid:[]};
export function clearedFilters(filters) { return {...initialFilters,avoid:filters.avoid}; }
export function restoreLibraryState(raw, now=Date.now()) {
  try {
    const value=JSON.parse(raw);
    if(value?.version!==2 || !Number.isFinite(value.expires) || value.expires<now || value.expires>now+3600001 || !value.filters || !Array.isArray(value.filters.avoid) || !Array.isArray(value.confirmed) || !Array.isArray(value.pantry)) return null;
    if(!['name','ingredients'].includes(value.mode) || typeof value.input!=='string' || typeof value.submitted!=='string' || value.input.length>300 || value.submitted.length>300) return null;
    const choices={technique:['all','steam','pan','soup'],style:['any','plant'],season:['all','spring','summer','autumn','winter'],sort:['default','energy','time'],time:[10000,15,20,30,45,60],category:['all',...dishTypes],meal:['all','breakfast'],protein:['all','grains','vegetables','fruit','tofu','egg','chicken','beef','pork','fish','prawns'],cuisine:['all','chinese']};
    if(Object.entries(choices).some(([key,allowed])=>!allowed.includes(value.filters[key])))return null;
    if([value.filters.avoid,value.confirmed,value.pantry].some(list=>list.length>100||list.some(key=>!Object.hasOwn(ingredients,key))))return null;
    if(!Number.isFinite(value.page)||!Number.isFinite(value.scroll))return null;
    return {...value,filters:{...initialFilters,...value.filters},page:Math.max(1,Math.min(100,Number(value.page)||1)),scroll:Math.max(0,Number(value.scroll)||0)};
  } catch { return null; }
}
