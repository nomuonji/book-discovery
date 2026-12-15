import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { collectionPageNode, breadcrumbListNode } from "@/lib/jsonld";
import { readingLibrary } from "@/lib/reading-library";
import "./library.css";

const description = "思想書の主要概念と論証、文学作品のあらすじと人物相関、対立する解釈を出典に基づいて解説する読書資料室。各作品の調査範囲も明示し、原著を読むための手引きを提供します。";
export const metadata = buildMetadata({title:"書籍の要旨・あらすじ・読解ガイド｜書籍理解ライブラリ",description,path:"/library",robots:{index:readingLibrary.some(b=>b.status!=="draft"),follow:true}});

export default function LibraryPage() {
  return <div className="library-shell">
    <JsonLd data={[collectionPageNode({name:"書籍理解ライブラリ",description,path:"/library",numberOfItems:readingLibrary.length}),breadcrumbListNode([{name:"ホーム",path:"/"},{name:"書籍理解ライブラリ",path:"/library"}])]} />
    <nav className="library-breadcrumb"><Link href="/">ホーム</Link> / 書籍理解ライブラリ</nav>
    <header className="library-hero"><span className="library-kicker">THE READING ROOM / 01</span><h1>書籍理解ライブラリ</h1><p className="library-kicker">本のなかに、もう一つの世界。</p><p>書籍紹介の先へ。中心となる問いから、概念のつながり、論理、批評までを読むための資料室です。</p></header>
    <section aria-labelledby="collection"><h2 id="collection">収録作品</h2><p className="library-note">{readingLibrary.length===0?"現在公開できる読解ガイドはありません。":"確認範囲と出典を各解説に明示しています。"}</p>
    <div className="library-grid">{readingLibrary.map(book=><article key={book.slug} className="library-card"><span className="library-kicker">{book.kind === "nonfiction" ? "思想・ノンフィクション" : "文学"} / {book.status === "accepted" ? "確認済" : book.status === "published" ? "公開版・確認範囲あり" : "制作中"}</span><h3><Link href={"/library/"+book.slug+"/"}>{book.title}</Link></h3><p>{book.author} · {book.edition}</p><p>{book.seo.description}</p><Link className="library-link" href={"/library/"+book.slug+"/"}>解説を読む →</Link></article>)}</div></section>
  </div>;
}
