import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { readingLibrary } from "@/lib/reading-library";
import "./library.css";

export const metadata = buildMetadata({title:"書籍の要旨・あらすじ・読解ガイド｜書籍理解ライブラリ",description:"思想書の概念・論証、文学作品のあらすじ・人物相関・考察を出典とともに読む資料室。",path:"/library",robots:{index:readingLibrary.some(b=>b.status==="accepted"),follow:true}});

export default function LibraryPage() {
  return <div className="library-shell">
    <nav className="library-breadcrumb"><Link href="/">ホーム</Link> / 書籍理解ライブラリ</nav>
    <header className="library-hero"><span className="library-kicker">THE READING ROOM / 01</span><h1>書籍理解ライブラリ</h1><p className="library-kicker">本のなかに、もう一つの世界。</p><p>書籍紹介の先へ。中心となる問いから、概念のつながり、論理、批評までを読むための資料室です。</p></header>
    <section aria-labelledby="collection"><h2 id="collection">収録作品</h2><p className="library-note">調査中の資料は完成版と区別して表示します。</p>
    <div className="library-grid">{readingLibrary.map(book=><article key={book.slug} className="library-card"><span className="library-kicker">{book.kind === "nonfiction" ? "思想・ノンフィクション" : "文学"} / {book.status === "draft" ? "調査・査読中" : "検収済"}</span><h3><Link href={"/library/"+book.slug+"/"}>{book.title}</Link></h3><p>{book.author} · {book.edition}</p><p>{book.seo.description}</p><Link className="library-link" href={"/library/"+book.slug+"/"}>解説を読む →</Link></article>)}</div></section>
  </div>;
}
