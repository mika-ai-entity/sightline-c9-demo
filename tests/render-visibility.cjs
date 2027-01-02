
// Checks that Operator kill arrows and dashed Recon Bolt aim arrows are actually painted on the minimap.
// Usage: node tests/render-visibility.cjs [url]   (default: the local index.html served over http)
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/tmp/pw/node_modules/playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.png':'image/png','.svg':'image/svg+xml'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0])==='/'?'index.html':decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(d);});}).listen(0,'127.0.0.1',()=>res(s));});}
const fails=[];
function check(ok,msg){console.log((ok?'PASS ':'FAIL ')+msg);if(!ok)fails.push(msg);}
async function paint(page,kind){
 // Render the map twice, once normally and once with the arrow layer hidden, and compare pixels.
 const shot=async hide=>{
  await page.evaluate(h=>{document.getElementById('lines').style.visibility=h?'hidden':'visible';},hide);
  const buf=await page.locator('#stage').screenshot();
  await page.evaluate(()=>{document.getElementById('lines').style.visibility='visible';});
  return buf;
 };
 const a=await shot(false),b=await shot(true);
 const fs=require('fs'),os=require('os'),cp=require('child_process');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'arrows-'));
 fs.writeFileSync(path.join(dir,'a.png'),a);fs.writeFileSync(path.join(dir,'b.png'),b);
 const out=cp.execFileSync('python3',[path.join(__dirname,'count-arrow-pixels.py'),path.join(dir,'a.png'),path.join(dir,'b.png'),kind]).toString().trim().split(/\s+/).map(Number);
 fs.rmSync(dir,{recursive:true,force:true});
 const [changed,colored,total]=out;
 return {changed,colored,total};
}
(async()=>{
 let server=null,url=process.argv[2];
 if(!url){server=await serve();url='http://127.0.0.1:'+server.address().port+'/index.html';}
 const browser=await chromium.launch();
 for(const vp of [{width:1920,height:1080},{width:390,height:844}]){
  const tag=vp.width+'px';
  const page=await browser.newPage({viewport:vp});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'networkidle'});await page.waitForTimeout(800);
  // --- Coaching brief: isolate the Operator card ---
  const cards=page.locator('#cards .card');
  let idx=-1;const n=await cards.count();
  for(let i=0;i<n;i++){if(/Operator/.test(await cards.nth(i).locator('h3').innerText())){idx=i;break;}}
  check(idx>=0,tag+' operator card present');
  await cards.nth(idx).locator('.show').click();await page.waitForTimeout(400);
  const k=await page.evaluate(()=>{
   const svg=document.getElementById('lines'),stage=document.getElementById('stage');
   const groups=[...svg.querySelectorAll('g')].map(g=>{
    const ls=[...g.querySelectorAll('line')];const vis=ls.filter(l=>getComputedStyle(l).stroke!=='rgba(0, 0, 0, 0)');
    const l=vis[vis.length-1];const cs=getComputedStyle(l);
    const m=l.getAttribute('marker-end');const id=m&&(m.match(/#([^)"']+)/)||[])[1];
    return {op:Number(getComputedStyle(g).opacity),w:parseFloat(cs.strokeWidth),len:l.getTotalLength(),marker:!!(id&&svg.querySelector('marker[id="'+id+'"] path')),casing:vis.length>=2};
   });
   const z=(e)=>Number(getComputedStyle(e).zIndex)||0;
   const area=stage.querySelector('.area');
   return {groups,svgZ:z(svg),areaZ:area?z(area):null,selected:groups.filter(g=>g.op>=0.9).length};
  });
  check(k.groups.length>=3,tag+' brief draws kill lines ('+k.groups.length+')');
  check(k.selected>=1,tag+' isolated card keeps its kill lines bright ('+k.selected+')');
  check(k.groups.every(g=>g.marker),tag+' every kill line has an arrowhead marker');
  check(k.groups.every(g=>g.len>8),tag+' every kill line has nonzero length');
  check(k.groups.filter(g=>g.op>=0.9).every(g=>g.w>=4),tag+' highlighted kill lines are at least 4px wide');
  check(k.groups.every(g=>g.op>=0.25),tag+' faded kill lines stay visible (opacity >= 0.25)');
  check(k.areaZ===null||k.svgZ>k.areaZ,tag+' arrow layer is painted above the finding-area circles');
  const pk=await paint(page,'kill');
  check(pk.colored>250,tag+' kill arrows paint visible red pixels ('+pk.colored+')');
  // --- Detailed Breakdown: Recon Bolt aim arrows ---
  await page.click('#tabDetail');await page.selectOption('#layer','utility');await page.selectOption('#ability','recon-bolt');await page.waitForTimeout(500);
  const d=await page.evaluate(()=>{
   const svg=document.getElementById('lines');
   const ls=[...svg.querySelectorAll('line')].filter(l=>l.getAttribute('marker-end'));
   return ls.map(l=>{const cs=getComputedStyle(l);const id=(l.getAttribute('marker-end').match(/#([^)"']+)/)||[])[1];
    return {dash:cs.strokeDasharray,w:parseFloat(cs.strokeWidth),op:Number(cs.strokeOpacity)*Number(cs.opacity),len:l.getTotalLength(),marker:!!(id&&svg.querySelector('marker[id="'+id+'"] path'))};});
  });
  check(d.length>=5,tag+' detail draws Recon Bolt aim arrows ('+d.length+')');
  check(d.every(l=>l.dash&&l.dash!=='none'),tag+' every Recon Bolt aim arrow is dashed (computed stroke-dasharray)');
  check(d.every(l=>l.marker),tag+' every aim arrow has an arrowhead marker');
  check(d.every(l=>l.len>8),tag+' every aim arrow has nonzero length');
  check(d.every(l=>l.w>=2.5&&l.op>=0.8),tag+' aim arrows are at least 2.5px wide and mostly opaque');
  const pd=await paint(page,'aim');
  if(pd)check(pd.colored>250,tag+' aim arrows paint visible yellow pixels ('+pd.colored+')');
  check(errors.length===0,tag+' no page errors '+JSON.stringify(errors));
  await page.close();
 }
 await browser.close();if(server)server.close();
 console.log(fails.length?fails.length+' FAILED':'ALL PASSED');
 process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
