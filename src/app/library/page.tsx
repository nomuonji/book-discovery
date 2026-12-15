import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { collectionPageNode, breadcrumbListNode } from "@/lib/jsonld";
import { readingLibrary } from "@/lib/reading-library";
import { LibraryBookCard } from "@/components/LibraryBookCard";
import "./library.css";
import { LibrarySearch } from "./LibrarySearch";
import { dossierBookRecord } from "@/lib/reading-library-catalog";

const description = "未読でも、本の大筋と大事なところを短時間でつかめる読書ガイド。あらすじ、重要ポイント、登場人物、詳しい解説を続けて読めます。";
export const metadata = buildMetadata({title:"書籍の要旨・あらすじ・読解ガイド｜書籍理解ライブラリ",description,path:"/library",robots:{index:readingLibrary.some(b=>b.status!=="draft"),follow:true}});

export default function LibraryPage() {
  const recent = [...readingLibrary].reverse();
  const shelves = [
    {id:"literature", title:"物語・文学", hint:"小説、戯曲、詩", books:recent.filter(book => book.kind === "fiction" || book.slug === "khayyam-rubaiyat")},
    {id:"ideas", title:"考え方を読む", hint:"思想、歴史、実用書", books:recent.filter(book => book.kind !== "fiction" && book.slug !== "khayyam-rubaiyat")},
  ].filter(shelf => shelf.books.length);
  return <div className="library-shell reading-interior library-index">
    <JsonLd data={[collectionPageNode({name:"書籍理解ライブラリ",description,path:"/library",numberOfItems:readingLibrary.length}),breadcrumbListNode([{name:"ホーム",path:"/"},{name:"書籍理解ライブラリ",path:"/library"}])]} />
    <nav className="library-breadcrumb"><Link href="/">ホーム</Link> / 書籍理解ライブラリ</nav>
    <header className="reading-interior-masthead library-index-masthead"><span>THE READING ROOM / BOOK GUIDES</span><h1>書籍解説</h1><p>書籍解説 — まだ読んでいない本も、まずは大筋と大事なところから。気になった一冊を詳しく読み、次の本へ。</p><div className="library-masthead-links"><span>{recent.length}作品の解説</span><Link href="/books/">すべての本を探す ↗</Link><Link href="/paths/">読書パスを見る ↗</Link></div></header>
    {shelves.length ? <LibrarySearch shelves={shelves.map(shelf=>({...shelf,books:shelf.books.map(book=>{const {catalog,isbn}=dossierBookRecord(book);return {id:book.slug,search:[book.title,book.author,book.slug,isbn,book.seo.primaryKeyword,...book.seo.keywords.map(k=>k.keyword),catalog?.title,catalog?.author,catalog?.titleJa,catalog?.authorJa].filter(Boolean).join(" "),card:<LibraryBookCard book={book}/>};})}))}/> : <p className="library-note">現在公開できる読解ガイドはありません。</p>}
  </div>;
}
