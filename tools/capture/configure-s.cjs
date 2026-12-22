const {chromium}=require('playwright');const O='1H.Q1J.4D3.3FE.8IU.FZ1.2UH.0I2.KA6.7Y8.QK3.9VL.AX.3UG.G0W.6RD.00480.24900&variants=00480_G1.24900_G1';
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1600,height:900},acceptDownloads:true});const p=await c.newPage();
await p.goto('https://configurator.porsche.com/en-US/mode/model/9921A2?options='+O,{waitUntil:'domcontentloaded',timeout:30000});await p.waitForTimeout(9000);
const t=await p.innerText('body');const s=t.indexOf('Deviated Stitching Color');console.log(t.slice(s,s+60).replace(/\n/g,'|'));
for(const n of ['Accept all','Accept All','Agree','Accept']){const x=p.getByRole('button',{name:n});if(await x.count()){await x.first().click({timeout:2000}).catch(()=>{});}}
const d=p.waitForEvent('download',{timeout:45000}).catch(e=>null);
await p.getByText('Download build (PDF)').first().click({timeout:8000,force:true}).catch(e=>console.log('click',e.message.slice(0,200)));
await p.waitForTimeout(4000);await p.screenshot({path:process.argv[2]+'/dl.png'});
const f=await d;if(f){await f.saveAs(process.argv[2]+'/carrera-s.pdf');console.log('saved',f.suggestedFilename())}else console.log('no dl',p.url(),c.pages().map(x=>x.url()));await b.close()})()
