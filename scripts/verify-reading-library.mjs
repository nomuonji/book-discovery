import { readdirSync,readFileSync } from "node:fs";
import assert from "node:assert/strict";
import ts from "typescript";
const dir=new URL("../src/data/reading-library/",import.meta.url);
const seen=new Set(),isbns=new Set(),primaryKeywords=new Set();
function unique(items,field){const ids=items.map(item=>item[field]);assert(ids.every(id=>typeof id==="string"&&id.length>0));assert.equal(new Set(ids).size,ids.length,"Duplicate "+field);return new Set(ids);}

function claimSnapshot(b,id){
 const c=b.claimEvidence.find(x=>x.id===id),s=b.sections.find(x=>x.id===c?.sectionId);
 assert(c&&s,"Unknown audit claim "+id);
 return {claim:c.claim,locator:c.locator,claimRefs:c.refs,sectionId:s.id,heading:s.heading,stance:s.stance,body:s.body,sectionRefs:s.refs,sources:[...new Set([...c.refs,...s.refs])].sort().map(id=>{const x=b.sources.find(s=>s.id===id);assert(x,"Unknown audit source "+id);return {id,url:x.url,title:x.title};})};
}
function claimAuditReport(b){
 const a=b.claimAudit,claims=new Set((b.claimEvidence??[]).map(c=>c.id));
 if(!a)return {valid:[],stale:[],legacy:[],pending:[...claims]};
 assert(a.method&&Array.isArray(a.records)&&Array.isArray(a.priorReported),"Invalid claim audit");
 unique(a.records,"claimId");assert.equal(new Set(a.priorReported).size,a.priorReported.length,"Duplicate legacy audit");
 const valid=[],stale=[],legacy=[],pending=[];
 for(const r of a.records){
   assert(claims.has(r.claimId),"Unknown audit claim "+r.claimId);
   assert(["revised_after_primary_check","revised_after_research_check"].includes(r.status)&&r.reviewedAt&&r.locator&&r.finding&&r.snapshot,"Incomplete audit record");
   assert(["primary_check","legacy_text_record_plus_current_metadata_baseline","research_scope_check"].includes(r.snapshotBasis),"Unknown audit basis");
   if(r.status==="revised_after_research_check"){
     assert.equal(r.snapshotBasis,"research_scope_check");
     assert(Array.isArray(r.evidenceScopes)&&r.evidenceScopes.length===r.refs.length,"Research audit requires explicit access scope");
     assert.deepEqual([...unique(r.evidenceScopes,"id")].sort(),[...r.refs].sort(),"Research evidence scope mismatch");
     assert(r.evidenceScopes.every(e=>["institutional_catalogue","abstract_only","article_passage"].includes(e.scope)),"Unknown research access scope");
   }else{assert.notEqual(r.snapshotBasis,"research_scope_check");}
   assert(Array.isArray(r.refs)&&r.refs.length>0&&r.refs.every(id=>b.sources.some(s=>s.id===id)),"Missing audit source");
   assert.equal(r.reviewedClaim,r.snapshot.claim,"Audit snapshot inconsistent");assert.equal(r.reviewedBody,r.snapshot.body,"Audit snapshot inconsistent");
   const current=claimSnapshot(b,r.claimId);
   // Property order should not turn identical data into a stale record.
   const same=(x,y)=>{try{assert.deepEqual(x,y);return true;}catch{return false;}};
   (same(r.snapshot,current)?valid:stale).push(r.claimId);
 }
 for(const id of a.priorReported){assert(claims.has(id),"Unknown legacy audit "+id);if(!valid.includes(id)&&!stale.includes(id))legacy.push(id);}
 for(const id of claims)if(!valid.includes(id)&&!stale.includes(id)&&!legacy.includes(id))pending.push(id);
 return {valid,stale,legacy,pending};
}
function enforceClaimAudit(b,report){
 if(b.status==="accepted"&&(b.claimAudit||b.slug==="cervantes-don-quixote")){
   assert(b.claimAudit&&b.claimEvidence?.length,"Accepted whole-work dossier requires claim audit");
   assert(report.valid.length===b.claimEvidence.length&&report.stale.length===0&&report.legacy.length===0&&report.pending.length===0,"Claim audit incomplete or stale");
 }
}
function checkAuditRegression(b){
 const r=b.claimAudit?.records[0];if(!r)return;
 const test=(mutate)=>{const copy=structuredClone(b);mutate(copy);const report=claimAuditReport(copy);assert(report.stale.includes(r.claimId),"Mutation must invalidate audit "+r.claimId);assert(!report.valid.includes(r.claimId));};
 const target=x=>x.claimEvidence.find(c=>c.id===r.claimId);
 const section=x=>x.sections.find(s=>s.id===target(x).sectionId);
 test(x=>{target(x).claim+=" changed";});
 test(x=>{target(x).locator+=" changed";});
 test(x=>{section(x).body+=" changed";});
 test(x=>{section(x).heading+=" changed";});
 test(x=>{x.sources.find(s=>s.id===r.snapshot.sources[0].id).url="https://example.invalid/changed";});
 const incomplete=structuredClone(b);incomplete.status="accepted";incomplete.claimAudit.records.pop();
 assert.throws(()=>enforceClaimAudit(incomplete,claimAuditReport(incomplete)),/Claim audit incomplete/);
 const research=b.claimAudit.records.find(x=>x.status==="revised_after_research_check");if(research){const copy=structuredClone(b);delete copy.claimAudit.records.find(x=>x.claimId===research.claimId).evidenceScopes;assert.throws(()=>claimAuditReport(copy),/Research audit requires explicit access scope/);}
}

