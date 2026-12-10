import {chromium} from 'playwright';
const b=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
const p=await b.newPage({viewport:{width:1280,height:720}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://localhost:8080/?q=low');await p.waitForFunction(()=>window.GM);await p.evaluate(()=>document.querySelector('#btn-begin').click());await p.waitForTimeout(700);
const points=[0.03,0.12,0.28,0.42,0.53,0.72,0.80,0.87,0.97];const states=[];
for(const x of points){await p.evaluate(v=>window.GM.setProgress(v),x);await p.waitForTimeout(380);states.push(await p.evaluate(()=>window.GM.getState()));}
await p.evaluate(()=>window.GM.player.onCall('call'));await p.waitForTimeout(350);const call=await p.evaluate(()=>({signal:window.GM.getState().signalStrength, toast:document.querySelector('#river-echo').classList.contains('show'), changed:window.GM.river.glowAttr.array.filter(v=>v>1.35).length}));
await p.evaluate(()=>window.GM.setProgress(0.999,true));await p.waitForTimeout(900);const end=await p.evaluate(()=>document.querySelector('#end-card').classList.contains('show'));
console.log(JSON.stringify({states:states.map(s=>({p:+s.progress.toFixed(3),night:+s.night.toFixed(2),weather:+s.weather.toFixed(2),river:+s.riverGlow.toFixed(2)})),call,end,errors,appErrors:await p.evaluate(()=>window.GM.errors)},null,2));await b.close();
if(states.length!==points.length||!call.toast||call.signal!==0.95||!end||errors.length)process.exitCode=1;
