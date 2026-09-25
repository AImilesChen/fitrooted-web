'use client';

import {useCallback,useEffect,useMemo,useRef,useState} from 'react';

const dimensions={width:1489,height:2105};
const groups=[
 ['Read and choose',['start_here','guide','applied_guide','overview','knowledge_map','playbook']],
 ['Reading editions and dates',['mobile_edition','calendar']],
 ['Workbooks and plans',['workbook','restart_workbook','starter_sheets','planner','reference_cards']],
 ['Records and reviews',['tracker','learning_log','review','decision_log','activity_log','cardio_log']],
 ['Other included formats',['complete_edition','print_pack','spreadsheet']],
];

function PreviewImage({image,onOpen}){
 const [failed,setFailed]=useState(false),[retry,setRetry]=useState(0);
 const src=retry?`${image.src}?retry=${retry}`:image.src;
 if(failed)return <div className="strength-image-fallback" role="status"><strong>Preview could not load</strong><span>The file details remain available below.</span><button type="button" onClick={()=>{setFailed(false);setRetry(value=>value+1)}}>Try image again</button></div>;
 const content=<><img src={src} width={image.width||dimensions.width} height={image.height||dimensions.height} loading="lazy" decoding="async" alt={image.alt} onError={()=>setFailed(true)}/>{onOpen&&<span className="strength-image-zoom" aria-hidden="true">View sample ↗</span>}</>;
 return onOpen?<button type="button" className="strength-image-button" onClick={onOpen} aria-label={`Open ${image.alt}`}>{content}</button>:<div className="strength-image-static">{content}</div>;
}

function samplesByFile(items){
 const result=new Map();
 for(const item of items){
  const images=item.images||[{src:item.image,alt:item.alt,width:item.width,height:item.height}];
  const firstPage=Number(item.pages?.match(/\d+/)?.[0])||1;
  images.forEach((image,index)=>{
   const pageNumber=images.length>1?Number(item.pages?.match(/\d+/g)?.[index])||firstPage:firstPage;
   const page={...image,title:item.title,caption:item.caption,label:item.label,pageNumber};
   result.set(item.fileId,[...(result.get(item.fileId)||[]),page]);
  });
 }
 return result;
}

function editionNote(file){
 if(file.role==='complete_edition')return 'The same Kit content collected in one bookmarked PDF; inspect the separate source files above.';
 if(file.role==='print_pack')return 'A lower-ink US Letter printing format of the working pages shown above.';
 if(file.format==='XLSX')return 'Editable spreadsheet for planning and records. A PDF page image would not show its interactive worksheets.';
 return 'A sample page is not available for this file.';
}

