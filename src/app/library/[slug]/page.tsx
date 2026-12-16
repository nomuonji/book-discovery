import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { readingLibrary, findReadingDossier, EMPTY_LIBRARY_SLUG, type ReadingDossier } from "@/lib/reading-library";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { webPageNode, breadcrumbListNode } from "@/lib/jsonld";
import "../library.css";
import { quickOverviews } from "@/lib/reading-quick-overviews";
import { LibraryHashNavigation } from "../LibraryHashNavigation";
import { LibraryContents } from "../LibraryContents";
import { ReadingBookCover } from "@/components/ReadingBookCover";
import { dossierBookRecord } from "@/lib/reading-library-catalog";
import { getAmazonSearchLink, AMAZON_DISCLAIMER } from "@/lib/amazon";

type Props = {params: Promise<{slug:string}>};
export function generateStaticParams(){return readingLibrary.length ? readingLibrary.map(book=>({slug:book.slug})) : [{slug:EMPTY_LIBRARY_SLUG}];}
export const dynamicParams = false;
export async function generateMetadata({params}:Props) {
  const book=findReadingDossier((await params).slug);
  if(!book) return buildMetadata({title:"公開準備中",description:"現在公開できる書籍の読解ガイドはありません。各作品について原典と解説内容の確認を進め、品質基準を満たしたものから公開します。",path:"/library",robots:{index:false,follow:false}});
  return {...buildMetadata({title:book.seo.title,description:book.seo.description,path:"/library/"+book.slug,robots:{index:book.status!=="draft",follow:true}}),keywords:book.seo.keywords.filter(k=>k.role==="primary"||k.role==="secondary").map(k=>k.keyword)};
}
function Sources({book,refs}:{book:ReadingDossier;refs:string[]}) {
  return <sup className="library-cites" aria-label="対応する出典">{refs.map(ref=><a key={ref} href={"#source-"+ref}>[{book.sources.findIndex(s=>s.id===ref)+1}]</a>)}</sup>;
}
export default async function ReadingPage({params}:Props) {
  const slug=(await params).slug;
  const book=findReadingDossier(slug);
  if(!book){if(slug===EMPTY_LIBRARY_SLUG && !readingLibrary.length)return <article className="library-shell"><h1>公開準備中</h1><Link href="/library/">ライブラリへ戻る</Link></article>;notFound();}
  const {catalog,isbn,editionCover,bibliography}=dossierBookRecord(book);
  const workScope=book.workScope;
  const frontMatter=book.frontMatterReading;
  const chapterCard=(ch:ReadingDossier["chapterCoverage"][number])=><details className="library-card" key={ch.part} data-chapter={ch.part} data-state={ch.state}><summary className="cursor-pointer"><span className="library-kicker block">{ch.part} / {ch.state==="partial"?"部分解説":ch.state==="verified"?"確認済":"未確認"}</span><strong className="block mt-1">{ch.title}</strong></summary><p>{ch.note}<Sources book={book} refs={ch.refs}/></p>{ch.sectionIds.length>0&&<ul>{ch.sectionIds.map(id=><li key={id}><a className="library-link" href={"#section-"+id}>{book.sections.find(s=>s.id===id)?.heading}</a></li>)}</ul>}</details>;
  const isCollection = book.timelineMode === "collection";
  const heading = `${book.author}『${book.title}』${isCollection?"の短編案内と考察":book.kind==="fiction"?"のあらすじ・登場人物・考察":"の要旨と解説"}`;
  const path = "/library/"+book.slug;
  const timeline = book.timeline ?? [];
  const comparisons = book.comparisons ?? [];
  const conceptsBySection = new Map<string,typeof book.concepts>();
  for(const c of book.concepts){for(const id of c.sectionIds??[]){conceptsBySection.set(id,[...(conceptsBySection.get(id)??[]),c]);}}
  const comparisonsBySection = new Map<string,typeof comparisons>();
  for(const c of comparisons){for(const id of c.sectionIds??[]){comparisonsBySection.set(id,[...(comparisonsBySection.get(id)??[]),c]);}}
  const claims = book.claimEvidence ?? [];
  const groups = book.relationGroups ?? [];
  const themes = book.themeGroups ?? [];
  const sectionById = new Map(book.sections.map((s,i)=>[s.id,{section:s,index:i}]));
  const quizLevels = [{id:"foundation",title:"基礎：出来事と人物",prompt:"誰が、何を望み、何が起きたかを思い出す。"},{id:"compare",title:"比較：二つの場面をつなぐ",prompt:"共通点・相違点と、両方の根拠を説明する。"},{id:"synthesis",title:"応用：根拠と解釈を吟味する",prompt:"自分の説明を組み立て、断定できない点も挙げる。"}];
  const gradedQuiz = book.quiz.length>0 && book.quiz.every(q=>!!q.level);
  const renderQuiz = (q:ReadingDossier["quiz"][number])=><details key={q.id??q.q} className="library-question" id={q.id?"quiz-"+q.id:undefined}><summary>{q.q}</summary><p>{q.a}<Sources book={book} refs={q.refs}/></p>{!!q.sectionIds?.length&&<nav className="library-section-links" aria-label="解答の関連解説">{q.sectionIds.map(id=><a key={id} href={"#section-"+id}>{sectionById.get(id)?.section.heading}</a>)}</nav>}</details>;
  const evidenceBySection = new Map<string,typeof claims>();
  for(const claim of claims){const previous=evidenceBySection.get(claim.sectionId)??[];evidenceBySection.set(claim.sectionId,[...previous,claim]);}
  const themeBySection = new Map(themes.flatMap(g=>g.sectionIds.map(id=>[id,g] as const)));
  const renderSection = (s:ReadingDossier["sections"][number],i:number,grouped=false)=><div className="library-prose" key={s.id} id={"section-"+s.id}><span className="library-kicker">{String(i+1).padStart(2,"0")} / {s.stance}</span>{grouped?<h4>{s.heading}</h4>:<h3>{s.heading}</h3>}<p>{s.body}<Sources book={book} refs={s.refs}/></p>{(evidenceBySection.has(s.id)||themeBySection.has(s.id)||comparisonsBySection.has(s.id)||conceptsBySection.has(s.id))&&<nav className="library-section-links" aria-label={s.heading+"の関連案内"}>{(evidenceBySection.get(s.id)??[]).map(e=><a key={e.id} href={"#evidence-"+e.id}>根拠を確認</a>)}{(conceptsBySection.get(s.id)??[]).map(c=><a key={"concept-"+c.id} href={"#concept-"+c.id}>{book.kind==="fiction"?"人物":"概念"}：{c.name}</a>)}{(comparisonsBySection.get(s.id)??[]).map(c=><a key={c.id} href={"#comparison-"+c.id}>比較：{c.title}</a>)}{themeBySection.has(s.id)&&<a href={"#theme-"+themeBySection.get(s.id)!.id}>テーマ内の目次へ</a>}</nav>}</div>;
  const nameOf = (id:string) => book.concepts.find(c=>c.id===id)?.name ?? id;
  const relationList = <div className="library-map" role="group" aria-label="概念・人物間の関係一覧">{book.relations.map(r=><div className="library-edge" key={r.from+"-"+r.to}><a href={"#concept-"+r.from}>{nameOf(r.from)}</a><span>{r.label}<Sources book={book} refs={r.refs}/><span aria-hidden="true"> →</span></span><a href={"#concept-"+r.to}>{nameOf(r.to)}</a></div>)}</div>;
  const renderEvidence = (e:typeof claims[number])=><article className="library-prose" key={e.id} id={"evidence-"+e.id}><h3>{e.claim}</h3><p>{e.locator}<Sources book={book} refs={e.refs}/></p><a className="library-link" href={"#section-"+e.sectionId}>対応する解説へ戻る</a></article>;
  const thesis = <p data-reading-thesis>{book.thesis}<Sources book={book} refs={book.thesisRefs}/></p>;
  const overview = quickOverviews[book.slug];
  const isFiction = book.kind === "fiction";
  // Fiction overview copy can disclose the ending. Keep only the existing teaser outside the spoiler.
  const quickRead = overview ? <section id="quick-overview" data-quick-overview className="!my-6 max-w-[760px]">
    <span className="library-kicker">短時間で全体を理解する</span>
    {isFiction&&<><h2>一言でいうと</h2><p className="text-xl font-bold leading-relaxed">{overview[0]}</p></>}
    <h2>{isFiction?"物語の全体像":"本の要旨"}</h2>
    {overview[1].split(/\n\s*\n/).map(text=>text.trim()).filter(Boolean).map((text,i)=><p key={i} data-quick-summary>{text}</p>)}
    <h2 className="!mt-6">押さえるべき{overview[2].length}つのポイント</h2>
    <ol className="library-argument">{overview[2].map(([label,body,id])=>{const item=sectionById.get(id);return <li key={id}><strong>{label}</strong><p>{body}</p>{item&&<a className="library-link text-sm" href={"#section-"+id}>詳しい解説・根拠</a>}</li>})}</ol>
    <p className="library-brief-source"><a className="library-link" href="#sources">この解説の出典・調査範囲</a></p>
    <a className="library-link" href="#start">さらに詳しく知りたい方へ ↓</a>
  </section> : null;
  const part0 = (timeline.length > 0 && <section id="timeline"><h2>{isCollection?"短編の並びと意味":"あらすじと出来事の意味"}</h2><p>{isCollection?"短編が並ぶ順を追います。一人の人物の時系列ではありません。":"作品の主題に関わる転換点に限定しています。出来事の記述と読解を区別します。"}</p>{!!book.timelineSummary?.length&&<div className="library-reading-summary" aria-label="全体のあらすじ">{book.timelineSummary.map(s=><div key={s.part} data-summary-part={s.part}><h3>{s.part}</h3><p>{s.text}<Sources book={book} refs={s.refs}/></p></div>)}</div>}<ol className="library-argument">{timeline.map(item=><li key={item.id}><span className="library-kicker">{item.when}</span><p>{item.event}<Sources book={book} refs={item.refs}/></p><p className="library-example"><strong>読解：</strong>{item.meaning}</p></li>)}</ol></section>);
  const part1 = (<section id="concepts"><h2>{book.kind==="fiction"?"登場人物とそれぞれの動機":book.slug==="khayyam-rubaiyat"?"詩のことばとイメージ":book.slug==="karatani-structure-of-world-history"?"交換様式と主要概念を理解する":"主要概念を理解する"}</h2><div className="library-grid">{book.concepts.map(c=><div className="library-card" key={c.id} id={"concept-"+c.id}><span className="library-kicker">{c.name}</span><h3>{c.label}</h3><p>{c.explanation}<Sources book={book} refs={c.refs}/></p><p className="library-example"><strong>理解のための例：</strong>{c.example}</p>{!!c.sectionIds?.length&&<nav className="library-section-links" aria-label={c.name+"の関連解説"}>{c.sectionIds.map(id=><a key={id} href={"#section-"+id}>{sectionById.get(id)?.section.heading}</a>)}</nav>}</div>)}</div></section>);
  const part2 = (<section id="map"><h2>{book.kind==="fiction"?"人物相関図":"概念の関係図"}</h2><p>矢印はラベルに記した関係を表し、必ずしも時間順・因果関係ではありません。</p>{groups.length > 0 && <div className="library-hubs">{groups.map(g=><article className="library-card library-hub" key={g.id}><h3>{g.title}</h3><p>{g.note}</p><a className="library-hub-center" href={"#concept-"+g.center}>{nameOf(g.center)}</a><div className="library-hub-branches">{g.members.map(m=><div key={m} className="library-hub-branch">{book.relations.filter(r=>(r.from===g.center && r.to===m)||(r.to===g.center && r.from===m)).map(r=><p key={r.from+"-"+r.to}><strong aria-label={r.from===g.center?"中心からの関係":"中心への関係"}>{r.from===g.center?"↓":"↑"}</strong> {r.label}<Sources book={book} refs={r.refs}/></p>)}<a href={"#concept-"+m}>{nameOf(m)}</a></div>)}</div></article>)}</div>}{groups.length > 0 ? <div className="library-relation-list" id="relation-details"><h3>関係の一覧（{book.relations.length}件）</h3>{relationList}</div> : relationList}</section>);
  const part3 = (<section id="start"><h2>{isFiction?"この作品が問いかけること":"この本が問いかけること"}</h2><h3 data-reading-question>{book.question}</h3>{thesis}</section>);
  const part4 = (<section id="reasoning"><h2>{isFiction?"物語から見えること":"著者の考え方・結論までの流れ"}</h2>{book.arguments.map(arg=><article key={arg.id}><h3>{arg.title}</h3><ol className="library-argument">{arg.steps.map((step,i)=><li key={i}><strong>{step.label}</strong><p>{step.text}<Sources book={book} refs={step.refs}/></p></li>)}</ol><p className="library-note">{arg.limit}<Sources book={book} refs={arg.refs}/></p></article>)}</section>);
  const part5 = (themes.length>0 && <div id="reading-routes" className="library-theme-guide" aria-label="作品全体を横断する読解ルート"><h2>関心から選ぶ読解ルート</h2><p>作品を貫くテーマから読む順番を選べます。章の順番で読みたい場合は章別案内へ。</p><div className="library-grid">{themes.map(g=><a className="library-card block" key={g.id} href={"#theme-"+g.id}><span className="library-kicker">{g.sectionIds.length}論点</span><h3>{g.title}</h3><p>{g.summary}</p></a>)}</div><a className="library-link" href="#chapters">章別の読解案内へ</a></div>);
  const part6 = (<section id="arguments"><h2>{book.kind==="fiction"?"作品の考察":"主要論点の解説"}</h2>{themes.length>0?themes.map(g=><div className="library-theme" key={g.id} id={"theme-"+g.id} data-theme={g.id}><header><span className="library-kicker">{g.sectionIds.length}論点</span><h3>{g.title}</h3><p>{g.summary}<Sources book={book} refs={g.refs}/></p></header><nav aria-label={g.title+"の論点"} className="library-theme-index">{g.sectionIds.map(id=><a key={id} href={"#section-"+id}>{sectionById.get(id)?.section.heading}</a>)}</nav>{g.sectionIds.map(id=>{const item=sectionById.get(id);return item?renderSection(item.section,item.index,true):null;})}</div>):book.sections.map((s,i)=>renderSection(s,i))}</section>);
  const part7 = (comparisons.length > 0 && <section id="comparisons"><h2>場面・論点・読解を比較する</h2><p>同じ人物の異なる行動や、対照的な判断、複数の批評を比べて読みます。</p><nav className="library-theme-index" aria-label="比較読解の目次">{comparisons.map(c=><a key={c.id} href={"#comparison-"+c.id}>{c.title}</a>)}</nav>{comparisons.map(c=><article className="library-comparison" key={c.id} id={"comparison-"+c.id}><h3>{c.title}</h3><p>{c.context}</p><div className="library-grid">{c.sides.map(s=><div className="library-card" key={s.label}><h4>{s.label}</h4><p><strong>根拠から支持できる点：</strong>{s.support}</p><p><strong>この読みの限界：</strong>{s.limit}<Sources book={book} refs={s.refs}/></p></div>)}</div><p className="library-note"><strong>比較から見えること：</strong>{c.synthesis}<Sources book={book} refs={c.refs}/></p>{!!c.sectionIds?.length&&<nav className="library-section-links" aria-label={c.title+"の対応する解説"}>{c.sectionIds.map(id=><a key={id} href={"#section-"+id}>{sectionById.get(id)?.section.heading}</a>)}<a href="#comparisons">比較読解の目次へ</a></nav>}</article>)}</section>);
  const part8 = (<section id="coverage"><h2>本全体の構成と確認範囲</h2><p>部の名称は書誌・目次で確認。問いは編集上の整理で、章の結論とは区別しています。</p><div className="library-grid">{book.coverage.map(part=><article className="library-card" key={part.label}><span className="library-kicker">{part.state}</span><h3>{part.label}</h3><p>{part.question}<Sources book={book} refs={part.refs}/></p></article>)}</div></section>);
  const part9 = (<section id="chapters"><h2>章別の読解案内</h2><p>目次から確認した章と、現在の解説の対応です。部分解説は原著の章全体の検証を意味しません。</p>{workScope?<><p className="library-note" data-work-coverage>全{workScope.volumes.length}巻・{workScope.parts.reduce((n,p)=>n+p.chapters,0)}章（別に序文{workScope.parts.length}件）／ 全体確認 {book.chapterCoverage.filter(ch=>ch.state==="verified").length}区分 ／ 部分解説 {book.chapterCoverage.filter(ch=>ch.state==="partial").length}区分 ／ 未確認 {book.chapterCoverage.filter(ch=>ch.state==="missing").length}区分</p>{workScope.volumes.map(v=>{const prefix=v.part===1?"前篇":"後篇";const chapters=book.chapterCoverage.filter(ch=>ch.part===prefix+" 序文"?v.first===1:ch.part.startsWith(prefix+" 第")&&Number(ch.part.match(/\d+/)?.[0])>=v.first&&Number(ch.part.match(/\d+/)?.[0])<=v.last);return <details className="library-fold" key={v.isbn} data-volume={v.isbn}><summary>{v.name} ／ 第{v.first}〜{v.last}章（未確認{chapters.filter(ch=>ch.state==="missing").length}区分）</summary><p>ISBN {v.isbn}<Sources book={book} refs={v.refs}/></p><div className="library-chapters">{chapters.map(chapterCard)}</div></details>})}</>:<div className="library-chapters">{book.chapterCoverage.map(chapterCard)}</div>}</section>);
  const part10 = (<section id="quiz"><h2>自分の言葉で説明できるか</h2>{gradedQuiz?<><p>先に自分で説明し、解答を開いて根拠と留保を確かめます。理解できなかった場合は、解答下の関連解説に戻れます。</p><nav className="library-theme-index" aria-label="理解確認の段階">{quizLevels.map(level=><a key={level.id} href={"#quiz-level-"+level.id}>{level.title}（{book.quiz.filter(q=>q.level===level.id).length}問）</a>)}</nav>{quizLevels.map(level=><div className="library-theme" key={level.id} id={"quiz-level-"+level.id} data-quiz-level={level.id}><h3>{level.title}</h3><p>{level.prompt}</p>{book.quiz.filter(q=>q.level===level.id).map(renderQuiz)}</div>)}</>:book.quiz.map(renderQuiz)}</section>);
  const part11 = (frontMatter && <section id="front-matter"><h2>巻頭資料の確認範囲</h2><p className="library-note" data-front-matter-count>章別台帳とは別に、公開翻刻で確認した{frontMatter.records.length}区分。初版現物の照合とは区別します。</p><p>{frontMatter.method}</p>{["前篇","後篇"].map(part=><details key={part} className="library-fold" data-front-part={part}><summary>{part}の巻頭資料（{frontMatter.records.filter(r=>r.title.startsWith(part+"・")).length}区分）</summary><div className="library-chapters">{frontMatter.records.filter(r=>r.title.startsWith(part+"・")).map(r=><article key={r.title} className="library-card" data-front-matter={r.title}><h3>{r.title}</h3><p>{r.finding}<Sources book={book} refs={[r.source]}/></p><p className="library-kicker">抽出本文 {r.first}–{r.last}行 ／ 確認日 {r.reviewedAt}</p><a className="library-link" href={"#section-"+r.claimId}>対応する解説へ</a></article>)}</div></details>)}</section>);
  const part12 = (claims.length > 0 && <section id="claim-evidence"><h2>中核の主張を本文で確かめる</h2><p>解説中の重要な判断を、場面や批評の該当箇所と対応させています。根拠の確認範囲は出典欄に記載しています。{book.status!=="accepted"&&" 確認できていない範囲は下記の出典・調査範囲に明記しています。"}</p>{themes.length>0?<>{themes.map(g=>{const items=claims.filter(e=>g.sectionIds.includes(e.sectionId));return items.length>0?<details className="library-fold library-evidence-group" key={g.id} data-evidence-theme={g.id}><summary>{g.title}の根拠（{items.length}件）</summary>{items.map(renderEvidence)}</details>:null;})}{claims.filter(e=>!themeBySection.has(e.sectionId)).map(renderEvidence)}</>:claims.map(renderEvidence)}</section>);
  const part13 = (<section id="sources"><h2>出典と調査範囲</h2>{workScope?<aside className="library-note library-scope" aria-label="調査範囲"><p><strong>調査範囲：</strong>全{workScope.volumes.length}巻・{workScope.parts.reduce((n,p)=>n+p.chapters,0)}章。{book.status!=="accepted"?"確認できた資料に基づく読解ガイドです。未確認範囲を以下に明示します。":"確認資料に基づく読解ガイドです。"} 原著の代替ではありません。</p><details className="library-scope-details"><summary>詳細な調査範囲と未確認事項</summary><p data-reading-scope>{book.scope}</p>{overview&&<p>{book.edition} ／ 巻別ISBNは章別案内</p>}</details></aside>:<aside className="library-note"><details className="library-scope-details"><summary>調査範囲・原著との違い</summary>{overview&&<p>{book.edition} ／ ISBN {book.isbn}</p>}<p>{book.scope} 原著の代替ではなく、確認できた資料に基づく理解の手引きです。</p></details></aside>}<ol className="library-sources">{book.sources.map(s=><li id={"source-"+s.id} key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a><p>{s.publisher} ／ {s.type} ／ 確認日 {s.checked}</p><p>{s.evidenceClass} ／ {s.accessNote}</p></li>)}</ol><h3>未確認・今後の調査</h3><ul className="library-gaps">{book.gaps.map(g=><li key={g}>{g}</li>)}</ul></section>);
  const contents = [
    ...(overview?[{id:"quick-overview",label:isFiction?"全体像・重要ポイント":"要旨・重要ポイント"}]:[]),
    ...(isFiction&&timeline.length?[{id:"timeline",label:isCollection?"短編案内":"あらすじ"}]:[]),
    ...(isFiction?[{id:"concepts",label:"登場人物"},{id:"map",label:"人物相関図"},{id:"start",label:"作品のテーマ"},{id:"reasoning",label:"物語の意味"}]:[{id:"start",label:"中心の問い"},{id:"reasoning",label:"考え方と結論"},{id:"concepts",label:"主要概念"},{id:"map",label:"概念の関係図"}]),
    ...(!isFiction&&timeline.length?[{id:"timeline",label:"出来事の流れ"}]:[]),
    ...(themes.length?[{id:"reading-routes",label:"テーマ別案内"}]:[]),
    {id:"arguments",label:isFiction?"考察":"詳しい解説"},
    ...(comparisons.length?[{id:"comparisons",label:"比較して読む"}]:[]),
    {id:"coverage",label:"本の構成"},{id:"chapters",label:"章別案内"},{id:"quiz",label:"理解確認"},
    ...(frontMatter?[{id:"front-matter",label:"巻頭資料"}]:[]),
    ...(claims.length?[{id:"claim-evidence",label:"解説の根拠"}]:[]),{id:"sources",label:"出典・調査範囲"}
  ];
  const readingContent = <>{(isFiction?[part0,part1,part2,part3,part4,part5,part6,part7,part8,part9,part10,part11,part12,part13]:[part3,part4,part1,part2,part0,part5,part6,part7,part8,part9,part10,part11,part12,part13]).map((part,i)=><Fragment key={i}>{part}</Fragment>)}</>;
  return <article className="library-shell reading-interior library-article">
    <LibraryHashNavigation />
    <JsonLd data={[{...webPageNode({name:heading,description:book.seo.description,path}),about:{"@type":"Book",name:book.title,isbn:workScope?workScope.volumes.map(v=>v.isbn):book.isbn,author:{"@type":"Person",name:book.author}},keywords:book.seo.keywords.filter(k=>k.role==="primary"||k.role==="secondary").map(k=>k.keyword)},breadcrumbListNode([{name:"ホーム",path:"/"},{name:"書籍理解ライブラリ",path:"/library"},{name:book.title,path}])]} />
    <nav className="library-breadcrumb"><Link href="/">ホーム</Link> / <Link href="/library/">書籍理解ライブラリ</Link></nav>
    <header className="library-hero library-book-hero">
      <div className="library-book-jacket"><ReadingBookCover title={book.title} author={book.author} editionCover={editionCover} catalogCover={catalog?.coverUrl} priority/><p>書影は別版の場合があります。</p></div>
      <div className="library-book-heading"><span className="reading-interior-kicker">BOOK GUIDE / {book.kind==="fiction"?"物語・文学":"思想・歴史・実用"}{book.status==="draft"?" / 制作中":""}</span><h1>{book.title}</h1><p className="library-hero-subtitle">{isFiction?(isCollection?"短編案内・考察":"あらすじ・登場人物・考察"):"要旨・重要ポイント・解説"}</p>
      <p className="library-book-byline">{book.author}{catalog&&<> ／ {catalog.country} ／ {catalog.year}年</>}</p>
      <dl className="library-book-facts"><div><dt>参照した版</dt><dd>{book.edition}</dd></div><div><dt>{workScope?"代表巻ISBN":"ISBN"}</dt><dd>{isbn}</dd></div>{catalog&&<div><dt>原題</dt><dd>{catalog.title}</dd></div>}</dl>
      <div className="library-card-actions library-book-actions">{catalog&&<Link className="library-primary-link" href={"/books/"+catalog.slug+"/"} data-catalog-link>作品情報・関連書籍</Link>}<a href={bibliography} target="_blank" rel="noopener noreferrer">書誌・所蔵</a><a href={getAmazonSearchLink(isbn,book.author)} target="_blank" rel="sponsored noopener noreferrer">Amazonで探す</a></div>
      <small className="library-book-disclaimer">{AMAZON_DISCLAIMER}</small>
      </div><div className="library-book-intro" id="overview"><h2>どんな本？</h2>{overview&&<p data-quick-lead className="library-book-lead">{isFiction?book.seo.intro:overview[0]}</p>}{!overview&&<p>{book.seo.intro}</p>}</div>
    </header>
    <div className="library-reading-layout">
      <LibraryContents items={contents}/>
      <div className="library-reading-body">
        {isFiction&&<p className="library-spoiler-notice" role="note">以下、物語の結末を含みます。</p>}
        {quickRead}
        {["natsume-sanshiro","natsume-sorekara","natsume-mon"].includes(book.slug)&&<section className="library-card" aria-label="前期三部作の読書案内"><h2>夏目漱石の前期三部作</h2><p>同じ登場人物の続編ではなく、迷い・選択・その後の生活という観点から比較できる三作品です。</p><ol>{[{slug:"natsume-sanshiro",title:"三四郎",summary:"学問・恋愛・社会の間で迷う青年"},{slug:"natsume-sorekara",title:"それから",summary:"恋愛を選び、生活の基盤を失う代助"},{slug:"natsume-mon",title:"門",summary:"過去の選択を抱え、静かに暮らす夫婦"}].filter(item=>readingLibrary.some(d=>d.slug===item.slug)).map(item=><li key={item.slug}>{item.slug===book.slug?<strong aria-current="page">{item.title}（この本）</strong>:<Link className="library-link" href={"/library/"+item.slug+"/"}>{item.title}</Link>} — {item.summary}</li>)}</ol></section>}
        {readingContent}
      </div>
    </div>
    <nav className="library-end-nav" aria-label="次の読書へ"><Link href="/library/">← ほかの書籍解説</Link>{catalog&&<Link href={"/books/"+catalog.slug+"/"}>この作品から次の本を探す →</Link>}<Link href="/paths/">読書パスを見る →</Link></nav>
  </article>;
}
