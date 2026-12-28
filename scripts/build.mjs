import {readFileSync,writeFileSync} from 'node:fs';
const read=k=>readFileSync(new URL(k,import.meta.url),'utf8');
const data=JSON.parse(read('./locales.json'));
const original=JSON.parse(read('./original-links.json'));
const runtime=read('./calculator.js.txt').trim();
const site='https://ziontechgroup.com';
const base=site+'/llm-cost-optimizer/';
const network=site+'/zion-app-network/';
const route=l=>l.route?'index-'+l.route+'.html':'';
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css='body{margin:auto;max-width:900px;padding:clamp(18px,4vw,32px);background:#080b16;color:#f8fafc;font:16px/1.55 system-ui,sans-serif;overflow-wrap:anywhere}a{color:#cfb9ff}nav{display:flex;flex-wrap:wrap;gap:8px 15px}nav [aria-current]{font-weight:700}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #cbbaff;outline-offset:4px}label{display:block;margin:12px 0}input{padding:8px;display:block;box-sizing:border-box;max-width:100%}button{border:0;border-radius:7px;background:#7043c7;color:#fff;padding:.65rem 1rem;font:inherit}table{width:100%;table-layout:fixed;border-collapse:collapse;margin-top:20px}th,td{padding:.55rem;text-align:left;border-bottom:1px solid #627081}th:first-child{width:44%}.net{margin-top:26px;border-top:1px solid #627081}';
for(const [lang,l] of Object.entries(data)){
 const [title,heading,intro,q,ti,to,ch,run,model,monthly,cached,...tail]=l.copy;
 const [m1,m2,m3,m4,invalid,language,dir,related,contact,plans,discovery]=tail;
 const seo=Object.entries(data).map(([k,v])=>'<link rel="alternate" hreflang="'+k+'" href="'+base+route(v)+'">');
 const nav=Object.entries(data).map(([k,v])=>'<a href="./'+route(v)+'" hreflang="'+k+'" lang="'+k+'"'+(k===lang?' aria-current="page"':'')+'>'+esc(v.language)+'</a>');
 const exact=(i,label,attr='',href=original[i][0])=>'<a href="'+href+'"'+attr+'>'+esc(label??original[i][1])+'</a>';
 // Plans are published in English and Brazilian Portuguese only.
 const plansHref=lang==='pt-BR'?site+'/plans/':original[20][0];
 const plansLang=lang==='pt-BR'?'pt-BR':'en';
 const modelCostHref=site+'/ai-model-cost-calculator/'+(lang==='en'?'':'?lang='+l.route);
 const discoveryHref=site+'/'+l.directory+'/discovery/#dq';
 const roiLabels={'pt-BR':'Calculadora de ROI de IA',es:'Calculadora de ROI de IA',fr:'Calculateur de ROI de l’IA',de:'KI-ROI-Rechner'};
 const rest=original.slice(2,12).map((_,i)=>{
  const index=i+2;
  if(index===4&&lang!=='en')return '<li>'+exact(index,roiLabels[lang],' lang="'+lang+'" hreflang="'+lang+'"',original[index][0]+l.directory+'/')+'</li>';
  return '<li>'+exact(index,undefined,' lang="en"')+'</li>';
 });
 const related2=original.slice(13,20).map((_,i)=>'<li>'+exact(i+13,undefined,' lang="en"')+'</li>');
 const attrs=Object.entries({headers:JSON.stringify([model,monthly,cached]),models:JSON.stringify([m1,m2,m3,m4]),warning:invalid}).map(([k,v])=>'data-'+k+'="'+esc(v)+'"').join(' ');
 const label=(name,id,value)=>'<label for="'+id+'">'+esc(name)+'<input id="'+id+'" type="number" value="'+value+'"></label>';
 const html=['<!doctype html>','<html lang="'+lang+'">','<head>','<meta charset="utf-8">','<meta name="viewport" content="width=device-width, initial-scale=1">','<title>'+esc(title)+' | Zion Tech Group</title>','<meta name="description" content="'+esc(intro)+'">','<link rel="canonical" href="'+base+route(l)+'">',...seo,'<link rel="alternate" hreflang="x-default" href="'+base+'">','<style>'+css+'</style>','</head>','<body>',
 '<header>'+exact(0)+'<h1>'+esc(title)+'</h1><p>'+esc(intro)+' '+exact(1)+'</p><nav aria-label="'+esc(language)+'">'+nav.join('')+'</nav></header>',
 '<main><section aria-labelledby="cost-comparison"><h2 id="cost-comparison" tabindex="-1">'+esc(heading)+'</h2>',label(q,'q','10000'),label(ti,'ti','800'),label(to,'to','400'),label(ch,'ch','30').replace('id="ch"','id="ch" aria-describedby="cache-method"'),
 '<p id="cache-method">'+esc(l.cacheMethod)+'</p>',
 '<button id="compare" type="button" aria-describedby="cache-method">'+esc(run)+'</button><div id="res" role="status" aria-live="polite" '+attrs+'></div></section>',
 '<p><a id="directory-return" href="'+network+'directory-'+l.directory+'.html" hreflang="'+lang+'">'+esc(dir)+'</a></p>',
 '<p><a id="cloud-cost-return" href="'+site+'/cloud-cost-estimator/'+route(l)+'#estimator-title" hreflang="'+lang+'">'+esc(l.cloudReturn)+'</a>. '+esc(l.cloudCostNote)+'</p>',
 '<p><a id="finops-link" href="'+site+'/zion-ai-finops/'+(lang==='en'?'':l.directory+'/')+'#main" hreflang="'+lang+'">'+esc(l.finopsLabel)+'</a>. '+esc(l.finopsNote)+'</p>',
 '<p><a id="model-cost-link" href="'+modelCostHref+'" lang="'+lang+'" hreflang="'+lang+'" aria-describedby="model-cost-note">'+esc(l.modelCostLabel)+'</a></p><p id="model-cost-note">'+esc(l.modelCostNote)+'</p>',
 '<section class="net"><h2>'+esc(related)+'</h2><ul>',...rest,...related2,'</ul><p>'+exact(12,contact)+' · '+exact(20,plans,' hreflang="'+plansLang+'"',plansHref)+' · '+exact(21,discovery,' hreflang="'+lang+'"',discoveryHref)+' · '+exact(22)+'</p></section></main>',
 '<script>'+runtime+'</script>','</body>','</html>',''].join('\n');
 const out=new URL('../'+(route(l)||'index.html'),import.meta.url);
 if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==html)throw Error('Regenerate '+out.pathname);}else writeFileSync(out,html);
}