function enforceChapterReading(b,regression=true){
 if(b.slug!=="cervantes-don-quixote"&&!b.chapterReading)return;
 const review=b.chapterReading;
 assert(review?.method&&Array.isArray(review.records),"Chapter reading ledger missing");
 const records=unique(review.records,"part");
 for(const ch of b.chapterCoverage){
   const r=review.records.find(x=>x.part===ch.part);
   assert.equal(records.has(ch.part),ch.state==="verified","Chapter verified state requires full-text record: "+ch.part);
   if(!r)continue;
   assert(r.reviewedAt&&r.outline&&r.finding&&r.first>0&&r.last>=r.first&&r.ranges.length,"Chapter review incomplete");
   const source=b.sources.find(x=>x.id===r.source);
   assert(source&&ch.refs.includes(r.source)&&source.url===r.sourceUrl,"Chapter review source changed");
   let cursor=r.first;
   for(const [first,last] of r.ranges){assert(Number.isInteger(first)&&Number.isInteger(last)&&first>=r.first&&last<=r.last&&first<=last&&first===cursor,"Chapter review range gap");cursor=last+1;}
   assert.equal(cursor,r.last+1,"Chapter review endpoint missing");
   assert.deepEqual(r.snapshot,{part:ch.part,title:ch.title,sectionIds:ch.sectionIds,note:ch.note,refs:ch.refs},"Chapter review snapshot changed");
   const claims=b.claimAudit.records.filter(a=>ch.sectionIds.includes(a.claimId));
   assert(claims.length>0,"Missing chapter-linked claim audit");
   assert.deepEqual(r.claimSnapshots,claims.map(a=>({claimId:a.claimId,snapshot:a.snapshot})),"Chapter-linked audit changed");
   for(const a of claims)assert.deepEqual(a.snapshot,claimSnapshot(b,a.claimId),"Chapter-linked claim is stale");
 }
 assert(review.records.every(r=>b.chapterCoverage.some(ch=>ch.part===r.part)),"Unknown chapter review");
 if(regression){
   const partial=structuredClone(b),ch=partial.chapterCoverage.find(c=>c.state==="partial");
   if(ch){ch.state="verified";assert.throws(()=>enforceChapterReading(partial,false),/Chapter verified state requires/);}
   if(review.records.length){
     const gap=structuredClone(b);gap.chapterReading.records[0].ranges[0][0]++;
     assert.throws(()=>enforceChapterReading(gap,false),/Chapter review range gap/);
     const stale=structuredClone(b),claim=stale.chapterReading.records[0].claimSnapshots[0].claimId;
     stale.sections.find(s=>s.id===stale.claimEvidence.find(c=>c.id===claim).sectionId).body+=" changed";
     assert.throws(()=>enforceChapterReading(stale,false),/Chapter-linked claim is stale/);
   }
 }
 console.log("Full-text chapter review:",b.slug,review.records.length+"/"+b.chapterCoverage.length);
}

