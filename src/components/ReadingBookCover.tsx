"use client";
import { useState } from "react";

// Try the identified edition first. A catalog cover is explicitly identified as a different possible edition.
// Missing/blocked remote images never leave a broken image icon or pretend to be the actual cover.
export function ReadingBookCover({title,author,editionCover,catalogCover}:{title:string;author:string;editionCover?:string;catalogCover?:string}) {
  const [attempt,setAttempt]=useState(0);
  const [loaded,setLoaded]=useState<string>();
  const sources=[...new Set([editionCover,catalogCover].filter((url):url is string=>!!url))];
  const source=sources[attempt];
  return <div className="library-cover" data-library-cover>
    <div className="library-cover-art">
      <span>THE READING ROOM</span><strong>{title}</strong><small>{author}</small>
    </div>
    {source && <img key={source} src={source} alt={title+"の書影（"+(source===editionCover?"対象版":"書棚収録版・異なる版の場合あり")+"）"} width={160} height={224} loading="lazy" decoding="async" style={{opacity:loaded===source?1:0}} onError={()=>setAttempt(n=>n+1)} onLoad={event=>{if(event.currentTarget.naturalWidth<=2||event.currentTarget.naturalHeight<=2)setAttempt(n=>n+1);else setLoaded(source)}} />}
  </div>;
}
