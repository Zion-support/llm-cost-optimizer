const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const data=require('../scripts/locales.json');
const links=require('../scripts/original-links.json');
const site='https://ziontechgroup.com';
const base=site+'/llm-cost-optimizer/';
const url=l=>base+(l.route?'index-'+l.route+'.html':'');
const discoveryPaths={en:'/en/discovery/#dq','pt-BR':'/pt/discovery/#dq',es:'/es/discovery/#dq',fr:'/fr/discovery/#dq',de:'/de/discovery/#dq'};
const plansURL=lang=>site+(lang==='pt-BR'?'/plans/':'/en/plans/');
const plansLang=lang=>lang==='pt-BR'?'pt-BR':'en';
const planLabels={en:'Plans & Pricing (English)','pt-BR':'Planos e preços',es:'Planes y precios (en inglés)',fr:'Offres et tarifs (en anglais)',de:'Tarife und Preise (auf Englisch)'};
const roiPaths={en:'','pt-BR':'pt/',es:'es/',fr:'fr/',de:'de/'};
const roiURL=lang=>site+'/roi-calculator/'+roiPaths[lang];
const finopsURL=lang=>site+'/zion-ai-finops/'+roiPaths[lang]+'#main';
const modelCostURL=lang=>site+'/ai-model-cost-calculator/'+(lang==='en'?'':'?lang='+lang.toLowerCase());
const roiLabels={en:'AI ROI Calculator','pt-BR':'Calculadora de ROI de IA',es:'Calculadora de ROI de IA',fr:'Calculateur de ROI de l’IA',de:'KI-ROI-Rechner'};
const resourceHeadings={en:'Related resources','pt-BR':'Recursos relacionados (demais itens em inglês)',es:'Recursos relacionados (otros elementos en inglés)',fr:'Ressources associées (autres liens en anglais)',de:'Verwandte Ressourcen (weitere Links auf Englisch)'};
const fixtures=Object.fromEntries(Object.values(data).map(l=>[url(l),fs.readFileSync(path.join(__dirname,'..',l.route?'index-'+l.route+'.html':'index.html'),'utf8')]));
// Run this contract before Chromium to catch stale generated navigation offline.
function checkPlans(){
 const readme=fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8');
 assert.ok(readme.includes('four fixed example USD rate tiers'));
 assert.ok(!readme.includes('Discovery $99'));
 assert.ok(!readme.includes('typical savings of 40–80%'));
 for(const target of Object.values(discoveryPaths))assert.ok(readme.includes(site+target));
 for(const [lang,l] of Object.entries(data)){
  const page=fixtures[url(l)];
  const matches=[...page.matchAll(/<a href="https:\/\/ziontechgroup\.com(\/(?:en\/)?plans\/)" hreflang="([^"]+)">([^<]+)<\/a>/g)];
  assert.deepEqual(matches.map(([,href,language,label])=>[site+href,language,label.replaceAll('&amp;','&')]),[[plansURL(lang),plansLang(lang),planLabels[lang]]],lang);
  const roi=[...page.matchAll(/<a href="(https:\/\/ziontechgroup\.com\/roi-calculator\/[^"]*)"([^>]*)>([^<]+)<\/a>/g)];
  assert.deepEqual(roi.map(([,href,attrs,label])=>[href,attrs,label]),[[roiURL(lang),' lang="'+lang+'"'+(lang==='en'?'':' hreflang="'+lang+'"'),roiLabels[lang]]],lang);
  const discovery=[...page.matchAll(/<a href="(https:\/\/ziontechgroup\.com\/[^"]*discovery\/#dq)" hreflang="([^"]+)">([^<]+)<\/a>/g)];
  assert.deepEqual(discovery.map(([,href,language,label])=>[href,language,label]),[[site+discoveryPaths[lang],lang,l.copy.at(-1)]],lang);
  const finops=[...page.matchAll(/<a id="finops-link" href="([^"]+)" hreflang="([^"]+)">([^<]+)<\/a>/g)];
  assert.deepEqual(finops.map(([,href,language,label])=>[href,language,label]),[[finopsURL(lang),lang,l.finopsLabel]],lang);
  assert.equal(page.split('id="finops-link"').length,2,lang);
  assert.ok(page.includes(l.finopsNote),lang);
  const model=[...page.matchAll(/<a id="model-cost-link" href="([^"]+)" lang="([^"]+)" hreflang="([^"]+)" aria-describedby="model-cost-note">([^<]+)<\/a>/g)];
  assert.deepEqual(model.map(([,href,language,hreflang,label])=>[href,language,hreflang,label]),[[modelCostURL(lang),lang,lang,l.modelCostLabel]],lang);
  assert.ok(page.includes(l.cacheMethod),lang);
  assert.ok(page.includes(l.modelCostNote),lang);
  const related=page.split('<section class="net"><h2>'+resourceHeadings[lang]+'</h2><ul>')[1].split('</ul>')[0];
  assert.equal((related.match(/lang="en"/g)||[]).length,lang==='en'?17:16,lang);
 }
 console.log('Five Plans and native ROI locale contracts verified; all other references remain marked English');
}
const cases=[
 [['10000','800','400','30'],false],
 [['10000','800','400','0'],false],
 [['10000','800','400','100'],false],
 [['0','800','400','30'],false],
 [['12','7','9','12.5'],false],
 [['','800','400','30'],true],
 [['-12','7','9','30'],true],
 [['10000','800','400','125'],true],
 [['10000','800','400','200'],true],
 [['0','800','400','200'],true],
 [['1e308','1e308','1','20'],true],
];
function baseline(values){
 const [q,i,o,h]=values.map(v=>+v||0);
 return [[15,60],[3,15],[0.25,1.25],[0.5,0.5]].map(([a,b])=>{
  const flat=(q*30*i*a+q*30*o*b)/1e6;
  return [flat,flat*(1-h/100*0.8)];
 });
}
async function check(){
 const {chromium}=require('playwright');
 const browser=await chromium.launch();
 try{
  for(const width of [390,1366])for(const [lang,l] of Object.entries(data)){
   const page=await browser.newPage({viewport:{width,height:768},locale:lang==='en'?'en-US':lang});
   const directory=site+'/zion-app-network/directory-'+l.directory+'.html';
   const originalDiscovery=site+'/discovery/';
   const discovery=site+discoveryPaths[lang];
   const discoveryRequest=discovery.split('#')[0];
   const cloud=site+'/cloud-cost-estimator/'+(l.route?'index-'+l.route+'.html':'');
   const cloudUrl=cloud+'#estimator-title';
   const finops=finopsURL(lang),finopsRequest=finops.split('#')[0];
   const requests=[];
   await page.route('**/*',r=>{
    const u=r.request().url();requests.push(u);
    if(r.request().method()!=='GET')return r.abort();
    if(fixtures[u])return r.fulfill({contentType:'text/html; charset=utf-8',body:fixtures[u]});
    if(u===modelCostURL(lang))return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><main id="main"><h1>Model cost fixture</h1><input id="tokens" value="1"><select id="modelType"><option value="gpt">Model fixture</option></select><input id="apiCalls" value="10000"><div id="results" hidden></div></main></html>'});
    if(u===roiURL(lang))return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><head><link rel="canonical" href="'+u+'"></head><main><h1>ROI fixture</h1></main></html>'});
    if(u===plansURL(lang))return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+plansLang(lang)+'"><head><link rel="canonical" href="'+u+'"></head><main><h1>Plans stub</h1></main></html>'});
    if(u===discoveryRequest)return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><head><link rel="canonical" href="'+discoveryRequest+'"></head><main><h1>Discovery stub</h1><section id="dq">Free questionnaire</section></main></html>'});
    if(u===finopsRequest)return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><head><link rel="canonical" href="'+finopsRequest+'"></head><main id="main" tabindex="-1"><section id="cost-per-accepted"><h1>Cost per accepted result fixture</h1><p>50 ÷ 90 = 40 ÷ 72</p></section></main></html>'});
    if(u===cloud)return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><h1 id="estimator-title" tabindex="-1">Cloud estimator fixture</h1></html>'});
    if(u===directory)return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><h1>Directory fixture</h1></html>'});
    return r.abort();
   });
   assert.equal((await page.goto(url(l)+'#cost-comparison')).status(),200);
   await page.waitForFunction(()=>document.activeElement?.id==='cost-comparison',undefined,{timeout:5000});
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),url(l));
   assert.equal(await page.locator('nav [aria-current=page]').getAttribute('hreflang'),lang);
   assert.equal(await page.locator('form,iframe,input:not([type=number]),script[src]').count(),0);
   assert.equal(await page.locator('#res').innerText(),'');
   const all=await page.locator('a[href]').evaluateAll(elements=>elements.map(x=>x.getAttribute('href')));
   const expectedLinks=links.map(([target])=>target===originalDiscovery?discovery:target===site+'/en/plans/'?plansURL(lang):target===site+'/roi-calculator/'?roiURL(lang):target);
   for(const target of expectedLinks)assert.equal(all.filter(x=>x===target).length,expectedLinks.filter(x=>x===target).length);
   assert.equal(all.includes(originalDiscovery),false);
   assert.equal(all.length,32);
   assert.equal(await page.locator('#cache-method').innerText(),l.cacheMethod);
   assert.equal(await page.locator('#ch').getAttribute('aria-describedby'),'cache-method');
   assert.equal(await page.locator('#compare').getAttribute('aria-describedby'),'cache-method');
   const ids=['q','ti','to','ch'];
   for(const i of [...ids,'compare']){
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('id'),i);
   }
   const before=requests.length;
   for(const [j,[values,invalid]] of cases.entries()){
    if(j)for(const [i,v] of values.entries())await page.locator('#'+ids[i]).fill(v);
    if(!j)assert.deepEqual(await Promise.all(ids.map(i=>page.locator('#'+i).getAttribute('value'))),values);
    await page.locator('#compare').press(j%2?'Space':'Enter');
    const expect=baseline(values);
    const got=await page.locator('#res tbody tr').evaluateAll(a=>a.map(x=>[x.dataset.rawMonthly,x.dataset.rawCached,[...x.cells].map(c=>c.textContent)]));
    if(j===0){assert.equal(Number(got[0][0]),10800);assert.equal(Number(got[0][1]),8208);}
    if(j===1)assert.equal(Number(got[0][1]),10800);
    if(j===2)assert.ok(Math.abs(Number(got[0][1])-2160)<1e-9);
    assert.deepEqual(got.map(r=>r.slice(0,2)),expect.map(r=>r.map(v=>Object.is(v,-0)?'-0':String(v))));
    const formatted=v=>'$'+v.toLocaleString(lang==='en'?'en-US':lang,{maximumFractionDigits:0});
    assert.deepEqual(got.map(r=>r[2]),expect.map((r,i)=>[l.copy[11+i],...r.map(formatted)]));
    assert.equal(await page.locator('#input-warning').count(),Number(invalid));
    assert.deepEqual(await page.locator('#res th').allTextContents(),l.copy.slice(8,11));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    assert.equal(await page.locator(':focus').getAttribute('id'),'compare');
   }
   assert.equal(requests.length,before);
   await page.keyboard.press('Tab');assert.equal(await page.locator(':focus').getAttribute('href'),directory);
   await Promise.all([page.waitForURL(directory),page.keyboard.press('Enter')]);
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   await page.goBack();
   for(const [k,v] of Object.entries(data)){
    assert.equal(await page.locator('nav [hreflang="'+k+'"]').evaluate(e=>e.href),url(v));
    assert.equal(await page.locator('link[rel=alternate][hreflang="'+k+'"]').getAttribute('href'),url(v));
   }
   assert(requests.every(u=>Object.hasOwn(fixtures,u)||u===directory));
   console.log(lang+' '+width+'px: 11 numeric cases × four USD tiers, native keyboard, no requests during calculation, localized return OK');
   await page.locator('#directory-return').press('Tab');
   const cloudLink=page.locator('#cloud-cost-return:focus');
   assert.equal(await cloudLink.getAttribute('href'),cloudUrl);
   assert.equal(await cloudLink.getAttribute('hreflang'),lang);
   assert.equal(await cloudLink.innerText(),l.cloudReturn);
   assert.equal(await cloudLink.locator('xpath=..').innerText(),l.cloudReturn+'. '+l.cloudCostNote);
   await Promise.all([page.waitForURL(cloudUrl),page.keyboard.press('Enter')]);
   await page.waitForFunction(()=>document.activeElement?.id==='estimator-title',undefined,{timeout:5000});
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   await page.goBack();
   console.log(lang+' '+width+'px: contextual cloud return reached native focus in the same language');
   // Chromium restores earlier form values on history traversal; explicitly establish the fictional defaults before checking the new roundtrip.
   await page.goto(url(l)+'#cost-comparison');
   for(const [i,v] of cases[0][0].entries())await page.locator('#'+ids[i]).fill(v);
   assert.deepEqual(await page.locator('input').evaluateAll(xs=>xs.map(x=>x.value)),cases[0][0]);
   assert.equal(await page.locator('#res').innerText(),'');
   await page.locator('#cloud-cost-return').press('Tab');
   const finopsLink=page.locator('#finops-link:focus');
   assert.equal(await finopsLink.getAttribute('href'),finops);
   assert.equal(await finopsLink.getAttribute('hreflang'),lang);
   assert.equal(await finopsLink.innerText(),l.finopsLabel);
   assert.equal(await finopsLink.locator('xpath=..').innerText(),l.finopsLabel+'. '+l.finopsNote);
   assert.equal(await finopsLink.evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
   await Promise.all([page.waitForURL(finops),page.keyboard.press('Enter')]);
   await page.waitForFunction(()=>document.activeElement?.id==='main',undefined,{timeout:5000});
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),finopsRequest);
   assert.equal(await page.locator('#cost-per-accepted').isVisible(),true);
   assert.equal(await page.locator('form,input,textarea,button,select').count(),0);
   await page.goBack();
   assert.equal(page.url(),url(l)+'#cost-comparison');
   assert.deepEqual(await page.locator('input').evaluateAll(xs=>xs.map(x=>x.value)),['10000','800','400','30']);
   assert.equal(await page.locator('#res').innerText(),'');
   console.log(lang+' '+width+'px: native FinOps cost-per-accepted guide and return, local inputs untouched');
   const modelLink=page.locator('#model-cost-link');
   assert.equal(await modelLink.getAttribute('href'),modelCostURL(lang));
   assert.equal(await modelLink.getAttribute('lang'),lang);
   assert.equal(await modelLink.getAttribute('hreflang'),lang);
   assert.equal(await modelLink.getAttribute('aria-describedby'),'model-cost-note');
   assert.equal(await modelLink.innerText(),l.modelCostLabel);
   assert.equal(await page.locator('#model-cost-note').innerText(),l.modelCostNote);
   await page.locator('#finops-link').press('Tab');
   assert.equal(await page.locator(':focus').getAttribute('id'),'model-cost-link');
   assert.equal(await modelLink.evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
   await Promise.all([page.waitForURL(modelCostURL(lang)),page.keyboard.press('Enter')]);
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   assert.deepEqual(await page.locator('input,select').evaluateAll(e=>e.map(x=>x.value)),['1','gpt','10000']);
   assert.equal(await page.locator('#results').isHidden(),true);
   assert.equal(await page.locator('form').count(),0);
   await page.goBack();
   assert.equal(page.url(),url(l)+'#cost-comparison');
   assert.deepEqual(await page.locator('input').evaluateAll(xs=>xs.map(x=>x.value)),['10000','800','400','30']);
   assert.equal(await page.locator('#res').innerText(),'');
   console.log(lang+' '+width+'px: separate native model cost link and return, no data transfer');
   const resources=page.locator('.net ul a');
   assert.equal(await resources.count(),17);
   const roiLink=resources.nth(2);
   assert.equal(await roiLink.getAttribute('href'),roiURL(lang));
   assert.equal(await roiLink.getAttribute('lang'),lang);
   assert.equal(await roiLink.getAttribute('hreflang'),lang==='en'?null:lang);
   assert.equal(await roiLink.innerText(),roiLabels[lang]);
   await resources.nth(1).press('Tab');
   assert.equal(await roiLink.evaluate(a=>a===document.activeElement),true);
   await Promise.all([page.waitForURL(roiURL(lang)),page.keyboard.press('Enter')]);
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),roiURL(lang));
   await page.goBack();
   console.log(lang+' '+width+'px: native ROI destination and locale verified');
   const plans=page.locator('a[href="'+plansURL(lang)+'"]');
   assert.equal(await plans.getAttribute('hreflang'),plansLang(lang));
   assert.equal(await plans.innerText(),planLabels[lang]);
   const discoveryLink=page.locator('a[href="'+discovery+'"]');
   assert.equal(await discoveryLink.innerText(),l.copy.at(-1));
   assert.equal(await discoveryLink.getAttribute('hreflang'),lang);
   await plans.press('Tab');
   assert.equal(await page.locator(':focus').getAttribute('href'),discovery);
   await Promise.all([page.waitForURL(discovery),page.keyboard.press('Enter')]);
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),discoveryRequest);
   assert.equal(await page.locator('#dq').isVisible(),true);
   assert(requests.every(u=>Object.hasOwn(fixtures,u)||u===directory||u===cloud||u===discoveryRequest||u===roiURL(lang)||u===finopsRequest||u===modelCostURL(lang)));
   console.log(lang+' '+width+'px: native Plans → localized Discovery fixture');
   await page.goto(url(l)+'#cost-comparison');
   await plans.press('Enter');
   await page.waitForURL(plansURL(lang));
   assert.equal(await page.locator('html').getAttribute('lang'),plansLang(lang));
   assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),plansURL(lang));
   assert(requests.every(u=>Object.hasOwn(fixtures,u)||u===directory||u===cloud||u===discoveryRequest||u===roiURL(lang)||u===finopsRequest||u===modelCostURL(lang)||u===plansURL(lang)));
   console.log(lang+' '+width+'px: keyboard Plans destination language verified');
   await page.close();
  }
 }finally{await browser.close();}
}
checkPlans();
if(!process.argv.includes('--static-only'))check().catch(e=>{console.error(e);process.exitCode=1;});
