import Link from "next/link";
import { notFound } from "next/navigation";
import { readingLibrary, findReadingDossier, EMPTY_LIBRARY_SLUG, type ReadingDossier } from "@/lib/reading-library";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { webPageNode, breadcrumbListNode } from "@/lib/jsonld";
import "../library.css";

type Props = {params: Promise<{slug:string}>};
export function generateStaticParams(){return readingLibrary.length ? readingLibrary.map(book=>({slug:book.slug})) : [{slug:EMPTY_LIBRARY_SLUG}];}
export const dynamicParams = false;
export async function generateMetadata({params}:Props) {
  const book=findReadingDossier((await params).slug);
  if(!book) return buildMetadata({title:"公開準備中",description:"現在公開できる書籍の読解ガイドはありません。各作品について原典と解説内容の確認を進め、品質基準を満たしたものから公開します。",path:"/library",robots:{index:false,follow:false}});
  return {...buildMetadata({title:book.seo.title,description:book.seo.description,path:"/library/"+book.slug,robots:{index:book.status==="accepted",follow:true}}),keywords:book.seo.keywords.filter(k=>k.role==="primary"||k.role==="secondary").map(k=>k.keyword)};
}
function Sources({book,refs}:{book:ReadingDossier;refs:string[]}) {
  return <span className="library-cites" aria-label="対応する出典">{refs.map(ref=><a key={ref} href={"#source-"+ref}>[{book.sources.findIndex(s=>s.id===ref)+1}]</a>)}</span>;
}
export default async function ReadingPage({params}:Props) {
  const slug=(await params).slug;
  const book=findReadingDossier(slug);
  if(!book){if(slug===EMPTY_LIBRARY_SLUG && !readingLibrary.length)return <article className="library-shell"><h1>公開準備中</h1><Link href="/library/">ライブラリへ戻る</Link></article>;notFound();}
  const workScope=book.workScope;
  const chapterCard=(ch:ReadingDossier["chapterCoverage"][number])=><details className="library-card" key={ch.part} data-chapter={ch.part} data-state={ch.state}><summary className="cursor-pointer"><span className="library-kicker block">{ch.part} / {ch.state==="partial"?"部分解説":ch.state==="verified"?"確認済":"未確認"}</span><strong className="block mt-1">{ch.title}</strong></summary><p>{ch.note}<Sources book={book} refs={ch.refs}/></p>{ch.sectionIds.length>0&&<ul>{ch.sectionIds.map(id=><li key={id}><a className="library-link" href={"#section-"+id}>{book.sections.find(s=>s.id===id)?.heading}</a></li>)}</ul>}</details>;
  const heading = `${book.author}『${book.title}』${book.kind==="fiction"?"のあらすじ・登場人物・考察":"の要旨と解説"}`;
  const path = "/library/"+book.slug;
  const timeline = book.timeline ?? [];
  const comparisons = book.comparisons ?? [];
  const claims = book.claimEvidence ?? [];
  const groups = book.relationGroups ?? [];
  const themes = book.themeGroups ?? [];
  const sectionById = new Map(book.sections.map((s,i)=>[s.id,{section:s,index:i}]));
  const renderSection = (s:ReadingDossier["sections"][number],i:number,grouped=false)=><div className="library-prose" key={s.id} id={"section-"+s.id}><span className="library-kicker">{String(i+1).padStart(2,"0")} / {s.stance}</span>{grouped?<h4>{s.heading}</h4>:<h3>{s.heading}</h3>}<p>{s.body}<Sources book={book} refs={s.refs}/></p></div>;
  const nameOf = (id:string) => book.concepts.find(c=>c.id===id)?.name ?? id;
  const relationList = <div className="library-map" role="group" aria-label="概念・人物間の関係一覧">{book.relations.map(r=><div className="library-edge" key={r.from+"-"+r.to}><a href={"#concept-"+r.from}>{nameOf(r.from)}</a><span>{r.label}<Sources book={book} refs={r.refs}/><span aria-hidden="true"> →</span></span><a href={"#concept-"+r.to}>{nameOf(r.to)}</a></div>)}</div>;
  const readingContent = <>
    <nav aria-label="ページ内目次" className="library-toc">{[["reasoning","論証の流れ"],["concepts","概念・人物辞典"],...(timeline.length ? [["timeline","物語の時系列"]] : []),["map","関係図"],["arguments","論点解説"],...(comparisons.length ? [["comparisons","対立する読解"]] : []),["quiz","理解確認"],...(claims.length ? [["claim-evidence","主張と根拠"]] : []),["coverage","本全体の構成"],["chapters","章別確認範囲"],["sources","出典・未確認範囲"]].map(([id,label])=><a key={id} href={"#"+id}>{label}</a>)}</nav>
    <section id="start"><h2>まず、ここから読む</h2><p>この本の中心的な問いを理解するための入口です。論証をたどった後、気になった概念や章に進めます。</p><div className="library-grid">{[{id:"reasoning",title:"01　どういう論理なのか",description:"問題設定から結論、成立限界までを追う。"},{id:"concepts",title:"02　用語と関係をつかむ",description:"固有の概念を具体例と関係図で確認する。"},{id:"arguments",title:"03　論点を深く読む",description:"著者の主張、批評、編集上の分析を区別して読む。"}].map(item=><a className="library-card block" key={item.id} href={"#"+item.id}><strong>{item.title}</strong><p>{item.description}</p></a>)}</div></section>
    <section id="reasoning"><h2>論証の流れ</h2>{book.arguments.map(arg=><article key={arg.id}><h3>{arg.title}</h3><ol className="library-argument">{arg.steps.map((step,i)=><li key={i}><strong>{step.label}</strong><p>{step.text}<Sources book={book} refs={step.refs}/></p></li>)}</ol><p className="library-note">{arg.limit}<Sources book={book} refs={arg.refs}/></p></article>)}</section>
    {themes.length>0 && <div className="library-theme-guide" aria-label="作品全体を横断する読解ルート"><h2>関心から選ぶ読解ルート</h2><p>全巻を貫くテーマから読む順番を選べます。章の順番で読みたい場合は章別案内へ。</p><div className="library-grid">{themes.map(g=><a className="library-card block" key={g.id} href={"#theme-"+g.id}><span className="library-kicker">{g.sectionIds.length}論点</span><h3>{g.title}</h3><p>{g.summary}</p></a>)}</div><a className="library-link" href="#chapters">章別の読解案内へ</a></div>}
    <section id="concepts"><h2>{book.kind==="fiction"?"登場人物とそれぞれの動機":"交換様式と主要概念を理解する"}</h2><div className="library-grid">{book.concepts.map(c=><div className="library-card" key={c.id} id={"concept-"+c.id}><span className="library-kicker">{c.name}</span><h3>{c.label}</h3><p>{c.explanation}<Sources book={book} refs={c.refs}/></p><p className="library-example"><strong>理解のための例：</strong>{c.example}</p></div>)}</div></section>
    <section id="map"><h2>{book.kind==="fiction"?"人物相関図":"概念の関係図"}</h2><p>矢印はラベルに記した関係を表し、必ずしも時間順・因果関係ではありません。</p>{groups.length > 0 && <div className="library-hubs">{groups.map(g=><article className="library-card library-hub" key={g.id}><h3>{g.title}</h3><p>{g.note}</p><a className="library-hub-center" href={"#concept-"+g.center}>{nameOf(g.center)}</a><div className="library-hub-branches">{g.members.map(m=><div key={m} className="library-hub-branch">{book.relations.filter(r=>(r.from===g.center && r.to===m)||(r.to===g.center && r.from===m)).map(r=><p key={r.from+"-"+r.to}><strong aria-label={r.from===g.center?"中心からの関係":"中心への関係"}>{r.from===g.center?"↓":"↑"}</strong> {r.label}<Sources book={book} refs={r.refs}/></p>)}<a href={"#concept-"+m}>{nameOf(m)}</a></div>)}</div></article>)}</div>}{groups.length > 0 ? <details className="library-fold" id="relation-details"><summary>全{book.relations.length}件の関係を一覧で確認</summary>{relationList}</details> : relationList}</section>
    {timeline.length > 0 && <section id="timeline"><h2>あらすじと出来事の意味</h2><p>作品の主題に関わる転換点に限定しています。出来事の記述と読解を区別します。</p><ol className="library-argument">{timeline.map(item=><li key={item.id}><span className="library-kicker">{item.when}</span><p>{item.event}<Sources book={book} refs={item.refs}/></p><p className="library-example"><strong>読解：</strong>{item.meaning}</p></li>)}</ol></section>}
    <section id="arguments"><h2>{book.kind==="fiction"?"作品の考察":"主要論点の解説"}</h2>{themes.length>0?themes.map(g=><div className="library-theme" key={g.id} id={"theme-"+g.id} data-theme={g.id}><header><span className="library-kicker">{g.sectionIds.length}論点</span><h3>{g.title}</h3><p>{g.summary}<Sources book={book} refs={g.refs}/></p></header><nav aria-label={g.title+"の論点"} className="library-theme-index">{g.sectionIds.map(id=><a key={id} href={"#section-"+id}>{sectionById.get(id)?.section.heading}</a>)}</nav>{g.sectionIds.map(id=>{const item=sectionById.get(id);return item?renderSection(item.section,item.index,true):null;})}</div>):book.sections.map((s,i)=>renderSection(s,i))}</section>
    {comparisons.length > 0 && <section id="comparisons"><h2>対立する読解を比較する</h2>{comparisons.map(c=><article className="library-comparison" key={c.id}><h3>{c.title}</h3><p>{c.context}</p><div className="library-grid">{c.sides.map(s=><div className="library-card" key={s.label}><h4>{s.label}</h4><p><strong>本文から支持できる点：</strong>{s.support}</p><p><strong>この読みの限界：</strong>{s.limit}<Sources book={book} refs={s.refs}/></p></div>)}</div><p className="library-note"><strong>比較から見えること：</strong>{c.synthesis}<Sources book={book} refs={c.refs}/></p></article>)}</section>}
    <section id="quiz"><h2>自分の言葉で説明できるか</h2>{book.quiz.map(q=><details key={q.q} className="library-question"><summary>{q.q}</summary><p>{q.a}<Sources book={book} refs={q.refs}/></p></details>)}</section>
    <section id="coverage"><h2>本全体の構成と確認範囲</h2><p>部の名称は書誌・目次で確認。問いは編集上の整理で、章の結論とは区別しています。</p><div className="library-grid">{book.coverage.map(part=><article className="library-card" key={part.label}><span className="library-kicker">{part.state}</span><h3>{part.label}</h3><p>{part.question}<Sources book={book} refs={part.refs}/></p></article>)}</div></section>
    <section id="chapters"><h2>章別の読解案内</h2><p>目次から確認した章と、現在の解説の対応です。部分解説は原著の章全体の検証を意味しません。</p>{workScope?<><p className="library-note" data-work-coverage>全{workScope.volumes.length}巻・{workScope.parts.reduce((n,p)=>n+p.chapters,0)}章（別に序文{workScope.parts.length}件）／本文確認 {book.chapterCoverage.filter(ch=>ch.state!=="missing").length}区分 ／ 未確認 {book.chapterCoverage.filter(ch=>ch.state==="missing").length}区分</p>{workScope.volumes.map(v=>{const prefix=v.part===1?"前篇":"後篇";const chapters=book.chapterCoverage.filter(ch=>ch.part===prefix+" 序文"?v.first===1:ch.part.startsWith(prefix+" 第")&&Number(ch.part.match(/\d+/)?.[0])>=v.first&&Number(ch.part.match(/\d+/)?.[0])<=v.last);return <details className="library-fold" key={v.isbn} data-volume={v.isbn}><summary>{v.name} ／ 第{v.first}〜{v.last}章（未確認{chapters.filter(ch=>ch.state==="missing").length}区分）</summary><p>ISBN {v.isbn}<Sources book={book} refs={v.refs}/></p><div className="library-chapters">{chapters.map(chapterCard)}</div></details>})}</>:<div className="library-chapters">{book.chapterCoverage.map(chapterCard)}</div>}</section>
    {claims.length > 0 && <section id="claim-evidence"><h2>中核の主張を本文で確かめる</h2><p>解説中の重要な判断を、場面や批評の該当箇所と対応させています。</p>{claims.map(e=><article className="library-prose" key={e.id}><h3>{e.claim}</h3><p>{e.locator}<Sources book={book} refs={e.refs}/></p><a className="library-link" href={"#section-"+e.sectionId}>対応する解説へ</a></article>)}</section>}
    <section id="sources"><h2>出典と調査範囲</h2><ol className="library-sources">{book.sources.map(s=><li id={"source-"+s.id} key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a><p>{s.publisher} ／ {s.type} ／ 確認日 {s.checked}</p><p>{s.evidenceClass} ／ {s.accessNote}</p></li>)}</ol><h3>未確認・今後の調査</h3><ul className="library-gaps">{book.gaps.map(g=><li key={g}>{g}</li>)}</ul></section>
  </>;
  return <article className="library-shell library-article">
    <JsonLd data={[{...webPageNode({name:heading,description:book.seo.description,path}),about:{"@type":"Book",name:book.title,isbn:workScope?workScope.volumes.map(v=>v.isbn):book.isbn,author:{"@type":"Person",name:book.author}},keywords:book.seo.keywords.filter(k=>k.role==="primary"||k.role==="secondary").map(k=>k.keyword)},breadcrumbListNode([{name:"ホーム",path:"/"},{name:"書籍理解ライブラリ",path:"/library"},{name:book.title,path}])]} />
    <nav className="library-breadcrumb"><Link href="/">ホーム</Link> / <Link href="/library/">書籍理解ライブラリ</Link></nav>
    <header className="library-hero"><span className="library-kicker">READING DOSSIER / {book.status === "draft" ? "調査・査読中" : "検収済"}</span><h1>{heading}</h1><p>{book.author} ／ {book.edition} ／ {workScope?`全${workScope.volumes.length}巻（巻別ISBNは章別案内）`:`ISBN ${book.isbn}`}</p><h2>{book.question}</h2><p>{book.thesis}<Sources book={book} refs={book.thesisRefs}/></p><p>{book.seo.intro}</p></header>
    <aside className="library-note"><strong>調査範囲</strong> {book.scope} 原著の代替ではなく、確認できた資料に基づく理解の手引きです。</aside>
    {book.kind === "fiction" ? <details className="library-spoiler"><summary>ネタバレを含む解説を開く（結末・人物関係・理解確認）</summary>{readingContent}</details> : readingContent}
    <Link className="library-link" href="/library/">← ライブラリへ戻る</Link>
  </article>;
}
