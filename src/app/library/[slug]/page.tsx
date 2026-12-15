import Link from "next/link";
import { notFound } from "next/navigation";
import { readingLibrary, findReadingDossier, type ReadingDossier } from "@/lib/reading-library";
import { buildMetadata } from "@/lib/seo";
import "../library.css";

type Props = {params: Promise<{slug:string}>};
export function generateStaticParams(){return readingLibrary.map(book=>({slug:book.slug}));}
export const dynamicParams = false;
export async function generateMetadata({params}:Props) {
  const book=findReadingDossier((await params).slug);
  if(!book) return {title:"Not found"};
  return buildMetadata({title:book.title+"｜書籍理解ライブラリ",description:book.question,path:"/library/"+book.slug,robots:{index:false,follow:true}});
}
function Sources({book,refs}:{book:ReadingDossier;refs:string[]}) {
  return <span className="library-cites" aria-label="対応する出典">{refs.map(ref=><a key={ref} href={"#source-"+ref}>[{book.sources.findIndex(s=>s.id===ref)+1}]</a>)}</span>;
}
export default async function ReadingPage({params}:Props) {
  const book=findReadingDossier((await params).slug);
  if(!book) notFound();
  return <article className="library-shell library-article">
    <nav className="library-breadcrumb"><Link href="/">ホーム</Link> / <Link href="/library/">書籍理解ライブラリ</Link></nav>
    <header className="library-hero"><span className="library-kicker">READING DOSSIER / {book.status === "draft" ? "調査・査読中" : "検収済"}</span><h1>{book.title}</h1><p>{book.author} ／ {book.edition} ／ ISBN {book.isbn}</p><h2>{book.question}</h2><p>{book.thesis}<Sources book={book} refs={["publisher","interview"]}/></p></header>
    <aside className="library-note"><strong>調査範囲</strong> {book.scope} 原著の代替ではなく、確認できた資料に基づく理解の手引きです。</aside>
    <nav aria-label="ページ内目次" className="library-toc">{[["coverage","本全体の構成"],["concepts","概念辞典"],["map","関係図"],["arguments","論点解説"],["quiz","理解確認"],["sources","出典・未確認範囲"]].map(([id,label])=><a key={id} href={"#"+id}>{label}</a>)}</nav>
    <section id="coverage"><h2>本全体の構成と確認範囲</h2><p>部の名称は2015年版の書誌で確認。問いは編集上の整理で、章の結論とは区別しています。</p><div className="library-grid">{book.coverage.map(part=><article className="library-card" key={part.label}><span className="library-kicker">{part.state}</span><h3>{part.label}</h3><p>{part.question}<Sources book={book} refs={part.refs}/></p></article>)}</div></section>
    <section id="concepts"><h2>交換様式を理解する</h2><div className="library-grid">{book.concepts.map(c=><div className="library-card" key={c.id} id={"concept-"+c.id}><span className="library-kicker">{c.name}</span><h3>{c.label}</h3><p>{c.explanation}<Sources book={book} refs={c.refs}/></p><p className="library-example"><strong>理解のための例：</strong>{c.example}</p></div>)}</div></section>
    <section id="map"><h2>交換様式と近代社会の関係</h2><p>方向は歴史の必然的な進行ではなく、理論上の課題を表す。</p><div className="library-map" role="group" aria-label="交換様式と社会構成体の関係">{book.relations.map(r=><div className="library-edge" key={r.from+"-"+r.to}><a href={"#concept-"+r.from}>{book.concepts.find(c=>c.id===r.from)?.name}</a><span>{r.label}<Sources book={book} refs={r.refs}/><span aria-hidden="true"> →</span></span><a href={"#concept-"+r.to}>{book.concepts.find(c=>c.id===r.to)?.name}</a></div>)}</div></section>
    <section id="arguments"><h2>論点を順に読む</h2>{book.sections.map((s,i)=><div className="library-prose" key={s.id}><span className="library-kicker">{String(i+1).padStart(2,"0")} / {s.stance}</span><h3>{s.heading}</h3><p>{s.body}<Sources book={book} refs={s.refs}/></p></div>)}</section>
    <section id="quiz"><h2>自分の言葉で説明できるか</h2>{book.quiz.map(q=><details key={q.q} className="library-question"><summary>{q.q}</summary><p>{q.a}<Sources book={book} refs={q.refs}/></p></details>)}</section>
    <section id="sources"><h2>出典と調査範囲</h2><ol className="library-sources">{book.sources.map(s=><li id={"source-"+s.id} key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a><p>{s.publisher} ／ {s.type} ／ 確認日 {s.checked}</p></li>)}</ol><h3>未確認・今後の調査</h3><ul className="library-gaps">{book.gaps.map(g=><li key={g}>{g}</li>)}</ul></section>
    <Link className="library-link" href="/library/">← ライブラリへ戻る</Link>
  </article>;
}