// Paratexts are not counted as chapters; their evidence must remain traceable.
const quixoteFrontMatterTitles=["前篇・価格規定","前篇・正誤証明","前篇・王の出版許可","前篇・ベハル公爵への献辞","前篇・ウルガンダ","前篇・アマディス","前篇・ベリアニス","前篇・オリアナ","前篇・ガンダリン","前篇・ドノソのサンチョ詩","前篇・ドノソのロシナンテ詩","前篇・オルランド","前篇・太陽の騎士","前篇・ソリスダン","前篇・バビエカとロシナンテの対話","後篇・価格規定","後篇・正誤証明","後篇・セティナの承認","後篇・バルディビエルソの承認","後篇・マルケス・トーレスの承認","後篇・出版特権","後篇・レモス伯爵への献辞"];
function enforceFrontMatter(b,regression=true){
 if(b.slug!=="cervantes-don-quixote"&&!b.frontMatterReading)return;
 const f=b.frontMatterReading;
 assert(f?.method&&Array.isArray(f.records),"Front matter ledger missing");
 const titles=unique(f.records,"title");
 if(b.slug==="cervantes-don-quixote")assert.deepEqual([...titles].sort(),[...quixoteFrontMatterTitles].sort(),"Front matter coverage changed");
 const bySource=new Map();
 for(const r of f.records){
   const source=b.sources.find(s=>s.id===r.source),audit=b.claimAudit?.records.find(a=>a.claimId===r.claimId);
   assert(source&&source.url===r.sourceUrl,"Front matter source changed");
   assert(Number.isInteger(r.first)&&Number.isInteger(r.last)&&r.first>0&&r.last>=r.first,"Front matter range invalid");
   assert(/^\d{4}-\d{2}-\d{2}$/.test(r.reviewedAt)&&r.finding,"Front matter review incomplete");
   assert(audit&&audit.refs.includes(r.source),"Front matter linked audit missing");
   assert.deepEqual(r.claimSnapshot,audit.snapshot,"Front matter audit changed");
   assert.deepEqual(audit.snapshot,claimSnapshot(b,r.claimId),"Front matter claim stale");
   const ranges=bySource.get(r.source)??[];
   assert(!ranges.some(x=>r.first<=x.last&&r.last>=x.first),"Front matter ranges overlap");
   ranges.push(r);bySource.set(r.source,ranges);
   assert(!b.chapterReading?.records.some(c=>c.sourceUrl===r.sourceUrl&&r.first<=c.last&&r.last>=c.first),"Front matter overlaps chapter ledger");
 }
 if(regression&&f.records.length){
   const test=(mutate,pattern)=>{const copy=structuredClone(b);mutate(copy);assert.throws(()=>enforceFrontMatter(copy,false),pattern);};
   test(x=>x.frontMatterReading.records.pop(),/Front matter coverage changed/);
   test(x=>x.frontMatterReading.records.push(x.frontMatterReading.records[0]),/Duplicate title/);
   test(x=>{x.frontMatterReading.records[0].sourceUrl="https://example.invalid/";},/Front matter source changed/);
   test(x=>{x.frontMatterReading.records[0].last=0;},/Front matter range invalid/);
   test(x=>{x.frontMatterReading.records[0].claimSnapshot.claim+=" changed";},/Front matter audit changed/);
 }
 console.log("Front matter review:",b.slug,f.records.length);
}

