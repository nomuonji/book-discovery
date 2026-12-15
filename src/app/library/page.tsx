import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { collectionPageNode, breadcrumbListNode } from "@/lib/jsonld";
import { readingLibrary } from "@/lib/reading-library";
import { LibraryBookCard } from "@/components/LibraryBookCard";
import "./library.css";

const description = "未読でも、本の大筋と大事なところを短時間でつかめる読書ガイド。文学作品の結末、詳しい解説、図解、出典は必要なときだけ開けます。";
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
    <header className="reading-interior-masthead library-index-masthead"><span>THE READING ROOM / BOOK GUIDES</span><h1>一冊の、奥へ。</h1><p>書籍解説 — まだ読んでいない本も、まずは大筋と大事なところから。気になった一冊を詳しく読み、次の本へ。</p><div className="library-masthead-links"><span>{recent.length}作品の解説</span><Link href="/books/">すべての本を探す ↗</Link><Link href="/paths/">読書パスを見る ↗</Link></div></header>
    {shelves.length ? <nav aria-label="本棚から選ぶ" className="library-shelf-nav">{shelves.map(shelf => <a key={shelf.id} href={"#" + shelf.id}><strong>{shelf.title}</strong><span>{shelf.hint} · {shelf.books.length}作品</span></a>)}</nav> : <p className="library-note">現在公開できる読解ガイドはありません。</p>}
    {shelves.map(shelf => <section key={shelf.id} id={shelf.id} aria-labelledby={shelf.id + "-title"}>
      <h2 id={shelf.id + "-title"}>{shelf.title}</h2>
      <div className="library-shelf-grid">{shelf.books.map(book => <LibraryBookCard key={book.slug} book={book}/>)}</div>
    </section>)}
  </div>;
}
