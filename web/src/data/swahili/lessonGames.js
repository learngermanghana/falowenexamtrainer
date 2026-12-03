export const SWAHILI_LESSON_GAMES={
 "A1:10":{title:"Sokoni · Nunua matunda na mboga",scene:"shop",intro:"Una shilingi elfu kumi. Nunua matunda na mboga sokoni. Bei hizi ni za mchezo tu.",labels:["Bajeti","Mawasiliano"],evidence:["Chungwa moja: shilingi 500.","Parachichi moja: shilingi 1,000.","Fungu moja la mchicha: shilingi 1,000."],rounds:[
 {title:"Nunua machungwa",prompt:"Unataka machungwa manne. Muuzaji anauliza: Unataka nini?",choices:[["Naomba machungwa manne, tafadhali.",[2,2],"Muuzaji anaweka machungwa manne. Jumla ni shilingi elfu mbili."],["Naomba machungwa mawili, tafadhali.",[3,1],"Unapata machungwa mawili badala ya manne. Unalipa shilingi elfu moja."]]},
 {title:"Uliza bei",prompt:"Unataka maparachichi mawili. Unauliza bei ya yote mawili vipi?",choices:[["Jumla ni shilingi ngapi?",[2,2],"Muuzaji anasema: Shilingi elfu mbili."],["Parachichi moja ni shilingi ngapi?",[2,1],"Muuzaji anasema: Shilingi elfu moja. Bado unahitaji kujua jumla."]]},
 {title:"Omba punguzo",prompt:"Unataka mafungu manne ya mchicha. Bei ni shilingi elfu nne. Unaomba punguzo vipi?",choices:[["Unaweza kupunguza bei kidogo, tafadhali?",[3,2],"Muuzaji anakubali shilingi elfu tatu na mia tano."],["Naomba mafungu manne ya mchicha, tafadhali.",[1,2],"Muuzaji anakupa mafungu manne kwa bei ya awali."]]}],reflection:"Eleza ulichonunua, uliza jumla na omba punguzo kwa heshima. Tumia naomba na tafadhali."}
};
export function getSwahiliLessonGame(level,day){return SWAHILI_LESSON_GAMES[level+":"+Number(day)]||null;}