// Independent review is optional by owner decision (2026-12-16).
// An evidence-backed production-side review must still satisfy every acceptance gate.
function enforceAcceptance(b){
 if(b.status!=="accepted")return;
 assert(b.chapterCoverage.every(ch=>ch.state==="verified"),"Core coverage remains incomplete");
 const a=b.acceptance;
 assert(a&&a.evidence&&a.reviewedAt&&["production_self_review","independent_review"].includes(a.reviewMethod)&&typeof a.reviewEvidence==="string"&&a.reviewEvidence.trim(),"Acceptance evidence required");
 const weights=[30,25,20,15,10];assert(Array.isArray(a.axes)&&a.axes.length===5);
 assert(a.axes.every(x=>typeof x==="number"&&x>=4&&x<=5),"All axes must be >=4/5");
 // Long-work exception is explicitly registered by the owner; never inferred from a low score.
 const longWorkThresholds={"cervantes-don-quixote":80};
 const threshold=longWorkThresholds[b.slug]??90;
 if(threshold!==90)assert(a.threshold===threshold&&a.thresholdReason&&b.workScope?.volumes.length===6&&b.workScope?.parts.reduce((n,p)=>n+p.chapters,0)===126,"Long-work exception requires the fixed whole-work scope and rationale");
 else assert(a.threshold===undefined||a.threshold===90,"Unregistered threshold exception");
 assert(weights.reduce((sum,w,i)=>sum+w*a.axes[i]/5,0)>=threshold,"Total score below "+threshold);
 assert(Array.isArray(a.components)&&a.components.length>0&&a.components.every(x=>x.name&&x.evidence&&x.score>=4&&x.score<=5),"Component below 4/5 or missing evidence");
 assert(a.gates&&["claims","coverage","rights","build","links","mobile","desktop"].every(k=>a.gates[k]===true),"All mandatory gates must pass");
}
function checkAcceptancePolicy(){
 const fixture={status:"accepted",chapterCoverage:[{state:"verified"}],acceptance:{evidence:"fixture",reviewedAt:"2026-12-16",reviewMethod:"production_self_review",reviewEvidence:"fixture review",axes:[4.5,4.5,4.5,4.5,4.5],components:[{name:"fixture",evidence:"fixture evidence",score:4.5}],gates:Object.fromEntries(["claims","coverage","rights","build","links","mobile","desktop"].map(k=>[k,true]))}};
 assert.doesNotThrow(()=>enforceAcceptance(fixture));
 const editorial={status:"published",chapterCoverage:[{state:"partial"}]};
 assert.doesNotThrow(()=>enforceAcceptance(editorial));
 assert.throws(()=>enforceAcceptance({...editorial,status:"accepted"}),/Core coverage remains incomplete/);
 const reject=(mutate,pattern)=>{const b=structuredClone(fixture);mutate(b);assert.throws(()=>enforceAcceptance(b),pattern);};
 reject(b=>{delete b.acceptance.reviewEvidence;},/Acceptance evidence required/);
 reject(b=>{b.acceptance.axes=[4.4,4.4,4.4,4.4,4.4];},/Total score below 90/);
 reject(b=>{b.acceptance.axes[0]=3.9;},/All axes/);
 reject(b=>{b.acceptance.components[0].score=3.9;},/Component below/);
 reject(b=>{b.acceptance.gates.mobile=false;},/All mandatory gates/);
 reject(b=>{b.chapterCoverage[0].state="partial";},/Core coverage remains incomplete/);
 const long=structuredClone(fixture);long.slug="cervantes-don-quixote";long.workScope={volumes:Array.from({length:6},()=>({})),parts:[{chapters:52},{chapters:74}]};long.acceptance.axes=[4,4,4,4,4];long.acceptance.threshold=80;long.acceptance.thresholdReason="Owner-approved long work";
 assert.doesNotThrow(()=>enforceAcceptance(long));
 const wrong=structuredClone(long);wrong.slug="ordinary";assert.throws(()=>enforceAcceptance(wrong),/Unregistered threshold exception/);
 const incomplete=structuredClone(long);incomplete.workScope.parts[0].chapters=51;assert.throws(()=>enforceAcceptance(incomplete),/Long-work exception/);
 const low=structuredClone(long);low.acceptance.axes[0]=3.9;assert.throws(()=>enforceAcceptance(low),/All axes/);

}
checkAcceptancePolicy();

