import assert from "node:assert/strict";
import { getBookPurchaseLinks } from "../src/lib/amazon";
import contemporary from "../src/data/categories/contemporary-fiction.json";
import nonfiction from "../src/data/categories/nonfiction.json";
import philosophy from "../src/data/categories/philosophy.json";

const little = contemporary.books.find(b => b.slug === "a-little-life");
const breath = nonfiction.books.find(b => b.slug === "when-breath-becomes-air");
const fanon = philosophy.books.find(b => b.slug === "black-skin-white-masks");
assert.ok(little && breath && fanon, "existing bibliographic fixtures must be present");

const littleLinks = getBookPurchaseLinks(little);
assert.equal(littleLinks.domestic.label, "Amazon.co.jpで英語版を探す");
assert.equal(new URL(littleLinks.domestic.href).searchParams.get("k"), "A Little Life Hanya Yanagihara");
assert.equal(new URL(littleLinks.domestic.href).searchParams.get("tag"), "kokeniwa-22");

const breathLinks = getBookPurchaseLinks(breath);
assert.equal(breathLinks.domestic.label, "Amazon.co.jpで日本語版を探す");
assert.equal(new URL(breathLinks.domestic.href).searchParams.get("k"), breath.titleJa + " " + breath.authorJa);

const fanonLinks = getBookPurchaseLinks(fanon);
assert.equal(fanonLinks.domestic.label, "Amazon.co.jpで本を探す");
assert.equal(new URL(fanonLinks.domestic.href).searchParams.get("k"), fanon.titleJa + " " + fanon.authorJa);
assert.equal(new URL(fanonLinks.international.href).searchParams.get("k"), "Peau noire, masques blancs Frantz Fanon");
assert.ok(!fanonLinks.international.label.includes("英語版"));
assert.equal(new URL(fanonLinks.international.href).searchParams.get("tag"), null);

const direct = getBookPurchaseLinks({ ...fanon, asin: "0123456789" });
assert.equal(direct.domestic.href, "https://www.amazon.co.jp/dp/0123456789?tag=kokeniwa-22");
assert.equal(direct.domestic.label, "Amazon.co.jpで商品を見る");
assert.ok(!getBookPurchaseLinks({ ...fanon, editionNoteJa: "版未確認" }).domestic.label.includes("日本語版"));
console.log("verify-purchase-links: edition labels, search queries and existing affiliate attribution OK");
