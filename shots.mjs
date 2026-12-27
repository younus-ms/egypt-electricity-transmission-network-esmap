import puppeteer from 'puppeteer-core';
import fs from 'fs';
const APP='file:///workspace/od-egypt/app/Egypt-Transmission-Network.html';
const out='/workspace/od-egypt/shots';
fs.mkdirSync(out,{recursive:true});
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox','--disable-gpu','--font-render-hinting=none'], headless:'new'});
const p = await b.newPage();
await p.setViewport({width:1360,height:1000,deviceScaleFactor:1});
const tabs=['overview','spatial','compare','simulate','analyses','sources'];
for (const lg of ['ar','en']) {
  for (const tb of tabs) {
    await p.goto(`${APP}?lang=${lg}#${tb}`, {waitUntil:'load'});
    await new Promise(r=>setTimeout(r,500));
    // for analyses, scroll to top of analyses list (page is long)
    await p.evaluate(()=>window.scrollTo(0,0));
    await p.screenshot({path:`${out}/${tb}-${lg}.png`, fullPage: tb!=='analyses'});
    console.log('shot', tb, lg);
  }
}
await b.close();
