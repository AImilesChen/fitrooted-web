import test from 'node:test';
import assert from 'node:assert/strict';
import {currentAndNextTerm,experiencesForTerm,formatTermOccurrence,guideForTerm,linksForTerm,occurrenceCalendar,solarTerms,solarTermSources,termContentLinks,termDisplayTimezones,termGuides,termOccurrences,validateTermContentLink} from '../lib/solar-terms.mjs';
import {routeMap} from '../lib/routes.mjs';

const expected=[
 ['lichun','立春','Lìchūn','Start of Spring'],['yushui','雨水','Yǔshuǐ','Rain Water'],['jingzhe','惊蛰','Jīngzhé','Awakening of Insects'],['chunfen','春分','Chūnfēn','Spring Equinox'],['qingming','清明','Qīngmíng','Clear and Bright'],['guyu','谷雨','Gǔyǔ','Grain Rain'],
 ['lixia','立夏','Lìxià','Start of Summer'],['xiaoman','小满','Xiǎomǎn','Grain Full'],['mangzhong','芒种','Mángzhòng','Grain in Ear'],['xiazhi','夏至','Xiàzhì','Summer Solstice'],['xiaoshu','小暑','Xiǎoshǔ','Minor Heat'],['dashu','大暑','Dàshǔ','Major Heat'],
 ['liqiu','立秋','Lìqiū','Start of Autumn'],['chushu','处暑','Chǔshǔ','End of Heat'],['bailu','白露','Báilù','White Dew'],['qiufen','秋分','Qiūfēn','Autumn Equinox'],['hanlu','寒露','Hánlù','Cold Dew'],['shuangjiang','霜降','Shuāngjiàng','Frost’s Descent'],
 ['lidong','立冬','Lìdōng','Start of Winter'],['xiaoxue','小雪','Xiǎoxuě','Minor Snow'],['daxue','大雪','Dàxuě','Major Snow'],['dongzhi','冬至','Dōngzhì','Winter Solstice'],['xiaohan','小寒','Xiǎohán','Minor Cold'],['dahan','大寒','Dàhán','Major Cold'],
];

test('all 24 terms have reviewed cultural order, Chinese, pinyin and one display name',()=>{
 assert.equal(solarTerms.length,24);assert.equal(new Set(solarTerms.map(term=>term.id)).size,24);assert.deepEqual(solarTerms.map(term=>[term.id,term.chinese,term.pinyin,term.english]),expected);
 assert.deepEqual(solarTerms.map(term=>term.order),Array.from({length:24},(_,index)=>index+1));
 for(const term of solarTerms){assert.equal(term.status,'published');assert.equal(term.title,term.english);assert.ok(Number.isInteger(term.longitude));assert.ok(term.sourceIds.includes('hko-terms'));}
 assert.ok(solarTermSources.every(source=>source.url.startsWith('https://')&&/^2026-\d\d-\d\d$/.test(source.reviewedAt)));
});

test('traditional groups contain six terms and winter crosses the civil-year ordering explicitly',()=>{
 for(const season of ['spring','summer','autumn','winter'])assert.equal(solarTerms.filter(term=>term.season===season).length,6);
 assert.deepEqual(solarTerms.filter(term=>term.season==='winter').map(term=>term.id),['lidong','xiaoxue','daxue','dongzhi','xiaohan','dahan']);
 const calendar=occurrenceCalendar(2026);assert.equal(calendar.status,'ready');assert.deepEqual(calendar.occurrences.slice(0,3).map(item=>item.termId),['xiaohan','dahan','lichun']);assert.deepEqual(calendar.occurrences.slice(-3).map(item=>item.termId),['xiaoxue','daxue','dongzhi']);
});

test('2025-2027 occurrences preserve source time, timezone, minute precision and UTC identity',()=>{
 assert.equal(termOccurrences.length,72);for(const year of [2025,2026,2027])assert.equal(termOccurrences.filter(item=>item.occurrenceYear===year).length,24);
 for(const item of termOccurrences){assert.equal(item.sourceTimezone,'Asia/Hong_Kong');assert.equal(item.precision,'minute');assert.match(item.sourceDate,/^202[5-7]-\d{2}-\d{2}$/);assert.match(item.sourceTime,/^\d{2}:\d{2}$/);assert.ok(!Number.isNaN(Date.parse(item.startsAtUtc)));assert.equal(item.sourceUrl,`https://www.hko.gov.hk/en/gts/astronomy/data/files/24SolarTerms_${item.occurrenceYear}.xml`);}
 const qiufen=termOccurrences.find(item=>item.termId==='qiufen'&&item.occurrenceYear===2026);assert.equal(qiufen.sourceDate,'2026-09-23');assert.equal(qiufen.sourceTime,'08:05');assert.equal(qiufen.startsAtUtc,'2026-09-23T00:05:00.000Z');
 assert.deepEqual([...termOccurrences].sort((a,b)=>a.startsAtUtc.localeCompare(b.startsAtUtc)),termOccurrences);
});

