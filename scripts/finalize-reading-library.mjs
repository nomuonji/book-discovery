import assert from "node:assert/strict";
import {existsSync,readdirSync,readFileSync,rmSync} from "node:fs";
import {join,resolve} from "node:path";

const root=resolve("out");
const library=join(root,"library");
const dataDir=resolve("src/data/reading-library");
const books=readdirSync(dataDir).filter(n=>n.endsWith(".json")).map(n=>JSON.parse(readFileSync(join(dataDir,n),"utf8")));
const preview=process.env.READING_LIBRARY_PREVIEW==="1";
const expected=books.filter(b=>preview||b.status!=="draft");
const published=books.filter(b=>b.status!=="draft");
const reserved="unpublished-library";
const sitemap=readFileSync(join(root,"sitemap.xml"),"utf8");
const listing=readFileSync(join(library,"index.html"),"utf8");

// The empty-library placeholder exists solely to satisfy static generation.
// Remove all artifacts for that single reserved route, never real book content.
for(const name of readdirSync(library)) {
  if(name===reserved||name.startsWith(reserved+".")){
    rmSync(join(library,name),{recursive:true,force:true});
  }
}
const hasPage=b=>existsSync(join(library,b.slug,"index.html"));
for(const b of books){
  const shouldExport=expected.some(x=>x.slug===b.slug);
  assert.equal(hasPage(b),shouldExport,"Export boundary mismatch: "+b.slug);
  assert.equal(listing.includes('href="/library/'+b.slug+'/"'),shouldExport,"Listing boundary mismatch: "+b.slug);
  assert.equal(sitemap.includes("https://books.antonbase.com/library/"+b.slug+"/"),b.status!=="draft","Sitemap boundary mismatch: "+b.slug);
  if(!shouldExport){
    assert(!readdirSync(library).some(n=>n===b.slug||n.startsWith(b.slug+".")),"Draft artifact leaked: "+b.slug);
  }else{
    const html=readFileSync(join(library,b.slug,"index.html"),"utf8");
    assert.equal(/<meta name="robots" content="[^"]*noindex/.test(html),b.status==="draft","Robots boundary mismatch: "+b.slug);
    if(b.status!=="draft"){
      assert.equal((html.match(/<section\b[^>]*\bid="quick-overview"/g)??[]).length,1,"Published books need a short overview: "+b.slug);
    }
  }
}
assert.equal(sitemap.includes("<loc>https://books.antonbase.com/library/</loc>"),published.length>0,"Library sitemap boundary");
const home=readFileSync(join(root,"index.html"),"utf8");
assert.equal(home.includes('href="/library/"'),expected.length>0,"Home navigation boundary");
console.log(JSON.stringify({readingLibraryExport:preview?"editorial-preview":"production",exported:expected.length,excluded:books.length-expected.length,published:published.length,accepted:books.filter(b=>b.status==="accepted").length}));
