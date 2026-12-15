import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, mkdir, stat, readdir } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const root=resolve("out");
const types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=createServer(async(req,res)=>{
  try {
    const p=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    let target=resolve(root,"."+p+(p.endsWith("/")?"index.html":""));
    if(!target.startsWith(root+sep))throw Error("invalid path");
    if(!p.endsWith("/") && (await stat(target)).isDirectory()){res.writeHead(308,{location:p+"/"});res.end();return;}
    const b=await readFile(target);
    res.writeHead(200,{"content-type":types[extname(target)]??"application/octet-stream"});res.end(b);
  } catch {res.writeHead(404);res.end("Not found");}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const base="http://127.0.0.1:"+server.address().port;
const dataDir=resolve("src/data/reading-library");
const dossiers=new Map(await Promise.all((await readdir(dataDir)).filter(f=>f.endsWith(".json")).map(async f=>{const b=JSON.parse(await readFile(resolve(dataDir,f),"utf8"));return [b.slug,b];})));
let browser;
try {
  await mkdir("reading-library-check",{recursive:true});
  browser=await chromium.launch();
  for(const width of [390,1280]){
    const page=await browser.newPage({viewport:{width,height:900}});
    await page.route("**/*",route=>route.request().url().startsWith(base)?route.continue():route.abort());
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    const queryBook=[...dossiers.values()].find(book=>book.slug==="cervantes-don-quixote");
    if(queryBook){await page.goto(base+"/books/?q="+encodeURIComponent(queryBook.title));await page.locator("[data-guide-search-results]").waitFor();assert.equal(await page.locator(`[data-guide-search-link][href="/library/${queryBook.slug}/"]`).count(),1);}
    const listing=await page.goto(base+"/library/");
    assert.equal(listing.status(),200);
    const shelfNav=page.getByRole("navigation",{name:"本棚から選ぶ"});
    if(await shelfNav.count()){
      assert(await shelfNav.isVisible());
      const categoryLinks=await shelfNav.getByRole("link").all();
      assert(categoryLinks.length>0);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      for(const categoryLink of categoryLinks){
        const target=await categoryLink.getAttribute("href");
        await categoryLink.click();
        assert.equal(new URL(page.url()).hash,target);
        assert(await page.locator(target+" h2").isVisible());
        assert(await page.locator(target+" article a").count()>0);
      }
      await page.goto(base+"/library/");
    }
    assert.equal(await page.locator("[data-library-card]").count(),dossiers.size);
    assert.equal(await page.locator("[data-library-card] [data-library-cover]").count(),dossiers.size);
    const links=await page.locator('main a[href^="/library/"]').evaluateAll(anchors=>[...new Set(anchors.map(a=>a.getAttribute("href")).filter(h=>/^\/library\/[a-z0-9-]+\/$/.test(h)))]);
    assert.deepEqual([...links].sort(),[...dossiers.keys()].map(slug=>"/library/"+slug+"/").sort(),"Library links must match all registered dossiers");
    for(const href of links){
      await page.goto(base+"/library/");
      const direct=await page.request.get(base+href);assert.equal(direct.status(),200);
      const noSlash=await page.request.get(base+href.slice(0,-1),{maxRedirects:0});assert.equal(noSlash.status(),308);assert.equal(noSlash.headers().location,href);
      await page.locator('main a[href="'+href+'"]').first().click();
      await page.waitForURL(url=>url.pathname.replace(/\/$/,"")===href.replace(/\/$/,""));
      await page.locator("main h1").waitFor();
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"),"https://books.antonbase.com"+href);
      const slug=href.split("/").filter(Boolean).at(-1);
      const seo=dossiers.get(slug);assert(seo,"Missing dossier for "+slug);
      assert((await page.title()).includes(seo.seo.title));
      assert.equal(await page.locator('meta[name="description"]').getAttribute("content"),seo.seo.description);
      assert.equal(await page.locator(".library-book-hero [data-library-cover]").count(),1);
      assert((await page.locator(".library-book-facts").textContent()).includes(seo.edition));
      const catalogLink=page.locator(".library-book-hero [data-catalog-link]");
      if(await catalogLink.count()){const target=await catalogLink.getAttribute("href");const response=await page.request.get(base+target);assert.equal(response.status(),200);assert((await response.text()).includes(`href="${href}"`),"Missing reciprocal guide link: "+target);}
      const keywords=await page.locator('meta[name="keywords"]').getAttribute("content");assert(keywords.includes(seo.seo.primaryKeyword));
      assert.equal((await page.locator('meta[name="robots"]').getAttribute("content")).includes("noindex"),seo.status==="draft");
      for(const target of seo.seo.targets)assert.equal(await page.locator("[id="+JSON.stringify(target.anchor)+"]").count(),1,"SEO target missing "+target.anchor);
      const sitemap=await (await page.request.get(base+"/sitemap.xml")).text();assert.equal(sitemap.includes("https://books.antonbase.com"+href),seo.status!=="draft");
      if(seo.workScope){const scope=page.locator(".library-scope");const detail=scope.locator("details.library-scope-details");assert.equal(await page.locator("main h1").textContent(),seo.title);assert((await scope.locator(":scope > p").textContent()).includes("原著の代替ではありません"));assert.equal(await detail.getAttribute("open"),null);assert.equal(await detail.locator("[data-reading-scope]").isVisible(),false);assert.equal(await detail.locator("[data-reading-scope]").textContent(),seo.scope);await detail.locator("summary").click();assert.equal(await detail.locator("[data-reading-scope]").isVisible(),true);await detail.locator("summary").click();assert.equal(await detail.getAttribute("open"),null);}
      const spoiler=page.locator("details.library-spoiler");
      const quick=page.locator("#quick-overview");
      const detailed=page.locator("details[data-reading-details]");
      const hasQuick=await quick.count()===1;
      const thesis=page.locator("[data-reading-thesis]");
      assert.equal(await thesis.count(),1);
      assert.equal((await thesis.textContent()).includes(seo.thesis),true);
      if(hasQuick){
        const lead=page.locator(".library-hero [data-quick-lead]");
        assert.equal(await lead.isVisible(),true);
        assert((await lead.textContent()).trim().length>0);
        assert.equal(await lead.evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector("#quick-overview"))&Node.DOCUMENT_POSITION_FOLLOWING)),true);
        assert.equal(await page.locator(".library-hero h2, .library-hero [data-reading-thesis]").count(),0);
        assert.equal(await detailed.getAttribute("open"),null);
        assert.equal(await page.locator(".library-toc").isVisible(),false);
        assert.equal(await page.locator("#sources").isVisible(),false);
      }
      if(seo.kind==="fiction"){
        assert((await page.locator("main h1").textContent()).includes(seo.title));
        assert.equal(await spoiler.getAttribute("open"),null);
        // Neither the conclusion-bearing thesis nor the full overview may leak before opt-in.
        assert.equal(await thesis.isVisible(),false);
        assert.equal(await page.locator(".library-hero [data-reading-thesis]").count(),0);
        assert.equal(await page.locator("#sources").isVisible(),false);
        if(hasQuick){
          assert.equal(await page.locator("[data-quick-lead]").textContent(),seo.seo.intro);
          assert.equal(await spoiler.locator("#quick-overview").count(),1);
          assert.equal(await quick.isVisible(),false);
        }
        await spoiler.locator(":scope > summary").click();
        assert.equal(await spoiler.getAttribute("open"),"");
        assert.equal(await thesis.isVisible(),!hasQuick);
      }else{
        assert.equal(await spoiler.count(),0);
        assert.equal(await page.locator(".library-hero [data-reading-thesis]").count(),hasQuick?0:1);
        assert.equal(await thesis.isVisible(),!hasQuick);
      }
      if(hasQuick){
        assert.equal(await quick.isVisible(),true);
        assert((await quick.locator("[data-quick-summary]").count())>=1);
        const pointCount=await quick.locator("ol > li").count();
        assert((await quick.locator("h2").allTextContents()).includes("押さえるべき"+pointCount+"つのポイント"));
        assert.equal(await thesis.isVisible(),false);
        await quick.locator('a[href="#start"]').click();
        await thesis.waitFor({state:"visible"});
        assert.equal(await detailed.getAttribute("open"),"");
        assert.equal(new URL(page.url()).hash,"#start");
        assert.equal(await page.locator("#start [data-reading-question]").textContent(),seo.question);
      }
      await page.locator("#sources").waitFor();
      if(seo.kind==="fiction"){assert.equal(await page.locator("#timeline ol li").count(),seo.timeline.length);assert.equal(await page.locator("#timeline").isVisible(),true);if(seo.comparisons?.length)assert.equal(await page.locator("#comparisons .library-comparison").count(),seo.comparisons.length);if(seo.claimEvidence?.length)assert.equal(await page.locator("#claim-evidence .library-prose").count(),seo.claimEvidence.length);if(seo.relationGroups?.length)assert.equal(await page.locator(".library-hub-center").count(),seo.relationGroups.length);}
      if(seo.timelineSummary?.length){const summaries=page.locator("#timeline [data-summary-part]");assert.equal(await summaries.count(),seo.timelineSummary.length);for(const [i,s] of seo.timelineSummary.entries()){const node=summaries.nth(i);assert.equal(await node.getAttribute("data-summary-part"),s.part);assert((await node.textContent()).includes(s.text));for(const id of s.refs)assert.equal(await node.locator('a[href="#source-'+id+'"]').count(),1);}}
      for(const c of seo.concepts){for(const id of c.sectionIds??[]){assert.equal(await page.locator('#concept-'+c.id+' a[href="#section-'+id+'"]').count(),1);assert.equal(await page.locator('#section-'+id+' a[href="#concept-'+c.id+'"]').count(),1);}}
      const linkedConcept=seo.concepts.find(c=>c.sectionIds?.length);if(linkedConcept){const target="#concept-"+linkedConcept.id,section="#section-"+linkedConcept.sectionIds[0];await page.locator(target+' a[href="'+section+'"]').click();assert.equal(new URL(page.url()).hash,section);await page.locator(section+' a[href="'+target+'"]').click();assert.equal(new URL(page.url()).hash,target);}
      if(seo.comparisons?.length){
        const index=page.locator("#comparisons > nav a");assert.deepEqual(await index.evaluateAll(els=>els.map(el=>el.getAttribute("href"))),seo.comparisons.map(c=>"#comparison-"+c.id));
        for(const c of seo.comparisons){const comp=page.locator("#comparison-"+c.id);assert.equal(await comp.count(),1);for(const id of c.sectionIds??[]){assert.equal(await comp.locator('a[href="#section-'+id+'"]').count(),1);assert.equal(await page.locator('#section-'+id+' a[href="#comparison-'+c.id+'"]').count(),1);}}
        const linked=seo.comparisons.find(c=>c.sectionIds?.length);if(linked){const target="#comparison-"+linked.id,section="#section-"+linked.sectionIds[0];await index.filter({hasText:linked.title}).click();assert.equal(new URL(page.url()).hash,target);await page.locator(target+' a[href="'+section+'"]').click();assert.equal(new URL(page.url()).hash,section);await page.locator(section+' a[href="'+target+'"]').click();assert.equal(new URL(page.url()).hash,target);}
      }
      if(seo.themeGroups?.length){
        const themes=page.locator("#arguments [data-theme]");assert.equal(await themes.count(),seo.themeGroups.length);
        assert.equal(await page.locator(".library-theme-guide a[href^=\"#theme-\"]").count(),seo.themeGroups.length);
        for(const g of seo.themeGroups){const group=page.locator("#theme-"+g.id);assert.deepEqual(await group.locator(".library-prose[id]").evaluateAll(els=>els.map(el=>el.id)),g.sectionIds.map(id=>"section-"+id));assert.deepEqual(await group.locator(".library-theme-index a").evaluateAll(els=>els.map(el=>el.getAttribute("href"))),g.sectionIds.map(id=>"#section-"+id));}
        const first=seo.themeGroups[0];await page.locator(".library-theme-guide a[href=\"#theme-"+first.id+"\"]").click();assert.equal(new URL(page.url()).hash,"#theme-"+first.id);
        await page.locator("#theme-"+first.id+" .library-theme-index a").first().click();assert.equal(new URL(page.url()).hash,"#section-"+first.sectionIds[0]);
      }
      if(seo.themeGroups?.length && seo.claimEvidence?.length){
        // A direct link must reveal both the spoiler and the nested evidence group.
        const evidence=seo.claimEvidence.find(e=>seo.themeGroups.some(g=>g.sectionIds.includes(e.sectionId)));
        assert(evidence,"Missing themed evidence");
        const target="#evidence-"+evidence.id;
        await page.goto(base+href+target);
        await page.reload(); // Test a fresh document, not an already-open spoiler.
        await page.locator(target).waitFor({state:"visible"});
        if(seo.kind==="fiction")assert.equal(await page.locator("details.library-spoiler").getAttribute("open"),"");
        assert.equal(await page.locator(target).locator("xpath=ancestor::details[@data-evidence-theme]").getAttribute("open"),"");
        assert.equal(await page.locator(".library-evidence-group[open]").count(),1);
        await page.locator(target+" a[href='#section-"+evidence.sectionId+"']").click();
        assert.equal(new URL(page.url()).hash,"#section-"+evidence.sectionId);
        await page.locator("#section-"+evidence.sectionId).waitFor({state:"visible"});
        await page.locator("#section-"+evidence.sectionId+" a[href='"+target+"']").click();
        assert.equal(new URL(page.url()).hash,target);
        await page.locator(target).waitFor({state:"visible"});
        // No fragment: preserve the spoiler default, then explicitly choose an entry route.
        await page.goto(base+href);
        await page.reload();
        if(seo.kind==="fiction")assert.equal(await page.locator("details.library-spoiler").getAttribute("open"),null);
        if(hasQuick){
          assert.equal(await detailed.getAttribute("open"),null);
          if(seo.kind==="fiction")await spoiler.locator(":scope > summary").click();
          await detailed.locator(":scope > summary").click();
        }
        await page.locator(".library-entry-nav a[href='#chapters']").click();
        await page.locator("#chapters").waitFor({state:"visible"});
        if(seo.workScope){
          const summary=await page.locator("[data-work-coverage]").textContent();
          assert(summary.includes("全体確認 "+seo.chapterCoverage.filter(ch=>ch.state==="verified").length+"区分"));
          assert(summary.includes("部分解説 "+seo.chapterCoverage.filter(ch=>ch.state==="partial").length+"区分"));
        }else{
          assert.equal(await page.locator("#chapters details[data-chapter]").count(),seo.chapterCoverage.length);
        }
      }
      if(seo.workScope){
        const volumes=page.locator("#chapters details[data-volume]");
        assert.equal(await volumes.count(),seo.workScope.volumes.length);
        assert.equal(await page.locator("#chapters details[data-chapter]").count(),seo.chapterCoverage.length);
        assert.equal(await page.locator('#chapters details[data-state="missing"]').count(),seo.chapterCoverage.filter(ch=>ch.state==="missing").length);
        for(const v of seo.workScope.volumes){
          const fold=page.locator("#chapters details[data-volume="+JSON.stringify(v.isbn)+"]");
          assert.equal(await fold.getAttribute("open"),null);
          const chapter=fold.locator("details[data-chapter]").first();
          assert.equal(await chapter.isVisible(),false);
          await fold.locator(":scope > summary").click();
          assert.equal(await chapter.isVisible(),true);
          await fold.locator(":scope > summary").click();
        }
      }
      if(seo.frontMatterReading){
        const section=page.locator("#front-matter");assert.equal(await section.count(),1);
        await page.locator('.library-toc a[href="#front-matter"]').click();
        await section.waitFor({state:"visible"});
        assert((await section.locator("[data-front-matter-count]").textContent()).includes(seo.frontMatterReading.records.length+"区分"));
        assert.equal(await section.locator("[data-front-matter]").count(),seo.frontMatterReading.records.length);
        for(const part of ["前篇","後篇"]){
          const fold=section.locator("details[data-front-part="+JSON.stringify(part)+"]");
          assert.equal(await fold.getAttribute("open"),null);
          await fold.locator(":scope > summary").click();
          const items=seo.frontMatterReading.records.filter(r=>r.title.startsWith(part+"・"));
          assert.deepEqual(await fold.locator("[data-front-matter]").evaluateAll(els=>els.map(e=>e.getAttribute("data-front-matter"))),items.map(r=>r.title));
          for(const item of items){const card=fold.locator("[data-front-matter="+JSON.stringify(item.title)+"]");assert(await card.isVisible());assert((await card.textContent()).includes(item.first+"–"+item.last+"行"));assert.equal(await card.locator('a[href="#section-'+item.claimId+'"]').count(),1);}
          await fold.locator(":scope > summary").click();
        }
        await section.locator('details[data-front-part="前篇"] > summary').click();
        await section.locator('[data-front-matter]').first().locator('a[href="#section-prologue"]').click();
        assert.equal(new URL(page.url()).hash,"#section-prologue");
        await page.locator("#section-prologue").waitFor({state:"visible"});
      }else{assert.equal(await page.locator("#front-matter").count(),0);}
      if(slug==="capek-rur")assert.match(await page.locator("#concept-damon").textContent(),/原語版/);
      if(slug==="fitzgerald-great-gatsby")assert.equal(await page.locator("#chapters details").count(),9);
      if(seo.relationGroups?.length){
        const hubs=page.locator(".library-hubs");
        assert.equal(await hubs.evaluate(el=>getComputedStyle(el).alignItems),"start");
        assert.equal(await hubs.locator(".library-hub").count(),seo.relationGroups.length);
        if(width===1280){
          for(const hub of await hubs.locator(".library-hub").all()){
            if(await hub.locator(".library-hub-branch").count()>=6){
              const gridWidth=await hubs.evaluate(el=>el.getBoundingClientRect().width);
              const cardWidth=await hub.evaluate(el=>el.getBoundingClientRect().width);
              assert(Math.abs(gridWidth-cardWidth)<2,"Large hub must use full row");
            }
          }
        }
        const fold=page.locator("#relation-details");
        const edges=fold.locator(".library-edge");
        assert.equal(await fold.getAttribute("open"),null);
        assert.equal(await edges.first().isVisible(),false);
        const before=await page.evaluate(()=>document.documentElement.scrollHeight);
        await fold.locator("summary").click();
        assert.equal(await edges.count(),seo.relations.length);
        assert.equal(await edges.first().isVisible(),true);
        const after=await page.evaluate(()=>document.documentElement.scrollHeight);
        assert(after>before,"Collapsing relation list should reduce the default reading length");
        console.log(JSON.stringify({slug,width,defaultHeight:before,expandedHeight:after,savedPixels:after-before}));
        await fold.locator("summary").click();
        assert.equal(await edges.first().isVisible(),false);
        await page.locator("#map").screenshot({path:"reading-library-check/"+slug+"-"+width+"-map.png"});
        if(seo.comparisons?.length)await page.locator("#comparisons").screenshot({path:"reading-library-check/"+slug+"-"+width+"-comparisons.png"});
      }
      // Capture the reader viewport; very long dossiers can exhaust CI memory with full-page images.
      // The browser checks below still inspect every rendered anchor and the full document width.
      await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
      await page.screenshot({path:"reading-library-check/"+slug+"-"+width+"-initial.png"});
      const result=await page.evaluate(()=>{
        const anchors=[...document.querySelectorAll('main a[href^="#"]')];
        return {width:document.documentElement.scrollWidth,viewport:innerWidth,broken:anchors.filter(a=>!document.getElementById(decodeURIComponent(a.hash.slice(1)))).map(a=>a.hash)};
      });
      assert(result.width<=result.viewport+1,JSON.stringify({slug,...result}));
      if(width===390&&slug==="cervantes-don-quixote"){
        // The large source groups must wrap rather than widening the whole page.
        await page.setViewportSize({width:320,height:900});
        const narrow=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth}));
        assert(narrow.width<=narrow.viewport+1,JSON.stringify({slug,...narrow}));
        await page.setViewportSize({width,height:900});
      }
      assert.deepEqual(result.broken,[]);
      if(seo.quiz.some(q=>q.level)){
        const levels=["foundation","compare","synthesis"];
        assert.equal(await page.locator("#quiz details.library-question").count(),seo.quiz.length);
        for(const level of levels){const group=page.locator('[data-quiz-level="'+level+'"]');const questions=seo.quiz.filter(q=>q.level===level);assert.deepEqual(await group.locator("details").evaluateAll(els=>els.map(el=>el.id)),questions.map(q=>"quiz-"+q.id));}
        assert.equal(await page.locator("#quiz details[open]").count(),0);
        const question=seo.quiz.find(q=>q.level==="synthesis");const target=page.locator("#quiz-"+question.id);
        await page.locator('#quiz a[href="#quiz-level-synthesis"]').click();assert.equal(new URL(page.url()).hash,"#quiz-level-synthesis");
        assert.equal(await target.locator("p").isVisible(),false);await target.locator("summary").click();assert.equal(await target.locator("p").isVisible(),true);
        for(const q of seo.quiz){for(const id of q.sectionIds){assert.equal(await page.locator('#quiz-'+q.id+' a[href="#section-'+id+'"]').count(),1);}}
        const section="#section-"+question.sectionIds[0];await target.locator('a[href="'+section+'"]').click();assert.equal(new URL(page.url()).hash,section);
        await target.locator("summary").click();assert.equal(await target.getAttribute("open"),null);
      }
      const details=page.locator("#quiz details").first();
      await details.locator("summary").click();
      assert.equal(await details.getAttribute("open"),"");
      assert.deepEqual(errors,[]);
      await page.screenshot({path:"reading-library-check/"+slug+"-"+width+".png"});
    }
    await page.close();
  }
  console.log("Verified static routes, navigation, anchors, quiz interaction and viewport overflow");
} finally {await browser?.close();await new Promise(r=>server.close(r));}
