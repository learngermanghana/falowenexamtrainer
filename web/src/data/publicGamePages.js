import games from "./publicGames.json" with {type:"json"};
export const SITE="https://www.falowen.app";
export const languageName=language=>language==="german"?"German":"Kiswahili (Swahili)";
export const gamePath=g=>"/games/"+g.language+"/"+g.level+"/"+g.slug;
export const gameCatalog=games;
const makePage=(path,title,description,items,extra={})=>({path,title,description,items,...extra});
export const publicGamePages=[
 makePage("/games","Free German and Kiswahili Language Games","Learn through interactive German and Kiswahili vocabulary, conversation and grammar games. Choose your level and play free without an account.",games),
 ...["german","kiswahili"].flatMap(language=>{
  const items=games.filter(g=>g.language===language);
  return [
   makePage("/games/"+language,"Free "+languageName(language)+" Learning Games","Practise "+languageName(language)+" with interactive language games based on real-life situations. Choose a level and start playing.",items,{language}),
   ...[...new Set(items.map(g=>g.level))].map(level=>makePage("/games/"+language+"/"+level,languageName(language)+" "+level.toUpperCase()+" Games","Explore free "+level.toUpperCase()+" "+languageName(language)+" games for vocabulary, conversation and real-life practice.",items.filter(g=>g.level===level),{language,level}))
  ];
 }),
 ...games.map(game=>makePage(gamePath(game),game.title+" ("+game.level.toUpperCase()+")",game.description, games.filter(g=>g!==game&&g.language===game.language&&g.level===game.level),{language:game.language,level:game.level,game}))
];
export const getPublicGamePage=path=>publicGamePages.find(p=>p.path===path.replace(/\/+$/,""));
export const pageTitle=page=>page.title+" | Falowen Games";
export const gameBreadcrumbs=page=>[{path:"/games",label:"Games"},...(page.language?[{path:"/games/"+page.language,label:languageName(page.language)}]:[]),...(page.level?[{path:"/games/"+page.language+"/"+page.level,label:page.level.toUpperCase()}]:[]),...(page.game?[{path:page.path,label:page.game.title}]:[])];
