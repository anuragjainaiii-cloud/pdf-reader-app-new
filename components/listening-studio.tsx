"use client";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { AudioLines, FileUp, FileText, Headphones, Play, Pause, Square, SkipBack, SkipForward, ChevronLeft, ChevronRight, ShieldCheck, CircleAlert, CheckCircle2, LoaderCircle, Grid2X2, SlidersHorizontal } from "lucide-react";
import { GridPulse } from "@/components/ui/grid-pulse";
import { parsePDF } from "@/lib/pdf-parser";
import { formatFileSize, pageSegment, segmentPages, type Segment } from "@/lib/document";
import { voiceOptions } from "@/lib/voices";

type Status = {text:string;kind:"neutral"|"loading"|"error"|"success"};
type Playback = "idle"|"playing"|"paused"|"complete";
const initialStatus:Status={text:"Choose a PDF to get started.",kind:"neutral"};

export function ListeningStudio(){
  const [motion,setMotion]=useState(true);
  const [drag,setDrag]=useState(false);
  const [status,setStatus]=useState<Status>(initialStatus);
  const [loading,setLoading]=useState(false);
  const [doc,setDoc]=useState<{name:string;size:number;pages:string[];segments:Segment[]}|null>(null);
  const [page,setPage]=useState(0);
  const [index,setIndex]=useState(0);
  const [playback,setPlayback]=useState<Playback>("idle");
  const [voiceList,setVoiceList]=useState<SpeechSynthesisVoice[]>([]);
  const [voiceId,setVoiceId]=useState("en-US-Male");
  const [speechSupported,setSpeechSupported]=useState(false);
  const [speed,setSpeed]=useState(1);
  const fileInput=useRef<HTMLInputElement>(null);
  const abort=useRef<AbortController|null>(null);
  const job=useRef(0);
  const token=useRef(0);
  const active=useRef<SpeechSynthesisUtterance|null>(null);
  const indexRef=useRef(0);
  const playRef=useRef<Playback>("idle");
  const options=voiceOptions(voiceList);
  const preferred=options.find(o=>o.id===voiceId);
  const chosen=preferred?.voice?preferred:options[options.length-1];
  const segments=doc?.segments??[];
  const totalPages=doc?.pages.length??0;
  const progress=segments.length?Math.round(100*index/segments.length):0;
  const busy=loading||!segments.length||!speechSupported;
  function changePlayback(state:Playback){playRef.current=state;setPlayback(state);}
  function setPosition(i:number){indexRef.current=i;setIndex(i);}
  function stopPlayback(state:Playback="idle") {
    token.current++;
    if(typeof window!=="undefined"&&window.speechSynthesis){
      window.speechSynthesis.cancel();
      if(window.speechSynthesis.paused)window.speechSynthesis.resume();
    }
    active.current=null;
    changePlayback(state);
  }
  useEffect(()=>{
    const synth=window.speechSynthesis;
    setSpeechSupported(Boolean(synth&&window.SpeechSynthesisUtterance));
    if(!synth)return;
    const update=()=>setVoiceList(synth.getVoices());
    update(); synth.addEventListener("voiceschanged",update);
    const dispose=()=>{token.current++;synth.cancel();};
    window.addEventListener("pagehide",dispose);
    return()=>{synth.removeEventListener("voiceschanged",update);window.removeEventListener("pagehide",dispose);dispose();abort.current?.abort();};
  },[]);
  async function loadFile(file?:File){
    if(!file)return;
    abort.current?.abort();
    const controller=new AbortController();abort.current=controller;
    const id=++job.current;
    stopPlayback();
    setLoading(true);setStatus({text:"Checking "+file.name+"…",kind:"loading"});
    try {
      const pages=await parsePDF(file,controller.signal,(i,total)=>{
        if(id===job.current)setStatus({text:"Extracting page "+i+" of "+total+"…",kind:"loading"});
      });
      if(id!==job.current)return;
      const parts=segmentPages(pages);
      setDoc({name:file.name,size:file.size,pages,segments:parts});
      setPage(0);setPosition(0);
      setStatus(parts.length?{text:"PDF is ready to listen.",kind:"success"}:{text:"No readable text was found. Scanned PDFs require OCR, which is not included.",kind:"error"});
    } catch(e) {
      if(id!==job.current||controller.signal.aborted)return;
      let message=e instanceof Error?e.message:"The PDF could not be opened.";
      if((e as {name?:string})?.name==="PasswordException")message="This PDF is password-protected. Please upload an unlocked copy.";
      else if((e as {name?:string})?.name==="InvalidPDFException")message="This PDF appears damaged or invalid. Please upload another copy.";
      else if(!/^(Sorry|Please choose)/.test(message))message="Could not open this PDF. Please verify the file and try again.";
      setStatus({text:message,kind:"error"});
    } finally {if(id===job.current)setLoading(false);}
  }
  function onFile(e:ChangeEvent<HTMLInputElement>){void loadFile(e.target.files?.[0]);e.target.value="";}
  function onDrop(e:DragEvent<HTMLDivElement>){e.preventDefault();setDrag(false);void loadFile(e.dataTransfer.files[0]);}
  function speak(start:number, selected=chosen.voice, rate=speed){
    if(!window.speechSynthesis||!segments.length)return;
    stopPlayback();
    const t=token.current;
    let i=start;
    const next=()=>{
      if(t!==token.current)return;
      if(i>=segments.length){active.current=null;setPosition(segments.length);changePlayback("complete");return;}
      const segment=segments[i];
      setPage(segment.page);setPosition(i);changePlayback("playing");
      const utterance=new SpeechSynthesisUtterance(segment.text);
      active.current=utterance;
      if(selected){utterance.voice=selected;utterance.lang=selected.lang;} else utterance.lang="en-US";
      utterance.rate=rate;
      utterance.onend=()=>{if(t===token.current){i++;next();}};
      utterance.onerror=e=>{if(t!==token.current)return;stopPlayback();setStatus({text:"Narration stopped ("+e.error+"). Press Play to retry or choose another voice.",kind:"error"});};
      window.speechSynthesis.speak(utterance);
    };
    next();
  }
  function togglePlayback(){
    if(busy)return;
    if(playRef.current==="playing"){window.speechSynthesis.pause();changePlayback("paused");return;}
    if(playRef.current==="paused"){window.speechSynthesis.resume();changePlayback("playing");return;}
    speak(indexRef.current>=segments.length?0:indexRef.current);
  }
  function seek(p:number){
    if(!doc||p<0||p>=doc.pages.length)return;
    stopPlayback();
    setPage(p);setPosition(pageSegment(doc.segments,p));
  }
  function reset(){stopPlayback();setPage(0);setPosition(0);}
  function updateVoice(id:string){
    setVoiceId(id);
    const option=options.find(v=>v.id===id);
    if(playRef.current==="playing")speak(indexRef.current,option?.voice??options.at(-1)?.voice,speed);
    else if(playRef.current==="paused")stopPlayback();
  }
  function updateSpeed(rate:number){
    setSpeed(rate);
    if(playRef.current==="playing")speak(indexRef.current,chosen.voice,rate);
    else if(playRef.current==="paused")stopPlayback();
  }
  const StatusIcon=status.kind==="error"?CircleAlert:status.kind==="success"?CheckCircle2:status.kind==="loading"?LoaderCircle:FileText;
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <a href="/" className="brand" aria-label="PDF Voice home"><span className="brand-icon"><AudioLines size={22} strokeWidth={2.4}/></span><span>PDF<span className="brand-voice">Voice</span></span></a>
          <button type="button" role="switch" aria-checked={motion} onClick={()=>setMotion(v=>!v)} className="motion-toggle"><Grid2X2 size={16}/><span>Grid effects</span><span className={"switch "+(motion?"on":"")} aria-hidden="true"/></button>
        </div>
      </header>
      <main className="main-container">
        <section className="hero relative isolate overflow-hidden" aria-labelledby="hero-title">
          {motion&&<GridPulse cell={26} reach={2.4} ambient={2} maxLit={120} className="hero-grid" />}
          {!motion&&<div className="static-grid" aria-hidden="true"/>}
          <div className="hero-copy">
            <div className="hero-label"><Headphones size={16}/> PDF listening studio</div>
            <h1 id="hero-title" data-grid-avoid>Turn reading<br/>into <span>listening.</span></h1>
            <p data-grid-avoid>Give your text-based PDFs a voice. Upload a document, choose your narrator, and listen at your own pace.</p>
          </div>
          <div className={"upload-card "+(drag?"drag-active":"")} onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setDrag(false);}} onDrop={onDrop}>
            <div className="upload-head"><div className="upload-icon"><FileUp size={25} strokeWidth={1.6}/></div><div><h2>Upload a PDF</h2><p>Drag and drop, or browse your files.</p></div></div>
            <label htmlFor="filename" className="field-label">Selected file</label>
            <input id="filename" className="control filename" readOnly value={doc?.name??""} placeholder="No file selected"/>
            <input ref={fileInput} type="file" accept=".pdf,application/pdf" onChange={onFile} hidden aria-label="Choose PDF"/>
            <button type="button" className="button primary upload-button" onClick={()=>fileInput.current?.click()}><FileUp size={19}/>{loading?"Choose another PDF":"Upload PDF"}</button>
            <div className="upload-meta"><span>PDF only · Up to 50 MB</span><ShieldCheck size={16} aria-hidden="true"/></div>
            <div role="status" aria-live="polite" className={"upload-status "+status.kind}><StatusIcon className={status.kind==="loading"?"spin":""} size={16}/><span>{status.text}</span></div>
          </div>
        </section>
        <div className="studio-grid">
          <section className="panel player-panel" aria-labelledby="player-heading">
            <div className="panel-heading"><div className="panel-icon"><Headphones size={19}/></div><h2 id="player-heading">Listening studio</h2><span className={"player-state "+(playback==="playing"?"active":"")}><span className="state-dot"/>{loading?"Preparing":playback==="playing"?"Playing":playback==="paused"?"Paused":playback==="complete"?"Complete":doc?"Ready":"Idle"}</span></div>
            <div className="now-playing">
              <div className={"track-art "+(playback==="playing"?"is-playing":"")} aria-hidden="true">{[15,28,42,24,50,31,18].map((h,i)=><i key={i} style={{height:h+"%",animationDelay:i*100+"ms"}}/>)}</div>
              <div className="track-details"><p className="track-label">Now playing</p><h3 title={doc?.name}>{doc?.name??"No document loaded"}</h3><p>{doc?totalPages+" pages · "+formatFileSize(doc.size):"Upload a PDF to begin"}</p></div>
            </div>
            <div className="progress-section">
              <div className="progress-meta"><span>{doc?"Page "+(page+1)+" of "+totalPages:"Page — of —"}</span><strong>{progress}%</strong></div>
              <progress aria-label="Narration progress" value={progress} max={100}/>
              <div className="segment-meta">{segments.length?Math.min(index,segments.length)+" / "+segments.length+" reading segments":"Narration progress"}</div>
            </div>
            <div className="play-controls">
              <button type="button" className="icon-button" disabled={loading||!doc||page===0} onClick={()=>seek(page-1)} aria-label="Previous page" title="Previous page"><SkipBack size={22}/></button>
              <button type="button" className="button primary play-button" disabled={busy} onClick={togglePlayback} aria-label={playback==="playing"?"Pause":playback==="paused"?"Resume":"Play"}>{playback==="playing"?<Pause fill="currentColor" size={21}/>:<Play fill="currentColor" size={21}/>}<span>{playback==="playing"?"Pause":playback==="paused"?"Resume":"Play"}</span></button>
              <button type="button" className="icon-button" disabled={loading||!segments.length} onClick={reset} aria-label="Stop" title="Stop"><Square size={20}/></button>
              <button type="button" className="icon-button" disabled={loading||!doc||page>=totalPages-1} onClick={()=>seek(page+1)} aria-label="Next page" title="Next page"><SkipForward size={22}/></button>
            </div>
            <div className="settings">
              <h3><SlidersHorizontal size={16}/> Narration settings</h3>
              <label className="field-label" htmlFor="voice">Voice persona</label>
              <select id="voice" className="control" value={preferred?.voice?voiceId:"device"} disabled={!speechSupported} onChange={e=>updateVoice(e.target.value)}>
                {options.map(o=><option key={o.id} value={o.id} disabled={o.id!=="device"&&!o.voice}>{o.label}{o.id!=="device"&&!o.voice?" (unavailable)":""}</option>)}
              </select>
              <p className="voice-note">{!speechSupported?"Speech synthesis is unavailable in this browser.":chosen.voice?(preferred?.voice?chosen.voice.name:"American male unavailable or device default selected · "+chosen.voice.name):"Device default · voice and accent depend on your browser."}</p>
              <div className="speed-label"><label className="field-label" htmlFor="speed">Reading speed</label><output htmlFor="speed">{speed.toFixed(1)}×</output></div>
              <input id="speed" type="range" min=".5" max="2" step=".1" value={speed} onChange={e=>updateSpeed(Number(e.target.value))} disabled={!speechSupported}/>
              <div className="range-labels"><span>0.5×</span><span>1×</span><span>2×</span></div>
            </div>
          </section>
          <section className="panel transcript-panel" aria-labelledby="transcript-heading">
            <div className="panel-heading"><div className="panel-icon"><FileText size={19}/></div><h2 id="transcript-heading">Document text</h2></div>
            <div className="transcript-toolbar"><label htmlFor="page">Go to page</label><div className="page-controls"><button className="icon-button compact" onClick={()=>seek(page-1)} disabled={loading||!doc||page===0} aria-label="Previous transcript page"><ChevronLeft size={18}/></button><select className="control page-select" id="page" value={doc?String(page):""} disabled={!doc||loading} onChange={e=>seek(Number(e.target.value))}>{doc?doc.pages.map((_,i)=><option key={i} value={i}>{i+1} / {totalPages}</option>):<option value="">— / —</option>}</select><button className="icon-button compact" onClick={()=>seek(page+1)} disabled={loading||!doc||page>=totalPages-1} aria-label="Next transcript page"><ChevronRight size={18}/></button></div></div>
            {doc?<div key={page} className="transcript-body" tabIndex={0} aria-label={"Extracted text, page "+(page+1)}>{doc.pages[page]||"No readable text on this page."}</div>:<div className="empty-document"><div className="empty-icon"><FileText size={35} strokeWidth={1.2}/></div><h3>Your document appears here</h3><p>Upload a PDF to see its extracted text as you listen.</p></div>}
            <div className="transcript-foot"><span>Extracted text</span><span>{doc?(doc.pages[page]?.split(/\s+/).filter(Boolean).length??0)+" words":"No pages loaded"}</span></div>
          </section>
        </div>
        <footer className="footer"><ShieldCheck size={16}/><span>PDFs are parsed in your browser. Speech services may be provided by your browser or device.</span></footer>
      </main>
    </div>
  );
}