// Original optional practice prompts aligned with the published A1 topics.
const daily=[
  [
    1,
    "Alfabeti na matamshi",
    "classroom",
    [
      [
        "Herufi gani huanza neno mama?",
        "M",
        "B"
      ],
      [
        "Herufi gani huanza neno baba?",
        "B",
        "M"
      ],
      [
        "Herufi gani huanza neno dada?",
        "D",
        "K"
      ]
    ]
  ],
  [
    2,
    "Salamu",
    "classroom",
    [
      [
        "Habari za asubuhi?",
        "Nzuri, asante.",
        "Kwa heri."
      ],
      [
        "Shikamoo!",
        "Marahaba!",
        "Mambo?"
      ],
      [
        "Unaitwa nani?",
        "Ninaitwa Amina.",
        "Ninatoka Kenya."
      ]
    ]
  ],
  [
    3,
    "Mapishi",
    "restaurant",
    [
      [
        "Unahitaji nini kupika ugali?",
        "Unga wa mahindi na maji.",
        "Chai na sukari."
      ],
      [
        "Kwanza, unaosha mchele. Hatua inayofuata?",
        "Kisha, ongeza maji.",
        "Mwishowe, nunua mchele."
      ],
      [
        "Chagua agizo la kupika.",
        "Pika wali.",
        "Ninapenda wali."
      ]
    ]
  ],
  [
    4,
    "Nchi na lugha",
    "travel",
    [
      [
        "Unatoka wapi?",
        "Ninatoka Tanzania.",
        "Ninazungumza Kiswahili."
      ],
      [
        "Unazungumza lugha gani?",
        "Ninazungumza Kiswahili.",
        "Nina miaka ishirini."
      ],
      [
        "Juma anatoka Kenya. Eleza.",
        "Anatoka Kenya.",
        "Ninatoka Kenya."
      ]
    ]
  ],
  [
    5,
    "Familia",
    "housing",
    [
      [
        "Mama yako ni nani?",
        "Huyu ni mama yangu.",
        "Huyu ni kaka yangu."
      ],
      [
        "Una ndugu wangapi?",
        "Nina ndugu wawili.",
        "Nina miaka miwili."
      ],
      [
        "Huyu ni baba yako. Eleza.",
        "Huyu ni baba yangu.",
        "Huyu ni dada yangu."
      ]
    ]
  ],
  [
    6,
    "Mgahawani",
    "restaurant",
    [
      [
        "Unataka chai. Omba kwa heshima.",
        "Naomba chai, tafadhali.",
        "Sitaki chai."
      ],
      [
        "Unataka maji.",
        "Ninataka maji.",
        "Ninataka wali."
      ],
      [
        "Umemaliza kula. Uliza gharama.",
        "Jumla ni shilingi ngapi?",
        "Unaitwa nani?"
      ]
    ]
  ],
  [
    7,
    "Chakula na vinywaji",
    "restaurant",
    [
      [
        "Unapenda wali. Eleza.",
        "Ninapenda wali.",
        "Sipendi wali."
      ],
      [
        "Unataka kinywaji.",
        "Naomba maji.",
        "Naomba wali."
      ],
      [
        "Unapanga pikniki. Pendekeza matunda.",
        "Tulete matunda.",
        "Tulete vitabu."
      ]
    ]
  ],
  [
    8,
    "Namba na umri",
    "classroom",
    [
      [
        "Una miaka 25. Jibu.",
        "Nina miaka ishirini na tano.",
        "Nina miaka kumi na tano."
      ],
      [
        "Una watoto wawili. Jibu.",
        "Nina watoto wawili.",
        "Nina watoto watatu."
      ],
      [
        "Ndugu ana miaka 14.",
        "Ana miaka kumi na minne.",
        "Ana miaka arobaini."
      ]
    ]
  ],
  [
    9,
    "Marafiki",
    "friends",
    [
      [
        "Eleza rafiki mmoja mrefu.",
        "Rafiki mrefu.",
        "Marafiki warefu."
      ],
      [
        "Alika rafiki kucheza mpira.",
        "Je, ungependa kucheza mpira?",
        "Soko liko wapi?"
      ],
      [
        "Pendekeza uwanja.",
        "Tukutane uwanjani.",
        "Tukutane hospitalini."
      ]
    ]
  ],
  [
    11,
    "Dukani",
    "shop",
    [
      [
        "Uliza kama kuna sabuni.",
        "Mna sabuni?",
        "Mna umri gani?"
      ],
      [
        "Uliza bei.",
        "Bei ni shilingi ngapi?",
        "Unatoka wapi?"
      ],
      [
        "Unataka kulipa.",
        "Naomba kulipa.",
        "Naomba kuondoka bila kulipa."
      ]
    ]
  ],
  [
    12,
    "Siku na tarehe",
    "classroom",
    [
      [
        "Leo ni Monday.",
        "Leo ni Jumatatu.",
        "Leo ni Ijumaa."
      ],
      [
        "Tarehe 5 Machi.",
        "Tarehe tano Machi.",
        "Tarehe kumi Machi."
      ],
      [
        "Uliza tarehe ya leo.",
        "Leo ni tarehe ngapi?",
        "Sasa ni saa ngapi?"
      ]
    ]
  ],
  [
    13,
    "Saa na shughuli",
    "housing",
    [
      [
        "Ni 7 a.m.",
        "Saa moja asubuhi.",
        "Saa saba asubuhi."
      ],
      [
        "Uliza muda.",
        "Sasa ni saa ngapi?",
        "Leo ni tarehe ngapi?"
      ],
      [
        "Unaamka kila asubuhi.",
        "Huamka kila asubuhi.",
        "Nililala jana."
      ]
    ]
  ],
  [
    14,
    "Vitu vya nyumbani",
    "housing",
    [
      [
        "Kiti kiko karibu nawe.",
        "Kiti kipo hapa.",
        "Kiti kipo kule."
      ],
      [
        "Funguo ziko ndani ya mfuko.",
        "Funguo zimo ndani ya mfuko.",
        "Funguo ziko juu ya meza."
      ],
      [
        "Uliza mahali pa chumba.",
        "Chumba kiko wapi?",
        "Chumba ni bei gani?"
      ]
    ]
  ],
  [
    15,
    "Shughuli za kila siku",
    "housing",
    [
      [
        "Unasoma sasa.",
        "Ninasoma sasa.",
        "Nilisoma jana."
      ],
      [
        "Unasoma kila asubuhi.",
        "Kila asubuhi, mimi husoma.",
        "Ninasoma kesho tu."
      ],
      [
        "Asha huamka mapema.",
        "Asha huamka mapema.",
        "Asha hulala mapema."
      ]
    ]
  ],
  [
    16,
    "Saa na siku",
    "classroom",
    [
      [
        "Ni 8 a.m.",
        "Saa mbili asubuhi.",
        "Saa nane asubuhi."
      ],
      [
        "Ni 9:30 a.m.",
        "Saa tatu na nusu asubuhi.",
        "Saa tisa na nusu asubuhi."
      ],
      [
        "Mkutano ni Monday.",
        "Jumatatu.",
        "Jumamosi."
      ]
    ]
  ],
  [
    17,
    "Burudani",
    "friends",
    [
      [
        "Unapenda kusoma.",
        "Ninapenda kusoma.",
        "Sipendi kusoma."
      ],
      [
        "Hupendi mpira.",
        "Sipendi kucheza mpira.",
        "Ninapenda kucheza mpira."
      ],
      [
        "Uliza kuhusu kuimba.",
        "Unapenda kuimba?",
        "Unaitwa nani?"
      ]
    ]
  ],
  [
    18,
    "Mjini",
    "travel",
    [
      [
        "Uliza mahali pa soko.",
        "Soko liko wapi?",
        "Soko ni bei gani?"
      ],
      [
        "Elekeza mtu upande wa kushoto.",
        "Geuka kushoto.",
        "Geuka kulia."
      ],
      [
        "Benki iko karibu na soko.",
        "Benki iko karibu na soko.",
        "Benki iko mbali na soko."
      ]
    ]
  ],
  [
    19,
    "Usafiri",
    "mobility",
    [
      [
        "Unasafiri kwa basi.",
        "Ninasafiri kwa basi.",
        "Ninasafiri kwa ndege."
      ],
      [
        "Unaenda mjini.",
        "Ninakwenda mjini.",
        "Ninatoka mjini."
      ],
      [
        "Kutoka nyumbani hadi sokoni.",
        "Kutoka nyumbani hadi sokoni.",
        "Kutoka sokoni hadi nyumbani."
      ]
    ]
  ],
  [
    20,
    "Hospitalini",
    "clinic",
    [
      [
        "Unajisikia vibaya.",
        "Ninaumwa.",
        "Ninafurahi."
      ],
      [
        "Kichwa kinauma.",
        "Kichwa kinauma.",
        "Mguu unauma."
      ],
      [
        "Omba kuonana na daktari.",
        "Naomba kuonana na daktari, tafadhali.",
        "Naomba kuonana na muuzaji."
      ]
    ]
  ]
];
for(const [day,title,scene,questions] of daily){SWAHILI_LESSON_GAMES["A1:"+day]={title,scene,intro:"Chagua jibu linalofaa katika kila hali.",labels:["Mazoezi","Mawasiliano"],rounds:questions.map(([prompt,right,other],i)=>({title:"Hatua "+(i+1),prompt,choices:(i%2?[[other,[0,0],"Soma hali tena na jaribu chaguo jingine."],[right,[2,2],"Jibu hili linafaa katika hali hii."]]:[[right,[2,2],"Jibu hili linafaa katika hali hii."],[other,[0,0],"Soma hali tena na jaribu chaguo jingine."]])})),reflection:"Tumia sentensi mbili au tatu kutoka kwenye mchezo kueleza mada ya somo."};}

