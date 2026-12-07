(() => {
 const search=document.getElementById("course-search"); if(!search)return;
 const buttons=[...document.querySelectorAll("[data-filter]")],cards=[...document.querySelectorAll("[data-course-category]")],sections=[...document.querySelectorAll(".collection")],count=document.getElementById("course-count");
 let category="all";
 function update(){const query=search.value.trim().toLowerCase();let visible=0;for(const card of cards){card.hidden=(category!=="all"&&card.dataset.courseCategory!==category)||!card.textContent.toLowerCase().includes(query);if(!card.hidden)visible++;}
 for(const section of sections){section.hidden=![...section.querySelectorAll("[data-course-category]")].some(card=>!card.hidden);const next=section.nextElementSibling;if(next?.classList.contains("browse"))next.hidden=section.hidden;}
 count.textContent=visible?visible+" course options":"No matching courses. Try a different search.";}
 buttons.forEach(button=>button.addEventListener("click",()=>{category=button.dataset.filter;buttons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));update();}));search.addEventListener("input",update);update();
})();