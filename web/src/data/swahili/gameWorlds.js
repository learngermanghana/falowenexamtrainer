// Each choice supplies illustrative meter changes and a narrative consequence.
export const SWAHILI_GAME_WORLDS = {
  A1: {
    title: "Salamu darasani",
    scene: "classroom",
    intro: "Umefika darasani. Salimia watu na ujitambulishe.",
    labels: ["Uwazi", "Ukarimu"],
    rounds: [
      {
        title: "Asubuhi",
        prompt: "Unakutana na mwalimu asubuhi. Unasemaje?",
        choices: [
          ["Habari za asubuhi, mwalimu?", [2, 1], "Mwalimu anajibu, “Nzuri, asante.”"],
          ["Shikamoo, mwalimu.", [1, 2], "Mwalimu anajibu, “Marahaba. Karibu!”"],
        ],
      },
      {
        title: "Jina lako",
        prompt: "Mwanafunzi mpya anauliza, “Unaitwa nani?” Unajibuje?",
        choices: [
          ["Ninaitwa Amina. Wewe unaitwa nani?", [2, 2], "Anakuambia, “Ninaitwa Baraka.”"],
          ["Jina langu ni Amina. Nimefurahi kukutana nawe.", [2, 1], "Anatabasamu na kusema, “Nami pia.”"],
        ],
      },
      {
        title: "Kuagana",
        prompt: "Somo limekwisha. Unasemaje unapoondoka?",
        choices: [
          ["Kwa heri! Tutaonana kesho.", [2, 1], "Baraka anajibu, “Tutaonana kesho!”"],
          ["Asante kwa somo, mwalimu. Kwa heri!", [1, 2], "Mwalimu anajibu, “Karibu. Kwa heri!”"],
        ],
      },
    ],
    reflection: "Jitambulishe kwa jina lako. Kisha sema salamu moja na njia moja ya kuagana.",
  },
  A2: {
    title: "Kupanga wikendi pamoja",
    scene: "mobility",
    intro: "Wewe na rafiki yako mnataka kutoka Jumamosi. Kubalianeni kuhusu mahali, muda na usafiri.",
    labels: ["Muda", "Gharama ndogo", "Urahisi"],
    rounds: [
      {
        title: "Mahali pa kukutana",
        prompt: "Rafiki yako anapendekeza mkutane mjini. Mnaweza kukaa kwenye bustani au mkahawani.",
        choices: [
          ["Tukutane bustanini. Kuingia ni bure.", [1, 2, 0], "Mtaokoa pesa, lakini mtahitaji mahali pengine mvua ikinyesha."],
          ["Tukutane mkahawani. Tunaweza kukaa ndani.", [1, -1, 2], "Mtakuwa na sehemu ya kukaa hata mvua ikinyesha, lakini mtanunua vinywaji."],
        ],
      },
      {
        title: "Muda wa kukutana",
        prompt: "Rafiki yako anafanya kazi Jumamosi hadi saa tisa alasiri. Unapendekeza muda gani?",
        choices: [
          ["Je, tunaweza kukutana saa nane mchana?", [2, 0, 0], "Mtapata muda mrefu pamoja, lakini rafiki yako atalazimika kuondoka kazini mapema."],
          ["Tukutane saa kumi jioni ili uwe na muda wa kupumzika.", [0, 0, 2], "Rafiki yako atapumzika kwanza, lakini muda wenu pamoja utakuwa mfupi."],
        ],
      },
      {
        title: "Njia ya usafiri",
        prompt: "Mnaweza kwenda kwa basi au kwa teksi. Mtaenda vipi?",
        choices: [
          ["Twende kwa basi kwa sababu ni nafuu zaidi.", [0, 2, 0], "Mtalipa kidogo na kutenga muda wa kusubiri basi."],
          ["Tuchukue teksi na tugawane nauli.", [2, -1, 2], "Mtafika haraka zaidi na kila mmoja atalipa nusu ya nauli."],
        ],
      },
    ],
    reflection: "Mwambie rafiki yako mtakutana wapi, lini na mtaendaje. Tumia “kwa sababu” kueleza uamuzi mmoja.",
  },
  B1: {
    title: "Basi limechelewa",
    scene: "mobility",
    intro: "Unasafiri na wenzako kwenda kwenye tamasha. Basi limechelewa na mnahitaji kubadilisha mpango.",
    labels: ["Muda", "Bajeti", "Ushirikiano"],
    evidence: [
      "Basi lenu litachelewa kwa angalau dakika 45.",
      "Basi jingine litaondoka baada ya dakika 15, lakini linashusha abiria mbali na ukumbi.",
      "Teksi inaweza kuwapeleka hadi ukumbini, lakini nauli yake ni kubwa zaidi.",
    ],
    rounds: [
      {
        title: "Taarifa kutoka kwa mhudumu",
        prompt: "Mhudumu hajathibitisha muda mpya wa kuondoka. Unamuuliza nini kwanza?",
        choices: [
          ["Je, mnaweza kuthibitisha kama tiketi yetu inaweza kutumika kwa basi jingine?", [1, 2, 1], "Unajua masharti ya kubadili basi kabla ya kununua tiketi nyingine."],
          ["Je, mnaweza kututumia ujumbe mara tu muda mpya utakapojulikana?", [0, 1, 2], "Kundi linapata taarifa mpya, lakini bado linahitaji mpango wa akiba."],
        ],
      },
      {
        title: "Pendekezo kwa kundi",
        prompt: "Mmoja anataka kuokoa pesa. Mwingine anataka kufika kabla ya tamasha kuanza. Unapendekeza nini?",
        choices: [
          ["Tuchukue basi jingine, ingawa tutatembea hadi ukumbini.", [1, 2, 0], "Gharama inapungua, lakini mnahitaji kuhesabu muda wa kutembea."],
          ["Tugawane nauli ya teksi ili tujaribu kufika mapema.", [2, -1, 1], "Mnaelekea moja kwa moja ukumbini, lakini kila mtu analipa zaidi."],
        ],
      },
      {
        title: "Ujumbe kwa mwenyeji",
        prompt: "Mwenyeji anahitaji kujua kama mtachelewa. Unamwandikiaje?",
        choices: [
          ["Eleza kilichotokea, kisha toa muda wa makadirio wa kuwasili.", [1, 0, 2], "Mwenyeji anaweza kupanga mapokezi kwa kutumia makadirio yenu."],
          ["Omba msamaha na uulize kama mnaweza kuingia tamasha likiwa limeanza.", [0, 1, 2], "Mnajua utaratibu wa kuingia ikiwa mtachelewa zaidi."],
        ],
      },
    ],
    reflection: "Simulia kilichotokea na utetee mpango wako. Tumia “ingawa” kueleza jambo ambalo halikuwa rahisi kuamua.",
  },
  B2: {
    title: "Mpango wa kupunguza taka mtaani",
    scene: "river",
    intro: "Kamati ya mtaa ina bajeti ndogo. Tathmini mapendekezo ya kupunguza taka na eleza jinsi mtakavyopima mafanikio.",
    labels: ["Ushiriki", "Bajeti", "Ufuatiliaji"],
    evidence: [
      "Katika dodoso la kaya 40, kaya 26 zilisema zingetenganisha taka ikiwa kungekuwa na sehemu ya karibu ya kuzipeleka.",
      "Kituo kilichopo kinaweza kupokea taka kavu tu.",
      "Wafanyabiashara sokoni wanasema sehemu kubwa ya taka zao ni mabaki ya chakula. Uzito wa taka hizo bado haujapimwa.",
    ],
    rounds: [
      {
        title: "Mpango wa majaribio",
        prompt: "Bajeti inatosha kuanzisha mradi mmoja wa majaribio. Unatoa kipaumbele gani?",
        choices: [
          ["Weka sehemu ya kukusanya taka kavu karibu na kaya ili kupunguza umbali wa kuzifikisha kituoni.", [2, 1, 1], "Kaya zinaweza kushiriki kwa urahisi zaidi, lakini mpango huu haujashughulikia mabaki ya chakula."],
          ["Anza sokoni kwa kupima mabaki ya chakula na kujaribu kuyageuza kuwa mboji kwa kiwango kidogo.", [1, -1, 2], "Utapata data kuhusu mabaki ya chakula, lakini majaribio yatahitaji eneo na usimamizi."],
        ],
      },
      {
        title: "Kushughulikia pingamizi",
        prompt: "Baadhi ya wakazi wana wasiwasi kuhusu harufu na ratiba ya ukusanyaji. Unajibuje?",
        choices: [
          ["Kubalianeni juu ya ratiba ya ukusanyaji na mteue mtu wa kupokea malalamiko.", [2, 0, 2], "Wakazi wanajua watoe taarifa wapi, na kamati inaweza kurekebisha ratiba."],
          ["Punguza ukubwa wa majaribio hadi timu ithibitishe kuwa inaweza kusimamia eneo vizuri.", [0, 2, 1], "Gharama za mwanzo zinapungua, lakini kaya chache zitafikiwa."],
        ],
      },
      {
        title: "Kutathmini matokeo",
        prompt: "Kamati inataka kuamua kama iendeleze mradi baada ya mwezi mmoja. Utawasilisha ushahidi gani?",
        choices: [
          ["Linganisha uzito wa taka zilizotenganishwa kila wiki na idadi ya washiriki.", [1, 0, 2], "Kamati inaona mwenendo wa ushiriki na uzito, lakini bado inahitaji makadirio ya gharama za muda mrefu."],
          ["Linganisha gharama ya kila wiki na uandae muhtasari wa maoni ya wakazi na wafanyabiashara.", [2, 2, 1], "Kamati inaelewa gharama na uzoefu wa washiriki, lakini haitakuwa na kipimo cha moja kwa moja cha kiasi cha taka."],
        ],
      },
    ],
    reflection: "Tetea pendekezo lako kwa kutumia taarifa mbili kutoka kwenye kisa. Eleza kikomo kimoja cha ushahidi, kisha pendekeza hatua kwa kutumia “ili”.",
  },
};
