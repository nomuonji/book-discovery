"use client";

import { useEffect } from "react";

// A reader following a fragment explicitly asks to reveal that material,
// even if the target is nested inside a spoiler or evidence disclosure.
export function LibraryHashNavigation(){
  useEffect(()=>{
    let frame=0;
    const reveal=()=>{
      let id:string;
      try{id=decodeURIComponent(window.location.hash.slice(1));}catch{return;}
      if(!id)return;
      const target=document.getElementById(id);
      if(!target?.closest(".library-article"))return;
      let changed=false;
      for(let parent=target.parentElement;parent;parent=parent.parentElement){
        if(parent instanceof HTMLDetailsElement&&!parent.open){
          parent.open=true;changed=true;
        }
      }
      if(changed)target.scrollIntoView({block:"start"});
    };
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(reveal);};
    const onClick=(event:MouseEvent)=>{
      const anchor=event.target instanceof Element?event.target.closest("a[href^='#']"):null;
      if(anchor?.closest(".library-article")&&!event.defaultPrevented&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&event.button===0)schedule();
    };
    schedule();
    window.addEventListener("hashchange",schedule);
    document.addEventListener("click",onClick);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener("hashchange",schedule);document.removeEventListener("click",onClick);};
  },[]);
  return null;
}
