import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox","--disable-dev-shm-usage"]});
const base=process.env.BASE_URL||"http://127.0.0.1:3100";
const page=await browser.newPage({viewport:{width:1440,height:1050},reducedMotion:"no-preference"});
const errors=[];page.on("pageerror",e=>errors.push(e.message));
// Simulate audio engine only; PDF extraction, rendering, event handling and controls run in Chromium.
await page.addInitScript(()=>{
  const fakeVoice={name:"Microsoft David",lang:"en-US",default:true,localService:true,voiceURI:"mock-David"};
  let current=null;
  window.__spoken=[];
  Object.defineProperty(window,"SpeechSynthesisUtterance",{value:class{constructor(text){this.text=text;}}});
  Object.defineProperty(window,"speechSynthesis",{value:{
    paused:false, getVoices:()=>[fakeVoice],addEventListener:()=>{},removeEventListener:()=>{},
    speak(u){current=u;window.__spoken.push(u.text)},cancel(){current=null;this.paused=false},pause(){this.paused=true},resume(){this.paused=false},
    advance(){current?.onend?.();}
  }});
});
try{
 await page.goto(base);await page.getByRole("heading",{name:"Turn reading into listening."}).waitFor();
 await page.locator('canvas').waitFor();
 await page.mouse.move(460,160);await page.waitForTimeout(300);
 assert(await page.locator("canvas").count()===1);
 await page.screenshot({path:"../desktop.png",fullPage:true});
 await page.getByRole("switch",{name:"Grid effects"}).click();assert(await page.locator("canvas").count()===0);
 await page.getByRole("switch",{name:"Grid effects"}).click();await page.locator("canvas").waitFor();
 assert(await page.getByRole("button",{name:"Play",exact:true}).isDisabled());
 await page.locator('input[type=file]').setInputFiles({name:"bad.txt",mimeType:"text/plain",buffer:Buffer.from("not PDF")});
 await page.getByText("Sorry, this file format is not supported.",{exact:false}).waitFor();
 await page.locator('input[type=file]').setInputFiles("tests/fixture.pdf");
 await page.getByText("PDF is ready to listen.").waitFor({timeout:30000});
 await page.getByText("A useful PDF is a document that can be read aloud.",{exact:false}).waitFor();
 assert(await page.locator("#voice").inputValue()==="en-US-Male");
 await page.getByRole("button",{name:"Play",exact:true}).click();
 await page.getByRole("button",{name:"Pause",exact:true}).waitFor();
 assert((await page.evaluate(()=>window.__spoken[0])).includes("A useful PDF"));
 await page.getByRole("button",{name:"Pause",exact:true}).click();await page.getByRole("button",{name:"Resume",exact:true}).waitFor();
 await page.getByRole("button",{name:"Resume",exact:true}).click();
 await page.evaluate(()=>window.speechSynthesis.advance());
 await page.getByText("This is the second page, with a distinct test sentence.",{exact:false}).waitFor();
 await page.evaluate(()=>window.speechSynthesis.advance());await page.getByText("Complete",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Stop",exact:true}).click();await page.getByText("A useful PDF is a document that can be read aloud.",{exact:false}).waitFor();
 await page.locator("#page").selectOption("1");await page.getByText("This is the second page, with a distinct test sentence.",{exact:false}).waitFor();
 await page.screenshot({path:"../desktop-loaded.png",fullPage:true});
 for(const width of [360,768]){
   await page.setViewportSize({width,height:900});
   await page.waitForTimeout(150);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), "Horizontal overflow at "+width);
   await page.screenshot({path:"../mobile-"+width+".png",fullPage:true});
 }
 assert.deepEqual(errors,[]);
 console.log("PASS: Grid effects, invalid upload, real 2-page PDF extraction, simulated playback/pause/resume/completion/stop, page navigation, 360px and 768px layouts; no page errors.");
} finally {await browser.close();}