export function ProductFilePreviewGallery({items,files,featuredFileIds=[],productTitle}){
 const [active,setActive]=useState(null),[zoom,setZoom]=useState(1);
 const touchStart=useRef(null),closeRef=useRef(null),dialogRef=useRef(null),openerRef=useRef(null);
 const pagesByFile=useMemo(()=>samplesByFile(items),[items]);
 const fileById=useMemo(()=>new Map(files.map(file=>[file.id,file])),[files]);
 const featured=featuredFileIds.map(fileId=>items.find(item=>item.fileId===fileId)).filter(Boolean);
 const previewablePdfs=files.filter(file=>file.format==='PDF'&&pagesByFile.has(file.id)).length;
 const currentPages=active?pagesByFile.get(active.fileId)||[]:[];
 const current=active?currentPages[active.index]:null;
 const currentFile=active?fileById.get(active.fileId):null;
 const isOpen=Boolean(active);
 const close=useCallback(()=>{setActive(null);setZoom(1);requestAnimationFrame(()=>openerRef.current?.focus())},[]);
 const move=useCallback(direction=>setActive(previous=>{
  if(!previous)return null;
  const pages=pagesByFile.get(previous.fileId)||[];
  return {...previous,index:Math.max(0,Math.min(pages.length-1,previous.index+direction))};
 }),[pagesByFile]);
 const changeZoom=useCallback(direction=>setZoom(value=>Math.min(2,Math.max(1,value+direction*.5))),[]);
 const open=(fileId,index,event)=>{openerRef.current=event.currentTarget;setZoom(1);setActive({fileId,index})};
 useEffect(()=>{
  if(!isOpen)return;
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
 },[isOpen,changeZoom,close,move]);
 const swipeStart=event=>{touchStart.current=event.changedTouches[0]?.clientX??null};
 const swipeEnd=event=>{if(touchStart.current===null)return;const delta=(event.changedTouches[0]?.clientX??touchStart.current)-touchStart.current;if(Math.abs(delta)>45)move(delta<0?1:-1);touchStart.current=null};

 return <section className="store-preview-section store-preview-refresh" aria-labelledby="preview-heading">
  <span className="eyebrow">LOOK INSIDE · REAL FILES</span>
  <h2 id="preview-heading">Explore more real pages.</h2>
  <p>The single page above introduces the Kit. These samples are labelled with their source files; open the full list to inspect samples from {previewablePdfs} of the {files.filter(file=>file.format==='PDF').length} PDFs.</p>
  <div className="store-featured-previews">
   {featured.map(item=>{
    const image=item.images?.[0]||{src:item.image,alt:item.alt,width:item.width,height:item.height};
    const file=fileById.get(item.fileId);
    const index=(pagesByFile.get(item.fileId)||[]).findIndex(page=>page.src===image.src);
    return <article className="store-featured-preview" key={item.fileId}>
     <div className="store-featured-image"><PreviewImage image={image} onOpen={event=>open(item.fileId,Math.max(0,index),event)}/></div>
     <div><span className="eyebrow">{item.label}</span><h3>{item.title}</h3><p>{item.caption}</p><small>{file?.title} · {item.pages}</small></div>
    </article>;
   })}
  </div>
  <details className="store-all-files"><summary>See all files and PDF samples <span>{previewablePdfs} PDFs with samples · {files.length} files total</span></summary>
   <div className="store-file-groups">
    {groups.map(([groupTitle,roles])=>{
     const groupFiles=files.filter(file=>roles.includes(file.role));
     if(!groupFiles.length)return null;
     return <div className="store-file-group" key={groupTitle}><h3>{groupTitle}</h3><div className="store-file-rows">
      {groupFiles.map(file=>{
       const samplePages=pagesByFile.get(file.id)||[];
       return <article className="store-file-row" key={file.id}>
       <div><strong>{file.title}</strong><span>{file.format}{file.pages?` · ${file.pages} pages`:''}</span><p>{file.purpose||(samplePages.length?'Inspect a real page from this PDF.':editionNote(file))}</p></div>
        {samplePages.length?<button type="button" aria-label={`Preview ${file.title}, ${samplePages.length} sample ${samplePages.length===1?'page':'pages'}`} onClick={event=>open(file.id,0,event)}>Preview this PDF <span aria-hidden="true">↗</span><small>{samplePages.length} sample {samplePages.length===1?'page':'pages'}</small></button>:<small className="store-edition-note">{editionNote(file)}</small>}
       </article>;
      })}
     </div></div>;
    })}
   </div>
  </details>
  {current&&<div className="strength-lightbox" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)close()}}>
   <div ref={dialogRef} className="strength-lightbox-dialog" role="dialog" aria-modal="true" aria-labelledby="strength-lightbox-title" aria-describedby="strength-lightbox-help" onTouchStart={swipeStart} onTouchEnd={swipeEnd}>
    <header><div><span>{productTitle} · {currentFile?.format}</span><h3 id="strength-lightbox-title">{currentFile?.title}</h3><p>{current.title} · Page {current.pageNumber} of {currentFile?.pages}</p><small id="strength-lightbox-help">Sample from this PDF only. Arrow keys or swipe change its sample pages; + and − zoom; 0 resets.</small></div><button ref={closeRef} type="button" onClick={close} aria-label="Close PDF sample">Close ×</button></header>
    <div className={`strength-lightbox-stage${zoom>1?' is-zoomed':''}`} style={{'--preview-zoom':zoom}}><figure><PreviewImage key={current.src} image={current}/></figure></div>
    <footer><button type="button" onClick={()=>move(-1)} disabled={active.index===0} aria-label="Previous sample page in this PDF">← Previous</button><div className="strength-lightbox-zoom" role="group" aria-label="Image zoom"><button type="button" onClick={()=>changeZoom(-1)} disabled={zoom<=1} aria-label="Zoom out">−</button><button type="button" onClick={()=>setZoom(1)} aria-label={`Reset zoom, currently ${Math.round(zoom*100)} percent`}>{Math.round(zoom*100)}%</button><button type="button" onClick={()=>changeZoom(1)} disabled={zoom>=2} aria-label="Zoom in">+</button></div><span>{active.index+1} of {currentPages.length} in this PDF</span><button type="button" onClick={()=>move(1)} disabled={active.index>=currentPages.length-1} aria-label="Next sample page in this PDF">Next →</button></footer>
   </div>
  </div>}
 </section>;
}
