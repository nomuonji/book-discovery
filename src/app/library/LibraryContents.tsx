"use client";
import { useEffect, useRef, useState } from "react";

export function LibraryContents({items}:{items:{id:string;label:string}[]}) {
  const ref=useRef<HTMLElement>(null);
  const [active,setActive]=useState(items[0]?.id);
  useEffect(()=>{
    const article=ref.current?.closest<HTMLElement>(".library-article");
    const header=document.querySelector<HTMLElement>("body > header.sticky");
    if(!article)return;
    let frame=0;
    const measure=()=>{
      const top=Math.ceil(header?.getBoundingClientRect().height??80);
      article.style.setProperty("--library-header-height",top+"px");
      const nav=ref.current;
      const offset=top+(window.innerWidth<900?(nav?.getBoundingClientRect().height??0):0)+28;
      let current=items[0]?.id;
      for(const item of items){const node=document.getElementById(item.id);if(node&&node.getBoundingClientRect().top<=offset)current=item.id;}
      setActive(current);
    };
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);};
    const observer=new ResizeObserver(schedule);
    if(header)observer.observe(header);
    if(ref.current)observer.observe(ref.current);
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule);
    measure();
    return()=>{observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);};
  },[items]);
  useEffect(()=>{
    if(window.innerWidth>=900)return;
    const list=ref.current?.querySelector<HTMLElement>(".library-contents-links");
    const link=list?.querySelector<HTMLElement>('[aria-current="location"]');
    if(list&&link){
      const a=link.getBoundingClientRect(),b=list.getBoundingClientRect();
      if(a.left<b.left||a.right>b.right)list.scrollLeft+=a.left-b.left-(b.width-a.width)/2;
    }
  },[active]);
  return <nav ref={ref} className="library-toc library-contents" aria-label="ページ内目次"><strong>目次</strong><div className="library-contents-links">{items.map(item=><a key={item.id} href={"#"+item.id} aria-current={active===item.id?"location":undefined}>{item.label}</a>)}</div></nav>;
}
