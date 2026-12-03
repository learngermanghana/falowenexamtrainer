import React,{useState,useEffect} from "react";
import {useLocation} from "react-router-dom";
import {getPublicGamePage,gameBreadcrumbs,gamePath,languageName,pageTitle,SITE} from "../data/publicGamePages";
import "./PublicGamesPage.css";
const PublicGamePlayer=React.lazy(()=>import("./PublicGamePlayer"));
export default function PublicGamesPage(){
 const {pathname}=useLocation(),page=getPublicGamePage(pathname);
 const [started,setStarted]=useState(false);
 useEffect(()=>{setStarted(false);if(!page)return;document.title=pageTitle(page);},[page]);
 if(!page)return <main className="public-games"><h1>Game not found</h1><a href="/games">Browse games</a></main>;
 const game=page.game;
 return <main className="public-games">
  <header className="public-games-nav"><a href="/">Falowen</a><nav aria-label="Site"><a href="/games">Games</a><a href="/campus/games">Student games</a><a href="/signup">Sign up</a></nav></header>
  <nav className="public-game-crumbs" aria-label="Breadcrumb">{gameBreadcrumbs(page).map((c,i)=><React.Fragment key={c.path}>{i>0&&<span aria-hidden="true"> / </span>}<a href={c.path} aria-current={c.path===page.path?"page":undefined}>{c.label}</a></React.Fragment>)}</nav>
  <section className="public-games-hero"><small>FALOWEN GAMES · FREE PRACTICE</small><h1>{page.title}</h1><p>{page.description}</p><p>No account required. Optional practice, not an official exam.</p>
  {!game&&<div className="public-game-links">{(page.language?[...new Set(page.items.map(g=>g.level))].map(level=>({path:"/games/"+page.language+"/"+level,label:level.toUpperCase()})):[{path:"/games/german",label:"German games"},{path:"/games/kiswahili",label:"Kiswahili games"}]).map(x=><a key={x.path} href={x.path}>{x.label}</a>)}</div>}
  </section>
  {game&&<section className="public-game-play" aria-label="Play game"><h2>Play free</h2><p>Read the prompts, make your choices and use the feedback to practise. Any guest progress stays in this browser, separate from your student account.</p>{started?<React.Suspense fallback={<p role="status">Loading game…</p>}><PublicGamePlayer key={page.path} game={game}/></React.Suspense>:<button type="button" onClick={()=>setStarted(true)}>Start game</button>}</section>}
  {page.items.length>0&&<section><h2>{game?"More "+languageName(game.language)+" "+game.level.toUpperCase()+" games":"Explore games"}</h2><div className="public-game-grid">{page.items.map(g=><a className="public-game-card" key={gamePath(g)} href={gamePath(g)}><span aria-hidden="true">{g.icon}</span><small>{languageName(g.language)} · {g.level.toUpperCase()}</small><h3>{g.title}</h3><p>{g.description}</p><strong>Play free →</strong></a>)}</div></section>}
  <section className="public-games-cta"><h2>Continue learning with Falowen</h2><p>Explore structured courses, workbooks and tutor-supported learning.</p><a href={"/signup?program="+(page.language==="kiswahili"?"swahili":"german")}>Explore registration</a> <a href={page.language==="kiswahili"?"/learn-swahili":"/learn-german-"+(page.level||"a1")}>Explore courses</a></section>
  <footer><a href="/games">All games</a> · <a href="/privacy-policy">Privacy policy</a> · <a href="/">Falowen home</a></footer>
 </main>;
}
