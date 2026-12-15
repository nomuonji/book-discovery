import { readdirSync,readFileSync } from "node:fs";
import assert from "node:assert/strict";
const dir=new URL("../src/data/reading-library/",import.meta.url);
const seen=new Set(),isbns=new Set();
for(const filename of readdirSync(dir).filter(f=>f.endsWith(".json"))){
 const b=JSON.parse(readFileSync(new URL(filename,dir),"utf8"));
 assert.match(b.slug,/^[a-z0-9-]+$/); assert(!seen.has(b.slug));seen.add(b.slug);
 assert.match(b.isbn,/^\d{13}$/);assert(!isbns.has(b.isbn));isbns.add(b.isbn);
 assert(["draft","accepted"].includes(b.status));assert(b.scope&&b.question&&b.thesis);
 const sources=new Set(b.sources.map(s=>s.id));assert.equal(sources.size,b.sources.length);
 for(const s of b.sources){assert.equal(new URL(s.url).protocol,"https:");assert(s.publisher&&s.type&&s.checked);}
 const nodes=new Set(b.concepts.map(c=>c.id));assert.equal(nodes.size,b.concepts.length);
 for(const item of [...b.concepts,...b.sections,...b.relations,...b.quiz,...b.coverage]){assert(item.refs.length>0);for(const ref of item.refs)assert(sources.has(ref),"Unknown source "+ref);}
 for(const edge of b.relations){assert(nodes.has(edge.from)&&nodes.has(edge.to));assert(edge.label);}
 assert(b.coverage.length>0,"Coverage must be declared");
 if(b.status==="accepted")assert(!b.gaps.some(g=>g.includes("未照合")),"Accepted dossier cannot contain unresolved core coverage");
 if(b.status==="draft")assert(b.gaps.length>0,"Draft must disclose unresolved work");
}
assert(seen.size>0);
console.log("Reading library validation passed:",seen.size,"dossiers");