test('display time zones change presentation without changing the verified instant or term identity',()=>{
 const qiufen=termOccurrences.find(item=>item.termId==='qiufen'&&item.occurrenceYear===2026),identity=qiufen.startsAtUtc;
 assert.equal(formatTermOccurrence(qiufen,'Asia/Hong_Kong'),'23 September 2026 at 08:05');
 assert.equal(formatTermOccurrence(qiufen,'America/New_York'),'22 September 2026 at 20:05');
 assert.equal(qiufen.startsAtUtc,identity);assert.equal(solarTerms.find(item=>item.id==='qiufen').english,'Autumn Equinox');
 assert.equal(formatTermOccurrence(qiufen,'Invalid/Timezone'),null);assert.ok(termDisplayTimezones.some(item=>item.id==='Australia/Sydney'));
});

test('current and next use verified adjacent years and never use approximate months',()=>{
 const september=currentAndNextTerm('2026-09-20T12:00:00Z');assert.equal(september.status,'ready');assert.equal(september.current.term.id,'bailu');assert.equal(september.next.term.id,'qiufen');
 assert.equal(currentAndNextTerm('2026-01-01T00:00:00Z').current.term.id,'dongzhi');assert.equal(currentAndNextTerm('2026-12-23T00:00:00Z').next.term.id,'xiaohan');assert.equal(occurrenceCalendar(2027).status,'ready');assert.equal(occurrenceCalendar(2028).status,'unavailable');assert.equal(currentAndNextTerm('not-a-date').status,'unavailable');
});

test('all terms publish sourced guides, distinct experiences and reviewed editorial links',()=>{
 const guide=guideForTerm('qiufen');assert.equal(guide.status,'published');assert.ok(guide.sections.some(section=>section.id==='astronomy'&&section.sourceIds.includes('nasa-equinox')));assert.match(guide.regionNote,/Southern Hemisphere/);assert.match(guide.contentLinkStatus,/modern editorial inspiration/);
 const experiences=experiencesForTerm('qiufen');assert.equal(experiences.length,1);assert.equal(experiences[0].provenance,'editorial_activity');assert.equal(experiences[0].steps.length,3);assert.match(experiences[0].safety,/not look directly at the Sun/);
 assert.equal(termGuides.length,24);assert.equal(termContentLinks.length,11);assert.equal(linksForTerm('qiufen',()=>true).length,1);assert.equal(linksForTerm('qingming',()=>true).length,0);
 assert.equal(validateTermContentLink({termId:'qiufen',contentType:'recipe',contentId:'steamed-pear',relationship:'documented_tradition',reason:'No evidence',status:'published'}),false);
 const reviewedLink={termId:'qiufen',contentType:'recipe',contentId:'steamed-pear',relationship:'editorial_inspiration',reason:'Reviewed modern theme, not a traditional food.',status:'published'};
 assert.equal(validateTermContentLink(reviewedLink),false);assert.equal(validateTermContentLink(reviewedLink,(type,id)=>type==='recipe'&&id==='steamed-pear'),true);
});

test('P0 routes expose one seasons entrance, legacy groups and every shared term detail',()=>{
 assert.ok(routeMap.has('/knowledge/chinese-wellness/seasons'));
 assert.ok(routeMap.has('/knowledge/chinese-wellness/solar-terms'));
 for(const season of ['spring','summer','autumn','winter','other'])assert.ok(routeMap.has('/knowledge/chinese-wellness/seasons/'+season));
 for(const term of solarTerms)assert.ok(routeMap.has('/knowledge/chinese-wellness/solar-terms/'+term.id),term.id);
 assert.equal([...routeMap].filter(([path])=>path==='/knowledge/chinese-wellness/seasons').length,1);
 assert.equal([...routeMap].filter(([path])=>path==='/knowledge/chinese-wellness/solar-terms').length,1);
});
