// Test the shipped HTML using real Chromium without a server.
// about:blank has no localStorage; a memory-backed test double is injected solely
// for the seeded-save tests, not into the shipped game.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(path.join(__dirname, '../dist/tiny-colony.html'), 'utf8');
let checks = 0;
const pass = (name) => { checks++; console.log('ok  ' + name); };
async function loadPage(browser, options, seed = null) {
  const ctx = await browser.newContext(options);
  const page = await ctx.newPage();
  const errors = [];
  const requests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => requests.push(r.url()));
  await page.evaluate(seed => {
    const store = new Map();
    if (seed) store.set('tinycolony.save', JSON.stringify(seed));
    Object.defineProperty(window, 'localStorage', { configurable: true, value: {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k),
    }});
  }, seed);
  await page.setContent(html, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.tinyColony);
  return { ctx, page, errors, requests };
}
(async () => {
  const browser = await chromium.launch();
  try {
    const { ctx, page: p, errors, requests } = await loadPage(browser, { viewport: {width:1280,height:800} });
    assert.equal(await p.title(), 'Tiny Colony');
    assert.equal(await p.locator('#buildingList .card').count(), 8);
    assert.equal(await p.locator('#res-stone').isHidden(), true);
    pass('standalone starts with eight buildings and tier gates');
    const w0 = await p.evaluate(() => tinyColony.game.state.res.wood);
    await p.waitForTimeout(1200);
    assert.ok(await p.evaluate(() => tinyColony.game.state.res.wood) > w0);
    await p.locator('#gather').click();
    assert.equal(await p.evaluate(() => tinyColony.game.state.stats.clicks), 1);
    pass('passive production and Gather wood work');
    const boundary = await p.evaluate(() => {
      const s = tinyColony.game.state;
      s.b.lumber = 1; s.res.wood = 11; s.buyMode = 'max'; tinyColony.ui.update();
      const b = document.querySelector('#b-lumber button');
      const cost = b.querySelector('.cost').dataset.cost;
      const enabled = !b.disabled; b.click();
      return { cost, enabled, owned:s.b.lumber, wood:s.res.wood };
    });
    assert.deepEqual(boundary, {cost:'11',enabled:true,owned:2,wood:0});
    pass('exact 11 wood buys the second Lumber Camp in Max mode');
    const bulk = await p.evaluate(() => {
      const s = tinyColony.game.state; s.b.lumber = 0; s.res.wood = 203;
      s.buyMode = 'max'; tinyColony.ui.update();
      const b=document.querySelector('#b-lumber button'); const label=b.querySelector('.k').textContent;
      b.click(); return {label,owned:s.b.lumber,wood:s.res.wood};
    });
    assert.deepEqual(bulk, {label:'x10',owned:10,wood:0});
    pass('unchanged bulk price: ten Lumber Camps for 203 wood');
    await p.evaluate(() => { const s=tinyColony.game.state;s.res.wood=1000;s.run.wood=300;tinyColony.ui.update(); });
    await p.locator('[data-tab="upgrades"]').click();
    await p.locator('[data-id="u_map"] button').click();
    assert.equal(await p.locator('#res-stone').isHidden(),false);
    pass('Surveyor\'s Map still unlocks stone');
    await p.evaluate(() => { const s=tinyColony.game.state;s.b.sawmill=7;s.seeds=4;s.autoT=4.5;tinyColony.ui.update(); });
    await p.locator('[data-tab="settings"]').click();
    await p.locator('#exportBtn').click();
    const str=await p.locator('#saveText').inputValue();
    const saved=JSON.parse(Buffer.from(str,'base64').toString());
    assert.equal(saved.version,1); assert.equal(saved.b.sawmill,7); assert.equal(saved.autoT,4.5);
    await p.evaluate(() => { tinyColony.game.state.b.sawmill=1; });
    await p.locator('#importBtn').click();
    assert.equal(await p.evaluate(() => tinyColony.game.state.b.sawmill),7);
    assert.equal(await p.evaluate(() => tinyColony.game.state.seeds),4);
    assert.match(await p.locator('#importMsg').textContent(), /successful/);
    pass('version 1 export/import restores colony');
    await p.locator('#saveNow').click();
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('tinycolony.save')).version),1);
    pass('Save now serialises to unchanged key (test storage)');
    await p.waitForTimeout(250);
    const painted=await p.evaluate(()=>{const c=document.getElementById('world');const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return data.some((x,i)=>i%4===0&&x>60)});
    assert.ok(painted);
    assert.deepEqual(errors,[]); assert.deepEqual(requests,[]);
    pass('canvas paints with no script errors or external requests');
    await ctx.close();
    // 8 hours at 75% efficiency = 21,600 simulated seconds = 4,320 slots.
    const seed={version:1,res:{wood:1e300},b:{},u:{u_foreman:true,u_offline:true},autoT:0,lastSeen:Date.now()-30*3600*1000};
    const away=await loadPage(browser,{viewport:{width:1280,height:800}},seed);
    const offline=await away.page.evaluate(()=>({report:window.__lastOffline,buildings:Object.values(tinyColony.game.state.b).reduce((a,b)=>a+b,0)}));
    assert.equal(offline.report.seconds,28800);assert.equal(offline.report.eff,0.75);assert.equal(offline.report.capped,true);assert.equal(offline.buildings,4320);
    assert.equal(await away.page.locator('#modal').isVisible(),true);
    await away.page.locator('#modalButtons .primary').click();
    assert.equal(await away.page.locator('#modal').isHidden(),true);
    assert.deepEqual(away.errors,[]);
    pass('old save triggers full capped Night Shift catch-up: 4,320 purchases');
    await away.ctx.close();
    const mobile=await loadPage(browser,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    const size=await mobile.page.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth,canvas:document.getElementById('world').getBoundingClientRect().width}));
    assert.equal(size.viewport,390);assert.ok(size.scroll<=390);assert.ok(size.canvas>300);
    assert.deepEqual(mobile.errors,[]);
    pass('390px mobile viewport: single column and no horizontal overflow');
    await mobile.ctx.close();
    console.log('\n'+checks+' standalone browser checks passed');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
