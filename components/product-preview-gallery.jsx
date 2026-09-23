'use client';

import {useCallback,useEffect,useRef,useState} from 'react';

const dimensions={width:1489,height:2105};

function PreviewImage({image,className='',onOpen}){
 const [failed,setFailed]=useState(false),[retry,setRetry]=useState(0);
 const src=retry?`${image.src}?retry=${retry}`:image.src;
 if(failed)return <div className={`strength-image-fallback ${className}`} role="status"><strong>Preview could not load</strong><span>The file details remain available below.</span><button type="button" onClick={()=>{setFailed(false);setRetry(value=>value+1)}}>Try image again</button></div>;
 const content=<><img src={src} {...dimensions} loading="lazy" decoding="async" alt={image.alt} onError={()=>setFailed(true)}/>{onOpen&&<span className="strength-image-zoom" aria-hidden="true">View large ↗</span>}</>;
 return onOpen?<button type="button" className={`strength-image-button ${className}`} onClick={onOpen} aria-label={`Open high-resolution preview: ${image.alt}`}>{content}</button>:<div className={`strength-image-static ${className}`}>{content}</div>;
}

export function ProductPreviewGallery({items,variant='strength',eyebrow='REAL PAGES · ONE USEFUL JOB EACH',heading='See what you will actually use',intro='Open any preview for the high-resolution page. Use the arrow keys or swipe to move through the finished files.'}){
 const [active,setActive]=useState(null),[zoom,setZoom]=useState(1),touchStart=useRef(null),closeRef=useRef(null),dialogRef=useRef(null),openerRef=useRef(null);
 const close=useCallback(()=>{setActive(null);setZoom(1);requestAnimationFrame(()=>openerRef.current?.focus())},[]);
 const move=useCallback(direction=>{setZoom(1);setActive(current=>current===null?null:(current+direction+items.length)%items.length)},[items.length]);
 const changeZoom=useCallback(direction=>setZoom(current=>Math.min(2,Math.max(1,current+direction*.5))),[]);
 useEffect(()=>{
  if(active===null)return;
  const previousOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  closeRef.current?.focus();
  const onKey=event=>{
   if(event.key==='Escape'){event.preventDefault();close()}
   if(event.key==='ArrowLeft'){event.preventDefault();move(-1)}
   if(event.key==='ArrowRight'){event.preventDefault();move(1)}
   if(event.key==='+'||event.key==='='){event.preventDefault();changeZoom(1)}
   if(event.key==='-'){event.preventDefault();changeZoom(-1)}
   if(event.key==='0'){event.preventDefault();setZoom(1)}
   if(event.key==='Tab'){
    const focusable=[...(dialogRef.current?.querySelectorAll('button:not([disabled])')||[])];
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
   }
  };
  window.addEventListener('keydown',onKey);
  return()=>{document.body.style.overflow=previousOverflow;window.removeEventListener('keydown',onKey)};
 },[active,changeZoom,close,move]);
 const open=(index,event)=>{openerRef.current=event.currentTarget;setZoom(1);setActive(index)};
 const swipeStart=event=>{touchStart.current=event.changedTouches[0]?.clientX??null};
 const swipeEnd=event=>{if(touchStart.current===null)return;const delta=(event.changedTouches[0]?.clientX??touchStart.current)-touchStart.current;if(Math.abs(delta)>45)move(delta<0?1:-1);touchStart.current=null};
 const current=active===null?null:items[active];
 const defaultFeature=!items.some(item=>item.feature);
 return <section className={`store-preview-section strength-sample preview-${variant}`} aria-labelledby="preview-heading"><span className="eyebrow">{eyebrow}</span><h2 id="preview-heading">{heading}</h2><p>{intro}</p><div className="strength-preview-grid">{items.map((item,index)=><figure className={`strength-preview-card strength-preview-${item.kind}${item.feature||(defaultFeature&&index===0)?' strength-preview-feature':''}`} key={item.title}><div className="strength-preview-image">{item.images?<div className="strength-preview-compare">{item.images.map(image=><div key={image.src}><span>{image.badge}</span><PreviewImage image={image} onOpen={event=>open(index,event)}/></div>)}</div>:<PreviewImage image={{src:item.image,alt:item.alt}} onOpen={event=>open(index,event)}/>}</div><figcaption><span className="strength-preview-label">{item.label}</span><strong>{item.title}</strong><span>{item.caption}</span><small><b>{item.format}</b><span>{item.file}</span><span>{item.pages}</span></small></figcaption></figure>)}</div>{current&&<div className="strength-lightbox" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)close()}}><div ref={dialogRef} className="strength-lightbox-dialog" role="dialog" aria-modal="true" aria-labelledby="strength-lightbox-title" aria-describedby="strength-lightbox-help" onTouchStart={swipeStart} onTouchEnd={swipeEnd}><header><div><span>{current.label} · {current.format}</span><h3 id="strength-lightbox-title">{current.title}</h3><p>{current.file} · {current.pages}</p><small id="strength-lightbox-help">Arrow keys change pages. + and − zoom. 0 resets.</small></div><button ref={closeRef} type="button" onClick={close} aria-label="Close image preview">Close ×</button></header><div className={`strength-lightbox-stage${current.images?' is-comparison':''}${zoom>1?' is-zoomed':''}`} style={{'--preview-zoom':zoom}}>{(current.images||[{src:current.image,alt:current.alt}]).map(image=><figure key={image.src}>{image.badge&&<figcaption>{image.badge}</figcaption>}<PreviewImage image={image}/></figure>)}</div><footer><button type="button" onClick={()=>move(-1)} aria-label="Previous preview">← Previous</button><div className="strength-lightbox-zoom" role="group" aria-label="Image zoom"><button type="button" onClick={()=>changeZoom(-1)} disabled={zoom<=1} aria-label="Zoom out">−</button><button type="button" onClick={()=>setZoom(1)} aria-label={`Reset zoom, currently ${Math.round(zoom*100)} percent`}>{Math.round(zoom*100)}%</button><button type="button" onClick={()=>changeZoom(1)} disabled={zoom>=2} aria-label="Zoom in">+</button></div><span>{active+1} of {items.length}</span><button type="button" onClick={()=>move(1)} aria-label="Next preview">Next →</button></footer></div></div>}</section>;
}
