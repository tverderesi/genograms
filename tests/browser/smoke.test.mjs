import test from 'node:test';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { chromium } from 'playwright';

test('built app connects people without dragging, persists, and keeps data local',{timeout:20000},async()=>{
  const server=await preview({preview:{host:'127.0.0.1',port:0}});
  const {port}=server.httpServer.address();
  const base='http://127.0.0.1:'+port;
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined});
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const external=[];
    const errors=[];
    page.on('request',r=>{if(!r.url().startsWith(base+'/')) external.push(r.url());});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    await page.getByText('Add a person to start your diagram.').waitFor();
    for(const name of ['Maya','Noor']){
      await page.getByLabel('Display name').fill(name);
      await page.getByRole('button',{name:'Add person',exact:true}).click();
      await page.getByRole('button',{name,exact:true}).waitFor();
    }
    await page.getByLabel('Parent',{exact:true}).selectOption({label:'Maya'});
    await page.getByLabel('Child',{exact:true}).selectOption({label:'Noor'});
    await page.getByRole('button',{name:'Connect people'}).click();
    await page.getByRole('status').getByText('Relationship added.').waitFor();
    const maya=page.locator('.react-flow__node').filter({hasText:'Maya'});
    await maya.focus();
    const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('genograms.v1')));
    await page.keyboard.press('Enter');
    await page.getByRole('button',{name:'Maya',exact:true,pressed:true}).waitFor();
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(x=>JSON.parse(localStorage.getItem('genograms.v1')).people[0].x > x,before.people[0].x);
    await page.reload();
    await page.getByRole('button',{name:'Maya',exact:true}).waitFor();
    await page.locator('.react-flow__edge').waitFor();
    const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('genograms.v1')));
    assert.ok(after.people[0].x>before.people[0].x);
    assert.deepEqual(after.links,before.links);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    assert.deepEqual(errors,[]);
    const invalid='{"version":99}';
    await page.evaluate(raw=>localStorage.setItem('genograms.v1',raw),invalid);
    await page.reload();
    await page.getByRole('alert').getByText(/existing data isn’t overwritten/).waitFor();
    assert.ok(await page.getByRole('button',{name:'Add person',exact:true}).isDisabled());
    assert.equal(await page.evaluate(()=>localStorage.getItem('genograms.v1')),invalid);
    assert.deepEqual(external,[]);
  } finally {
    await browser?.close();
    await new Promise((resolve,reject)=>server.httpServer.close(e=>e?reject(e):resolve()));
  }
});
