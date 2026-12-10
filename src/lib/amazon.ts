/**
 * Amazonアソシエイト リンクユーティリティ
 * アソシエイトID: kokeniwa-22
 */

import type { Book } from "@/types";

const ASSOCIATE_ID = "kokeniwa-22";
const AMAZON_JP = "https://www.amazon.co.jp";
const AMAZON_COM = "https://www.amazon.com";

/**
 * ASINからAmazonアフィリエイトリンクを生成
 */
export function getAmazonLink(asin: string): string {
  return `${AMAZON_JP}/dp/${asin}?tag=${ASSOCIATE_ID}`;
}

/**
 * 本のタイトルと著者からAmazon検索リンクを生成（ASINがない場合のフォールバック）
 * 日本語の邦題+著者名で検索し、該当商品が見つかりやすくする。
 */
export function getAmazonSearchLink(title: string, author: string, titleJa?: string, authorJa?: string): string {
  const jaTitle = titleJa || title;
  const jaAuthor = authorJa || author;
  const query = encodeURIComponent(`${jaTitle} ${jaAuthor}`);
  return `${AMAZON_JP}/s?k=${query}&tag=${ASSOCIATE_ID}`;
}

/**
 * Amazon.com（米国版）で原書（英語版）を検索するリンクを生成。
 * アソシエイトID未設定のためタグ無し。英語タイトル+著者名で検索する。
 */
export function getAmazonComSearchLink(titleEn: string, author: string): string {
  const query = encodeURIComponent(`${titleEn} ${author}`);
  return `${AMAZON_COM}/s?k=${query}`;
}

/**
 * Amazonアソシエイトのアトリビューション文言
 */
export const AMAZON_DISCLAIMER =
  "※Amazonのアソシエイトとして、読書の羅針盤は適格販売により収入を得ています。";

/** 既存書誌で日本語版と正式邦題の照合が済んだ作品。ASINの存在だけでは版言語を判定しない。 */
export function hasOfficialJapaneseTitle(book: Pick<Book, "slug" | "titleJa" | "editionNoteJa">): boolean {
  return book.slug === "when-breath-becomes-air" && Boolean(book.editionNoteJa) && !book.titleJa.includes("未確認");
}

type PurchaseBook = Pick<Book, "slug" | "title" | "titleJa" | "titleEn" | "author" | "authorJa" | "asin" | "editionNoteJa">;

export function getBookPurchaseLinks(book: PurchaseBook) {
  const confirmedJapanese = hasOfficialJapaneseTitle(book);
  const englishOnlyInVerifiedScope = book.slug === "a-little-life" && Boolean(book.editionNoteJa);
  // 確認済みの英語版案内には注記を含む仮邦題や未照合ASINを使わない。
  const domesticHref = englishOnlyInVerifiedScope
    ? getAmazonSearchLink(book.titleEn || book.title, book.author)
    : book.asin
      ? getAmazonLink(book.asin)
      : getAmazonSearchLink(book.title, book.author, book.titleJa, book.authorJa);
  const domesticLabel = englishOnlyInVerifiedScope
    ? "Amazon.co.jpで英語版を探す"
    : confirmedJapanese && !book.asin
      ? "Amazon.co.jpで日本語版を探す"
      : book.asin
        ? "Amazon.co.jpで商品を見る"
        : "Amazon.co.jpで本を探す";
  return {
    domestic: { href: domesticHref, label: domesticLabel },
    international: {
      href: getAmazonComSearchLink(book.titleEn || book.title, book.author),
      label: "Amazon.comで原題・英語題を検索",
    },
  };
}