function validate(b){
 assert.match(b.slug,/^[a-z0-9-]+$/);assert.notEqual(b.slug,"unpublished-library","Reserved slug"); assert(!seen.has(b.slug));seen.add(b.slug);
 assert.match(b.isbn,/^\d{13}$/);assert(!isbns.has(b.isbn),"Duplicate ISBN "+b.isbn+" (dossier: "+b.slug+")");isbns.add(b.isbn);
 assert.equal([...b.isbn].reduce((sum,d,i)=>sum+Number(d)*(i%2?3:1),0)%10,0,"Invalid ISBN checksum");
 assert(["draft","published","accepted"].includes(b.status));assert(b.scope&&b.question&&b.thesis);
 const sources=unique(b.sources,"id"),nodes=unique(b.concepts,"id"),sections=unique(b.sections,"id");
 unique(b.chapterCoverage,"part");unique(b.arguments,"id");
 // A registered work is one unit even when its edition has multiple volumes.
 // Fixed chapter identities prevent partial volumes from accidentally passing.
 const wholeWorkContracts={"cervantes-don-quixote":{parts:[{part:1,chapters:52},{part:2,chapters:74}],volumes:6}};
 if(wholeWorkContracts[b.slug])assert(b.workScope,"Whole-work contract missing");
 if(b.workScope){
   const w=b.workScope;assert.equal(w.id,b.slug);
   const contract=wholeWorkContracts[b.slug];
   if(contract){assert.deepEqual(w.parts,contract.parts,"Whole-work part counts changed");assert.equal(w.volumes.length,contract.volumes,"Whole-work volume count changed");}
   const chapterKeys=new Set(b.chapterCoverage.map(c=>c.part)), expectedKeys=new Set();
   const volumeNames=unique(w.volumes,"name");assert.equal(volumeNames.size,w.volumes.length);
   const aliases=unique(w.volumes,"isbn");assert(aliases.has(b.isbn),"Representative ISBN not in volume registry");
   const covered=new Set();
   for(const p of w.parts){
     assert([1,2].includes(p.part)&&Number.isInteger(p.chapters)&&p.chapters>0);
     const name=p.part===1?"前篇":"後篇";
     expectedKeys.add(name+" 序文");
     for(let n=1;n<=p.chapters;n++)expectedKeys.add(name+" 第"+n+"章");
   }
   for(const v of w.volumes){
     const p=w.parts.find(x=>x.part===v.part);assert(p&&Number.isInteger(v.first)&&Number.isInteger(v.last)&&v.first>=1&&v.last>=v.first&&v.last<=p.chapters);
     assert.match(v.isbn,/^\d{13}$/);assert.equal([...v.isbn].reduce((sum,d,i)=>sum+Number(d)*(i%2?3:1),0)%10,0);
     if(v.isbn!==b.isbn){assert(!isbns.has(v.isbn),"Volume ISBN already belongs to another dossier");isbns.add(v.isbn);}
     assert(v.refs.length&&v.refs.every(ref=>sources.has(ref)));
     for(let n=v.first;n<=v.last;n++){const key=(v.part===1?"前篇":"後篇")+" 第"+n+"章";assert(!covered.has(key),"Overlapping volume coverage");covered.add(key);}
   }
   assert.equal(covered.size,[...expectedKeys].filter(k=>!k.endsWith("序文")).length,"Volume coverage incomplete");
   assert.deepEqual([...chapterKeys].sort(),[...expectedKeys].sort(),"Missing or unexpected whole-work chapter");
   assert(b.coverage.length===w.volumes.length,"Volume overview incomplete");
 }

 const seo=b.seo;assert(seo&&seo.title&&seo.description&&seo.primaryKeyword&&seo.intro&&seo.checkedAt&&seo.angle,"Missing SEO plan");
 assert(seo.title.includes(b.author.split("・").at(-1))||seo.title.includes(b.author),"SEO title must identify the author");
 const descLength=[...seo.description].length;assert(descLength>=60&&descLength<=135,"Description length must follow site-wide standard");
 assert(!primaryKeywords.has(seo.primaryKeyword),"Duplicate primary keyword");primaryKeywords.add(seo.primaryKeyword);
 unique(seo.keywords,"keyword");assert(seo.keywords.some(k=>k.keyword===seo.primaryKeyword&&k.role==="primary"));
 for(const k of seo.keywords){assert(["primary","secondary","support","rejected"].includes(k.role));assert(k.reason&&k.normalized);assert(k.monthlySearches>=0&&Number.isInteger(k.monthlySearches));assert(k.adsCompetitionIndex>=0&&k.adsCompetitionIndex<=100);}
 if(b.themeGroups){
   unique(b.themeGroups,"id");const assigned=b.themeGroups.flatMap(g=>g.sectionIds);
   assert(assigned.length===sections.size&&new Set(assigned).size===sections.size&&assigned.every(id=>sections.has(id)),"Theme groups must cover each section exactly once");
   for(const g of b.themeGroups){assert(/^[a-z0-9-]+$/.test(g.id)&&g.title&&g.summary&&g.sectionIds.length>0,"Invalid theme group");}
 }
 const moduleIds=["reasoning","concepts","map","arguments","quiz","coverage","chapters","sources",...(b.timeline?.length?["timeline"]:[]),...(b.comparisons?.length?["comparisons"]:[]),...(b.claimEvidence?.length?["claim-evidence"]:[])];
 const targets=unique(seo.targets,"anchor");const expected=[...moduleIds,...b.sections.map(s=>"section-"+s.id),...b.concepts.map(c=>"concept-"+c.id),...(b.themeGroups??[]).map(g=>"theme-"+g.id)];
 assert.equal(targets.size,expected.length,"SEO target count mismatch");for(const id of expected)assert(targets.has(id),"SEO missing target "+id);
 for(const t of seo.targets){assert(t.keyword&&t.intent&&["demand_checked","editorial_candidate"].includes(t.evidence));if(t.evidence==="demand_checked")assert(seo.keywords.some(k=>k.keyword===t.keyword&&k.role!=="rejected"));}
 for(const s of seo.serp)assert.equal(new URL(s.url).protocol,"https:");

 for(const s of b.sources){assert.equal(new URL(s.url).protocol,"https:");assert(s.publisher&&s.type&&s.checked&&s.evidenceClass&&s.accessNote);}
 const refs=[{refs:b.thesisRefs},...b.concepts,...b.sections,...(b.themeGroups??[]),...b.relations,...b.quiz,...b.coverage,...b.chapterCoverage,...b.arguments,...b.arguments.flatMap(a=>a.steps),...(b.timeline??[]),...(b.timelineSummary??[]),...(b.claimEvidence??[]),...(b.comparisons??[]),...(b.comparisons??[]).flatMap(c=>c.sides)];
 for(const item of refs){assert(Array.isArray(item.refs)&&item.refs.length>0,"Missing source reference");assert.equal(new Set(item.refs).size,item.refs.length,"Duplicate source reference");for(const ref of item.refs)assert(sources.has(ref),"Unknown source "+ref);}
 for(const c of b.concepts){if(b.slug==="cervantes-don-quixote"||c.sectionIds){assert(Array.isArray(c.sectionIds)&&c.sectionIds.length>0,"Missing concept explanation links "+c.id);assert.equal(new Set(c.sectionIds).size,c.sectionIds.length,"Duplicate concept explanation link "+c.id);for(const id of c.sectionIds)assert(sections.has(id),"Unknown concept explanation "+id);}}
 if(b.slug==="cervantes-don-quixote"||b.quiz.some(q=>q.level)){const levels=["foundation","compare","synthesis"];unique(b.quiz,"id");unique(b.quiz,"q");for(const q of b.quiz){assert(/^[a-z0-9-]+$/.test(q.id)&&levels.includes(q.level),"Invalid quiz level/id");assert(q.q.trim()&&q.a.trim()&&Array.isArray(q.sectionIds)&&q.sectionIds.length>0,"Missing question or explanation");assert.equal(new Set(q.sectionIds).size,q.sectionIds.length,"Duplicate quiz explanation");for(const id of q.sectionIds)assert(sections.has(id),"Unknown quiz explanation "+id);}for(const level of levels)assert(b.quiz.some(q=>q.level===level),"Empty quiz level "+level);}
 for(const edge of b.relations){assert(nodes.has(edge.from)&&nodes.has(edge.to));assert(edge.label);}
 assert(b.coverage.length>0&&b.chapterCoverage.length>0,"Coverage must be declared");
 for(const ch of b.chapterCoverage){assert(["partial","verified","missing"].includes(ch.state));assert(ch.note&&ch.title);for(const id of ch.sectionIds)assert(sections.has(id),"Unknown chapter explanation "+id);if(ch.state!=="missing")assert(ch.sectionIds.length>0);}
 if(b.timelineMode!==undefined)assert(b.kind==="fiction"&&b.timelineMode==="collection","Invalid timelineMode: "+b.slug);
 if(b.timelineSummary){assert(b.kind==="fiction");unique(b.timelineSummary,"part");for(const s of b.timelineSummary)assert(s.part&&s.text.trim(),"Missing narrative overview");if(b.slug==="cervantes-don-quixote")assert.deepEqual(b.timelineSummary.map(s=>s.part),["前篇","後篇"],"Whole-work overview incomplete");}
 if(b.kind==="fiction"){assert(Array.isArray(b.timeline)&&b.timeline.length>=3,"Fiction requires a narrative timeline");unique(b.timeline,"id");for(const event of b.timeline)assert(event.when&&event.event&&event.meaning);}
 for(const claim of b.claimEvidence??[]){assert(sections.has(claim.sectionId)&&claim.locator&&claim.claim,"Missing claim location");}
 if(b.claimEvidence)unique(b.claimEvidence,"id");
 if(b.claimAudit||b.slug==="cervantes-don-quixote"){const audit=claimAuditReport(b);enforceClaimAudit(b,audit);if(b.claimAudit){checkAuditRegression(b);console.log("Claim audit:",b.slug,JSON.stringify(Object.fromEntries(Object.entries(audit).map(([k,v])=>[k,v.length]))));if(process.argv.includes("--audit-report"))console.log(JSON.stringify(audit,null,2));}}
 enforceChapterReading(b);
 enforceFrontMatter(b);
 if(b.comparisons)unique(b.comparisons,"id");
 for(const comp of b.comparisons??[]){assert(/^[a-z0-9-]+$/.test(comp.id)&&comp.sides.length>=2&&comp.synthesis);for(const side of comp.sides)assert(side.label&&side.support&&side.limit);if(b.slug==="cervantes-don-quixote"||comp.sectionIds){assert(Array.isArray(comp.sectionIds)&&comp.sectionIds.length>=2,"Comparison must link at least two explanations");assert.equal(new Set(comp.sectionIds).size,comp.sectionIds.length,"Duplicate comparison explanation");for(const id of comp.sectionIds)assert(sections.has(id),"Unknown comparison explanation "+id);}}
 if(b.relationGroups)unique(b.relationGroups,"id");
 for(const g of b.relationGroups??[]){assert(nodes.has(g.center)&&g.members.length>0);for(const m of g.members)assert(nodes.has(m)&&b.relations.some(r=>(r.from===g.center&&r.to===m)||(r.to===g.center&&r.from===m)),"Group edge missing: "+b.slug+" / "+g.id+" / "+g.center+" -> "+m);}
 for(const arg of b.arguments){assert(arg.steps.length>=3&&arg.limit);assert(arg.steps.every(s=>s.label&&s.text));}
 enforceAcceptance(b);
 if(b.status!=="accepted")assert(b.gaps.length>0,"Unverified dossier must disclose unresolved work");
}
const books = new Map(readdirSync(dir).filter(file=>file.endsWith(".json")).map(file=>[file,JSON.parse(readFileSync(new URL(file,dir),"utf8"))]));
// Fail on missing wiring before Next builds the whole site.
const loadTs = name => ts.createSourceFile(name,readFileSync(new URL("../src/lib/"+name,import.meta.url),"utf8"),ts.ScriptTarget.Latest,true);
function declaration(source,name){
 const matches=source.statements.filter(ts.isVariableStatement).flatMap(statement=>Array.from(statement.declarationList.declarations)).filter(decl=>ts.isIdentifier(decl.name)&&decl.name.text===name);
 assert.equal(matches.length,1,"Expected a single "+name+" declaration");
 return matches[0].initializer;
}
const registry=loadTs("reading-library.ts");
const imports=new Map();
for(const stmt of registry.statements.filter(ts.isImportDeclaration)){
 const from=ts.isStringLiteral(stmt.moduleSpecifier)&&stmt.moduleSpecifier.text.match(/^@\/data\/reading-library\/([^/]+\.json)$/);
 if(from&&stmt.importClause?.name)imports.set(stmt.importClause.name.text,from[1]);
}
const registered=declaration(registry,"allDossiers");
assert(registered&&ts.isArrayLiteralExpression(registered),"Reading registry must be an explicit array");
const fileCounts=new Map();
for(const entry of registered.elements){
 const file=ts.isIdentifier(entry)&&imports.get(entry.text);
 assert(file&&books.has(file),"Unknown reading registry entry "+entry.getText());
 fileCounts.set(file,(fileCounts.get(file)??0)+1);
}
for(const file of books.keys())assert.equal(fileCounts.get(file),1,"Expected one registry entry for "+file);
const quick=declaration(loadTs("reading-quick-overviews.ts"),"quickOverviews");
assert(quick&&ts.isObjectLiteralExpression(quick),"Quick overviews must be an explicit object");
const overviews=new Map();
for(const prop of quick.properties){
 assert(ts.isPropertyAssignment(prop)&&(ts.isStringLiteral(prop.name)||ts.isIdentifier(prop.name)),"Invalid quick overview property");
 assert(!overviews.has(prop.name.text),"Duplicate quick overview "+prop.name.text);
 overviews.set(prop.name.text,prop.initializer);
}
const slugs=new Set(Array.from(books.values(),book=>book.slug));
for(const key of overviews.keys())assert(slugs.has(key),"Overview has no reading dossier: "+key);
for(const book of books.values()){
 const overview=overviews.get(book.slug);
 if(book.status!=="draft")assert(overview,"Missing quick overview for "+book.slug);
 if(overview){
  assert(ts.isArrayLiteralExpression(overview)&&overview.elements.length===3,"Invalid overview tuple for "+book.slug);
  const [lead,summary,points]=overview.elements;
  const nonempty=node=>ts.isStringLiteralLike(node)&&node.text.trim();
  assert(nonempty(lead)&&nonempty(summary)&&ts.isArrayLiteralExpression(points)&&points.elements.length>=3&&points.elements.length<=5,"Expected a lead, overview and 3–5 points for "+book.slug);
  const sectionIds=new Set(book.sections.map(section=>section.id)), anchors=new Set();
  for(const point of points.elements){
   assert(ts.isArrayLiteralExpression(point)&&point.elements.length===3&&point.elements.every(nonempty),"Invalid quick overview point for "+book.slug);
   const id=point.elements[2].text;
   assert(sectionIds.has(id)&&!anchors.has(id),"Missing or duplicate quick overview section "+book.slug+"#"+id);
   anchors.add(id);
  }
 }
}
for(const book of books.values()){validate(book);if(process.argv.includes("--seo-report")){console.log("\n"+book.title+" ["+book.status+"] /library/"+book.slug+"/");console.log(book.seo.title+"\n"+book.seo.description+"\n"+book.seo.angle+"\n"+book.seo.competitionNote);console.table(book.seo.keywords.map(({keyword,monthlySearches,adsCompetitionIndex,suggestHits,role})=>({keyword,monthlySearches,adsCompetitionIndex,suggestHits,role})));console.table(book.seo.targets.map(({anchor,keyword,evidence})=>({anchor,keyword,evidence})));}}
assert(seen.size>0);
console.log("Reading library validation passed:",seen.size,"dossiers");
