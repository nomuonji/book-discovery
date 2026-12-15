"use client";
import { useEffect, useRef, useState } from "react";

// Use only known edition/catalog sources; never substitute an unrelated work.
export function ReadingBookCover({title,author,editionCover,catalogCover,priority=false}:{title:string;author:string;editionCover?:string;catalogCover?:string;priority?:boolean}) {
  const [attempt,setAttempt]=useState(0);
  const [loaded,setLoaded]=useState<string>();
  const ref=useRef<HTMLImageElement>(null);
  const sources=[...new Set([editionCover,catalogCover].filter((url):url is string=>!!url))];
  const source=sources[attempt];
  useEffect(()=>{
    const img=ref.current;
    if(img?.complete&&source){
      if(img.naturalWidth>2&&img.naturalHeight>2)setLoaded(source);
      else setAttempt(n=>n===attempt?n+1:n);
    }
  },[source,attempt]);
  return <div className="library-cover" data-library-cover data-cover-state={source?(loaded===source?"image":"loading"):"fallback"}>
    <div className="library-cover-art" aria-hidden={loaded===source&&!!source}><span>THE READING ROOM</span><strong>{title}</strong><small>{author}</small></div>
    {source && <img ref={ref} key={source} src={source} alt={title+"の書影（"+(source===editionCover?"対象版":"書棚収録版・異なる版の場合あり")+"）"} width={160} height={224} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"auto"} decoding="async" style={{opacity:loaded===source?1:0}} onError={()=>setAttempt(n=>n===attempt?n+1:n)} onLoad={event=>{if(event.currentTarget.naturalWidth<=2||event.currentTarget.naturalHeight<=2)setAttempt(n=>n===attempt?n+1:n);else setLoaded(source)}} />}
  </div>;
}
