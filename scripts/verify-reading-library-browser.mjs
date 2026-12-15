import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const root=resolve("out");
const types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=createServer(async(req,res)=>{
  try {
    const p=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    const target=resolve(root,"."+p+(p.endsWith("/")?"index.html":""));
    if(!target.startsWith(root+sep))throw Error("invalid path");
    const b=await readFile(target);
    res.writeHead(200,{"content-type":types[extname(target)]??"application/octet-stream"});res.end(b);
  } catch {res.writeHead(404);res.end("Not found");}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const base="http://127.0.0.1:"+server.address().port;
let browser;
try {
  await mkdir("reading-library-check",{recursive:true});
  browser=await chromium.launch();
  for(const width of [390,1280]){
    const page=await browser.newPage({viewport:{width,height:900}});
    await page.route("**/*",route=>route.request().url().startsWith(base)?route.continue():route.abort());
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    const listing=await page.goto(base+"/library/");
    assert.equal(listing.status(),200);
    const link=page.locator('main a[href^="/library/"]').first();
    await link.click();
    await page.waitForURL("**/library/*/");
    await page.locator("main h1").waitFor();
    assert.match(await page.locator("main h1").textContent(),/世界史の構造/);
    const result=await page.evaluate(()=>{
      const anchors=[...document.querySelectorAll('main a[href^="#"]')];
      return {width:document.documentElement.scrollWidth,viewport:innerWidth,broken:anchors.filter(a=>!document.getElementById(decodeURIComponent(a.hash.slice(1)))).map(a=>a.hash)};
    });
    assert(result.width<=result.viewport+1,JSON.stringify(result));
    assert.deepEqual(result.broken,[]);
    const details=page.locator("main details").first();
    await details.locator("summary").click();
    assert.equal(await details.getAttribute("open"),"");
    assert.deepEqual(errors,[]);
    await page.screenshot({path:"reading-library-check/"+width+".png",fullPage:true});
    await page.close();
  }
  console.log("Verified static routes, navigation, anchors, quiz interaction and viewport overflow");
} finally {await browser?.close();await new Promise(r=>server.close(r));}