const b1Cases=[
[18,"Safari bila stress","mobility",[["Basi limechelewa. Unahitaji taarifa gani?","Je, basi litaondoka lini?","Tiketi yangu ina rangi gani?"],["Rafiki anataka teksi lakini bajeti ni ndogo.","Tulinganishe gharama na muda kabla ya kuamua.","Tuchague bila kujadili gharama."],["Mwenyeji anasubiri.","Tumjulishe kuhusu kuchelewa na mpango mpya.","Tusimpe taarifa yoyote."]]],
[19,"Mipango na mawasiliano","team",[["Wenzako wana maoni tofauti.","Tusikilize maoni ya kila mmoja.","Tusikilize mtu mmoja tu."],["Mpango una tatizo.","Tueleze tatizo na kupendekeza suluhisho.","Tupuuze tatizo."],["Mmekubaliana.","Tuthibitishe majukumu na muda.","Tuondoke bila kupanga."]]],
[20,"Kutunza mazingira","river",[["Kuna taka nyingi mtaani.","Tutenganishe taka kulingana na aina.","Tutupe taka mtoni."],["Unataka kuwashirikisha majirani.","Tupange siku ya usafi pamoja.","Tusizungumze na majirani."],["Unataka kutathmini mpango.","Tulinganishe kiasi cha taka kabla na baada.","Tudai umefanikiwa bila kuangalia matokeo."]]]
];
for(const [day,title,scene,questions] of b1Cases){SWAHILI_LESSON_GAMES["B1:"+day]={title,scene,intro:"Jadili hali hii na uchague hatua inayofaa.",labels:["Ushirikiano","Ufafanuzi"],rounds:questions.map(([prompt,right,other],i)=>({title:"Hatua "+(i+1),prompt,choices:i%2?[[other,[0,0],"Fikiria athari za chaguo hili kwa kundi."],[right,[2,2],"Eleza sababu ya uamuzi wako."]]:[[right,[2,2],"Eleza sababu ya uamuzi wako."],[other,[0,0],"Fikiria athari za chaguo hili kwa kundi."]]})),reflection:"Eleza tatizo, pendekeza suluhisho na toa sababu kwa kutumia kwa sababu au ingawa."};}
