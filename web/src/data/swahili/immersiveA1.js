// Original optional game content, not tutor assignment questions or scoring keys.
import {SWAHILI_DAY_ONE} from "./dayOne";
const item=(id,label,icon)=>({id,label,icon});
export const A1_IMMERSIVE_SW={
 1:{title:"Maabara ya herufi",scene:"classroom",mode:"letters",intro:"Unganisha maneno na herufi zake.",steps:SWAHILI_DAY_ONE.vowels.map(({letter,word},i)=>({prompt:"Neno: "+word,listen:word,expected:letter,options:[...SWAHILI_DAY_ONE.vowels.slice(i).concat(SWAHILI_DAY_ONE.vowels.slice(0,i)).map(x=>item(x.letter,x.letter,""))].sort((a,b)=>a.id.localeCompare(b.id)),result:word+" · "+letter})).concat([{prompt:"Chagua silabi ya kwanza ya neno chai.",listen:"chai",expected:"cha",options:[item("sha","sha",""),item("cha","cha",""),item("che","che","")],result:"cha · chai"}]),reflection:"Soma mama, wewe, kiti, mtoto, kuku na chai kwa sauti."},
 2:{title:"Karibu darasani",scene:"classroom",mode:"dialogue",intro:"Kutana na watu na uzungumze nao.",steps:[
 {prompt:"Habari za asubuhi?",expected:"good",options:[item("bye","Kwa heri!","👋"),item("good","Nzuri, asante.","😊"),item("name","Ninaitwa Asha.","👤")],result:"Nzuri, asante!"},
 {prompt:"Mwalimu amekuja. Msalimie kwa heshima.",expected:"respect",options:[item("respect","Shikamoo, mwalimu.","🙋"),item("bye","Kwa heri.","👋")],result:"Marahaba! Karibu."},
 {prompt:"Unaitwa nani?",expected:"name",options:[item("country","Ninatoka Ghana.","🌍"),item("name","Ninaitwa Asha.","👤")],result:"Nimefurahi kukutana nawe."}],reflection:"Salimia rafiki, jitambulishe na uage."},
 3:{title:"Jikoni kwa Asha",scene:"restaurant",mode:"recipe",intro:"Pika ugali: chagua kiungo au hatua inayofuata.",steps:[
 {prompt:"Kwanza, chagua unga wa mahindi.",expected:"flour",options:[item("tea","chai","🍵"),item("flour","unga wa mahindi","🌽"),item("rice","mchele","🍚")],result:"Unga wa mahindi"},
 {prompt:"Kisha, ongeza maji kwenye sufuria.",expected:"water",options:[item("water","maji","💧"),item("salt","sukari","🧂"),item("milk","maziwa","🥛")],result:"Maji"},
 {prompt:"Chemsha maji, kisha ongeza unga huku ukikoroga.",expected:"stir",options:[item("serve","Pakua sasa","🍽️"),item("stir","Koroga na upike","🥄"),item("wash","Osha mchele","🍚")],result:"Koroga na upike"},
 {prompt:"Ugali umeiva. Sasa fanya nini?",expected:"serve",options:[item("serve","Pakua ugali","🍽️"),item("wash","Osha mchele","🍚")],result:"Ugali uko tayari!"}],reflection:"Eleza mapishi kwa kutumia kwanza, kisha na mwishowe."},
 4:{title:"Pasipoti ya lugha",scene:"travel",mode:"passport",intro:"Jaza kadi za wasafiri wa kubuni.",steps:[
 {prompt:"Amina anatoka Tanzania. Chagua nchi yake.",expected:"tz",options:[item("ke","Kenya","🇰🇪"),item("tz","Tanzania","🇹🇿"),item("gh","Ghana","🇬🇭")],result:"Amina · Tanzania"},
 {prompt:"Juma anatoka Kenya. Chagua nchi yake.",expected:"ke",options:[item("gh","Ghana","🇬🇭"),item("ke","Kenya","🇰🇪"),item("tz","Tanzania","🇹🇿")],result:"Juma · Kenya"},
 {prompt:"Amina anazungumza Kiswahili. Chagua lugha yake.",expected:"sw",options:[item("de","Kijerumani","💬"),item("en","Kiingereza","💬"),item("sw","Kiswahili","💬")],result:"Amina · Kiswahili"}],reflection:"Ninatoka… Ninazungumza…"},
 5:{title:"Familia ya Asha",scene:"housing",mode:"family",intro:"Kamilisha mti wa familia ya kubuni ya Asha.",steps:[
 {prompt:"Huyu ni mama ya Asha. Chagua mama.",expected:"mother",options:[item("sister","dada","👧"),item("mother","mama","👩"),item("father","baba","👨")],result:"Mama"},
 {prompt:"Huyu ni baba ya Asha. Chagua baba.",expected:"father",options:[item("father","baba","👨"),item("brother","kaka","👦"),item("sister","dada","👧")],result:"Baba"},
 {prompt:"Asha ana kaka mmoja. Chagua kaka.",expected:"brother",options:[item("mother","mama","👩"),item("brother","kaka","👦"),item("sister","dada","👧")],result:"Kaka"},
 {prompt:"Asha ana dada wawili. Chagua picha inayofaa.",expected:"sisters",options:[item("brother","kaka mmoja","👦"),item("sister","dada mmoja","👧"),item("sisters","dada wawili","👧👧")],result:"Dada wawili"}],reflection:"Hawa ni wazazi wangu. Nina…"},
 6:{title:"Mhudumu wa mgahawa",scene:"restaurant",mode:"tray",intro:"Hudumia mteja: chagua chakula, kinywaji na bili.",steps:[
 {prompt:"Naomba wali na kuku, tafadhali.",expected:"chicken",options:[item("fish","wali na samaki","🐟"),item("chicken","wali na kuku","🍚🍗"),item("ugali","ugali nyama","🍖")],result:"Wali na kuku"},
 {prompt:"Naomba juisi ya embe, tafadhali.",expected:"mango",options:[item("water","maji","💧"),item("orange","juisi ya chungwa","🍊"),item("mango","juisi ya embe","🥭")],result:"Juisi ya embe"},
 {prompt:"Bei ya mchezo: chakula 6,000; juisi 2,000. Jumla ni shilingi ngapi?",expected:"8000",options:[item("6000","6,000","🧾"),item("8000","8,000","🧾"),item("10000","10,000","🧾")],result:"Bili · shilingi elfu nane"}],reflection:"Agiza chakula na kinywaji, uliza bili, kisha sema asante."}
};
