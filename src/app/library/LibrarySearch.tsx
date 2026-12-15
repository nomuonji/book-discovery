"use client";
import { useState, type ReactNode } from "react";
type Shelf={id:string;title:string;hint:string;books:{id:string;search:string;card:ReactNode}[]};
const normalize=(s:string)=>s.normalize("NFKC").toLowerCase().replace(/[\s・･]/g,"");
export function LibrarySearch({shelves}:{shelves:Shelf[]}) {
  const [query,setQuery]=useState("");
  const [kind,setKind]=useState("all");
  const tokens=query.trim().split(/\s+/).filter(Boolean).map(normalize);
  const filtered=shelves.map(s=>({...s,books:s.books.filter(b=>(kind==="all"||kind===s.id)&&tokens.every(t=>normalize(b.search).includes(t)))}));
  const total=filtered.reduce((n,s)=>n+s.books.length,0);
  return <>
    <div className="library-search"><label htmlFor="library-query">書籍解説を探す</label><div className="library-search-controls"><input id="library-query" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="本の題名・著者・キーワード" autoComplete="off"/><select aria-label="ジャンル" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">すべてのジャンル</option>{shelves.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></div><p role="status" data-library-result-count>{total}作品{query||kind!=="all"?"が見つかりました":"の解説"}</p></div>
    {total>0?<nav aria-label="本棚から選ぶ" className="library-shelf-nav">{filtered.filter(s=>s.books.length).map(s=><a key={s.id} href={"#"+s.id}><strong>{s.title}</strong><span>{s.hint} · {s.books.length}作品</span></a>)}</nav>:<p className="library-note">一致する書籍解説がありません。別の題名・著者名を試してください。</p>}
    {filtered.filter(s=>s.books.length).map(s=><section key={s.id} id={s.id} aria-labelledby={s.id+"-title"}><h2 id={s.id+"-title"}>{s.title}</h2><div className="library-shelf-grid">{s.books.map(b=><div key={b.id} className="library-search-card">{b.card}</div>)}</div></section>)}
  </>;
}
