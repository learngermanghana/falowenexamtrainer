import {expect,test} from "@playwright/test";
import catalog from "../src/data/a1StoryCatalog.js";
import {getFocusedA1Story} from "../src/components/A1DayOneAdventure/focusedStories.js";

const identities=catalog.episodes.flatMap(episode=>[episode.lessonId,...episode.aliases]);
test("all A1 chapter adventures complete on desktop and touch layouts",async({page,context},info)=>{
 test.setTimeout(240000);
 await context.route("**/*",route=>new URL(route.request().url()).origin===new URL(info.project.use.baseURL).origin?route.continue():route.abort());
 await page.goto("/browser-tests/audit.html");
 await page.waitForFunction(()=>window.gameAudit);
 for(const identity of identities){
  await page.evaluate(id=>window.gameAudit.open(id),identity);
  const story=getFocusedA1Story(identity);
  const game=page.locator(`[data-focused-a1="${identity}"]`);
  await expect(game.getByRole("heading",{name:story.episode.title,exact:true})).toBeVisible();
  const choose=async name=>{
   const button=game.getByRole("button",{name,exact:true});
   if(info.project.use.hasTouch) await button.tap();
   else await button.press("Enter");
  };
  await choose("English help");
  await expect(game.locator(".english-copy")).toBeVisible();
  await choose("English help");
  for(let index=0;index<story.scenes.length;index++){
   const scene=story.scenes[index];
   await expect(game.getByRole("progressbar")).toHaveAttribute("aria-valuenow",String(index));
   if(index===0){
    await choose(scene.choices[1-scene.answer].text);
    await expect(game.getByRole("heading",{name:"Versuch es noch einmal"})).toBeVisible();
    await choose("Noch einmal versuchen");
   }
   await choose(scene.choices[scene.answer].text);
   await expect(game.getByRole("heading",{name:"Richtig!"})).toBeVisible();
   await choose(index===story.scenes.length-1?"Abenteuer abschließen":"Weiter");
  }
  await expect(game.getByRole("heading",{name:"Geschafft, Lukas!"})).toBeVisible();
  await expect(game.getByRole("progressbar")).toHaveAttribute("aria-valuenow","3");
  await expect(game.getByRole("list",{name:"Deine Sätze"}).getByRole("listitem")).toHaveCount(3);
  await expect(game.locator("input,textarea,details")).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>document.documentElement.clientWidth));
  await choose("Noch einmal spielen");
  await expect(game.getByRole("progressbar")).toHaveAttribute("aria-valuenow","0");
 }
});
