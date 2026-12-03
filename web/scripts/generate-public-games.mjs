import {readFile,mkdir,writeFile} from "node:fs/promises";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
const web=dirname(dirname(fileURLToPath(import.meta.url))),dist=join(web,"dist");
const catalog=JSON.parse(await readFile(join(web,"src/data/publicGames.json"),"utf8"));
const source=(await readFile(join(web,"src/data/publicGamePages.js"),"utf8")).replace('import games from "./publicGames.json";',"const games="+JSON.stringify(catalog)+";");
const {publicGamePages,gamePath,gameBreadcrumbs,languageName,pageTitle,SITE}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
const esc=v=>String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const entry=await readFile(join(dist,"index.html"),"utf8");
const assets=[...entry.matchAll(/<(?:script\b[^>]*type="module"[^>]*src="[^"]+"[^>]*><\/script>|link\b[^>]*rel="(?:stylesheet|modulepreload)"[^>]*>)/gi)].map(m=>m[0]).join("\n");
if(!assets.includes("script"))throw Error("Missing Vite entry script for games");
const anchor=(path,label)=>'<a href="'+esc(path)+'">'+esc(label)+'</a>';
const css="body{margin:0;font-family:system-ui,sans-serif;color:#172c44;background:#fff}main{max-width:1120px;margin:auto;padding:20px}nav{display:flex;gap:12px;flex-wrap:wrap}section{margin:24px 0}.hero{background:#142e4d;color:#fff;border-radius:16px;padding:32px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}.cards article{border:1px solid #d5e0ec;border-radius:12px;padding:16px}.cards a{font-weight:700}a{color:#2158a4}h1{line-height:1.2}";
for(const page of publicGamePages){
 const crumbs=gameBreadcrumbs(page);
 const schema={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:crumbs.map((c,i)=>({"@type":"ListItem",position:i+1,name:c.label,item:SITE+c.path}))};
 const json=JSON.stringify(schema).replace(/</g,"\\u003c");
 const links=page.language?[...new Set(page.items.map(g=>g.level))].map(l=>anchor("/games/"+page.language+"/"+l,l.toUpperCase())):[anchor("/games/german","German games"),anchor("/games/kiswahili","Kiswahili games")];
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(pageTitle(page))+'</title><meta name="description" content="'+esc(page.description)+'"><link rel="canonical" href="'+SITE+page.path+'"><meta name="robots" content="index,follow"><meta property="og:type" content="website"><meta property="og:title" content="'+esc(pageTitle(page))+'"><meta property="og:description" content="'+esc(page.description)+'"><meta property="og:url" content="'+SITE+page.path+'"><meta property="og:image" content="'+SITE+'/falo.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+esc(pageTitle(page))+'"><meta name="twitter:description" content="'+esc(page.description)+'"><script type="application/ld+json">'+json+'</script><style>'+css+'</style>'+assets+'</head><body><div id="root"><main><nav>'+anchor("/","Falowen")+anchor("/games","Games")+anchor("/signup","Sign up")+'</nav><nav aria-label="Breadcrumb">'+crumbs.map(c=>anchor(c.path,c.label)).join(" ")+'</nav><section class="hero"><h1>'+esc(page.title)+'</h1><p>'+esc(page.description)+'</p><p>No account required. Optional practice, not an official exam.</p></section>'+(!page.game?'<nav>'+links.join(" ")+'</nav>':'<section><h2>Play free</h2><p>Read the prompts, make choices and use feedback to practise. Enable JavaScript to play the interactive game.</p></section>')+'<section><h2>'+(page.game?"More games":"Explore games")+'</h2><div class="cards">'+page.items.map(g=>'<article><h3>'+anchor(gamePath(g),g.title)+'</h3><p>'+esc(languageName(g.language)+" · "+g.level.toUpperCase())+'</p><p>'+esc(g.description)+'</p></article>').join("")+'</div></section><section><h2>Continue learning with Falowen</h2>'+anchor("/signup?program="+(page.language==="kiswahili"?"swahili":"german"),"Explore registration")+' · '+anchor(page.language==="kiswahili"?"/learn-swahili":"/learn-german-"+(page.level||"a1"),"Explore courses")+'</section><footer>'+anchor("/games","All games")+' · '+anchor("/privacy-policy","Privacy policy")+'</footer></main></div></body></html>';
 const file=join(dist,"__games",page.path.slice(7)||"index")+".html";
 await mkdir(dirname(file),{recursive:true});await writeFile(file,html);
}
await writeFile(join(dist,"sitemap-games.xml"),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+publicGamePages.map(p=>'<url><loc>'+SITE+p.path+'</loc></url>').join("\n")+'\n</urlset>\n');
console.log("Generated "+publicGamePages.length+" public game landing pages.");
