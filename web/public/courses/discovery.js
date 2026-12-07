(() => {
 const search=document.getElementById("course-search"); if(!search)return;
 const buttons=[...document.querySelectorAll("[data-filter]")],cards=[...document.querySelectorAll("[data-course-category]")],sections=[...document.querySelectorAll(".collection[id]")],count=document.getElementById("course-count");
 let category="all";
 function update(){const query=search.value.trim().toLowerCase();let visible=0;for(const card of cards){card.hidden=(category!=="all"&&card.dataset.courseCategory!==category)||!card.textContent.toLowerCase().includes(query);if(!card.hidden)visible++;}
 for(const section of sections){section.hidden=![...section.querySelectorAll("[data-course-category]")].some(card=>!card.hidden);const next=section.nextElementSibling;if(next?.classList.contains("browse"))next.hidden=section.hidden;}
 count.textContent=visible?visible+" course options":"No matching courses. Try a different search.";}
 buttons.forEach(button=>button.addEventListener("click",()=>{category=button.dataset.filter;buttons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));update();}));search.addEventListener("input",update);update();
})();
(() => {
 const form=document.getElementById("course-quiz");if(!form)return;
 const get=id=>document.getElementById(id);
 form.addEventListener("submit",event=>{
  event.preventDefault();
  const language=get("quiz-language").value,goal=get("quiz-goal").value,level=get("quiz-level").value;
  let title,description,href;
  if(language==="swahili"){title="Kiswahili";description="Explore A1 and ask about current options. Confirm your starting level.";href="/courses/swahili";}
  else if(level==="unknown"){title="Confirm your German level";description="A placement test is a better starting point than guessing.";href="/placement-test";}
  else if(level==="beginner"){title="German A1";description="Build a foundation before specialised study.";href="/courses/german-a1.html";}
  else if(goal==="exam"){title="German exam preparation";description="Practise for your intended exam level and confirm official requirements.";href="/exam-practice/"+level;}
  else if((goal==="work"||goal==="training")&&["a2","b1","b2","c1","c2"].includes(level)){title=goal==="training"?"German for Ausbildung":"Professional German";description="Review the starting level and availability. Continue general German if needed.";href=goal==="training"?"/professional-german/ausbildung":"/professional-german";}
  else {const next={a1:"a2",a2:"b1",b1:"b2",b2:"c1",c1:"c2",c2:"c2"}[level]||"a1";title="German "+next.toUpperCase();description="Explore this next level if you have completed your current level. Confirm with the placement test.";href="/courses/german-"+next+".html";}
  get("quiz-title").textContent=title;get("quiz-description").textContent=description;get("quiz-link").href=href;get("quiz-result").hidden=false;
  form.dispatchEvent(new CustomEvent("falowen:course-recommendation",{bubbles:true,detail:{language,goal,level,href}}));
 });
})();