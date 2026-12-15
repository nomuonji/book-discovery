import { readdirSync,readFileSync } from "node:fs";
import assert from "node:assert/strict";
const dir=new URL("../src/data/reading-library/",import.meta.url);
const seen=new Set(),isbns=new Set(),primaryKeywords=new Set();
function unique(items,field){const ids=items.map(item=>item[field]);assert(ids.every(id=>typeof id==="string"&&id.length>0));assert.equal(new Set(ids).size,ids.length,"Duplicate "+field);return new Set(ids);}
function validate(b){
 assert.match(b.slug,/^[a-z0-9-]+$/);assert.notEqual(b.slug,"unpublished-library","Reserved slug"); assert(!seen.has(b.slug));seen.add(b.slug);
 assert.match(b.isbn,/^\d{13}$/);assert(!isbns.has(b.isbn));isbns.add(b.isbn);
 assert.equal([...b.isbn].reduce((sum,d,i)=>sum+Number(d)*(i%2?3:1),0)%10,0,"Invalid ISBN checksum");
 assert(["draft","accepted"].includes(b.status));assert(b.scope&&b.question&&b.thesis);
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
 const refs=[{refs:b.thesisRefs},...b.concepts,...b.sections,...(b.themeGroups??[]),...b.relations,...b.quiz,...b.coverage,...b.chapterCoverage,...b.arguments,...b.arguments.flatMap(a=>a.steps),...(b.timeline??[]),...(b.claimEvidence??[]),...(b.comparisons??[]),...(b.comparisons??[]).flatMap(c=>c.sides)];
 for(const item of refs){assert(Array.isArray(item.refs)&&item.refs.length>0,"Missing source reference");assert.equal(new Set(item.refs).size,item.refs.length,"Duplicate source reference");for(const ref of item.refs)assert(sources.has(ref),"Unknown source "+ref);}
 for(const edge of b.relations){assert(nodes.has(edge.from)&&nodes.has(edge.to));assert(edge.label);}
 assert(b.coverage.length>0&&b.chapterCoverage.length>0,"Coverage must be declared");
 for(const ch of b.chapterCoverage){assert(["partial","verified","missing"].includes(ch.state));assert(ch.note&&ch.title);for(const id of ch.sectionIds)assert(sections.has(id),"Unknown chapter explanation "+id);if(ch.state!=="missing")assert(ch.sectionIds.length>0);}
 if(b.kind==="fiction"){assert(Array.isArray(b.timeline)&&b.timeline.length>=3,"Fiction requires a narrative timeline");unique(b.timeline,"id");for(const event of b.timeline)assert(event.when&&event.event&&event.meaning);}
 for(const claim of b.claimEvidence??[]){assert(sections.has(claim.sectionId)&&claim.locator&&claim.claim,"Missing claim location");}
 if(b.claimEvidence)unique(b.claimEvidence,"id");
 if(b.comparisons)unique(b.comparisons,"id");
 for(const comp of b.comparisons??[]){assert(comp.sides.length>=2&&comp.synthesis);for(const side of comp.sides)assert(side.label&&side.support&&side.limit);}
 if(b.relationGroups)unique(b.relationGroups,"id");
 for(const g of b.relationGroups??[]){assert(nodes.has(g.center)&&g.members.length>0);for(const m of g.members)assert(nodes.has(m)&&b.relations.some(r=>(r.from===g.center&&r.to===m)||(r.to===g.center&&r.from===m)),"Group edge missing");}
 for(const arg of b.arguments){assert(arg.steps.length>=3&&arg.limit);assert(arg.steps.every(s=>s.label&&s.text));}
 if(b.status==="accepted"){
   assert(b.chapterCoverage.every(ch=>ch.state==="verified"),"Core coverage remains incomplete");
   const a=b.acceptance;assert(a&&a.evidence&&a.reviewedAt&&a.independentReview,"Acceptance evidence required");
   const weights=[30,25,20,15,10];assert(Array.isArray(a.axes)&&a.axes.length===5);
   assert(a.axes.every(x=>typeof x==="number"&&x>=4&&x<=5),"All axes must be >=4/5");
   assert(weights.reduce((sum,w,i)=>sum+w*a.axes[i]/5,0)>=90,"Total score below 90");
   assert(Array.isArray(a.components)&&a.components.length>0&&a.components.every(x=>x.name&&x.evidence&&x.score>=4&&x.score<=5));
   assert(a.gates&&["claims","coverage","rights","build","links","mobile","desktop"].every(k=>a.gates[k]===true),"All mandatory gates must pass");
 }
 if(b.status==="draft")assert(b.gaps.length>0,"Draft must disclose unresolved work");
}
for(const filename of readdirSync(dir).filter(f=>f.endsWith(".json"))){const book=JSON.parse(readFileSync(new URL(filename,dir),"utf8"));validate(book);if(process.argv.includes("--seo-report")){console.log("\n"+book.title+" ["+book.status+"] /library/"+book.slug+"/");console.log(book.seo.title+"\n"+book.seo.description+"\n"+book.seo.angle+"\n"+book.seo.competitionNote);console.table(book.seo.keywords.map(({keyword,monthlySearches,adsCompetitionIndex,suggestHits,role})=>({keyword,monthlySearches,adsCompetitionIndex,suggestHits,role})));console.table(book.seo.targets.map(({anchor,keyword,evidence})=>({anchor,keyword,evidence})));}}
assert(seen.size>0);
console.log("Reading library validation passed:",seen.size,"dossiers");
