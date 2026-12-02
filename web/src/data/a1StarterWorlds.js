// Optional original practice, not assessment items. English hints support absolute beginners.
export const A1_STARTER={
 "A1-0.1":{name:"Hallo, neue Freunde!",icon:"👋",kind:"greetings",rounds:[
 {prompt:"Es ist 8 Uhr. Begrüße Lukas.",hint:"It is morning. Greet Lukas.",time:"08:00",person:"Lukas",say:"Hallo!",options:["Gute Nacht!","Guten Morgen!","Auf Wiedersehen!"],answer:1,reply:"Guten Morgen! Wie geht es dir?"},
 {prompt:"Lukas fragt: Wie geht es dir?",hint:"You feel good. Answer Lukas.",time:"08:00",person:"Lukas",say:"Wie geht es dir?",options:["Mir geht es gut, danke.","Ich heiße Lukas.","Gute Nacht!"],answer:0,reply:"Das freut mich!"},
 {prompt:"Es ist Abend. Du triffst Ama.",hint:"It is evening. Greet Ama.",time:"19:00",person:"Ama",say:"Hallo!",options:["Guten Morgen!","Gute Nacht!","Guten Abend!"],answer:2,reply:"Guten Abend! Schön, dich zu sehen."}]},
 "A1-0.2_1.1":{name:"Alphabet-Detektiv",icon:"🔤",kind:"letters",rounds:[
 {prompt:"Schreibe den Namen AMA.",hint:"Tap letters to make the name on the school card.",target:["A","M","A"],tiles:["M","A","L","A","S"],reply:"Hallo, Ama!"},
 {prompt:"Schreibe den Namen LUKAS.",hint:"Build Lukas's name badge.",target:["L","U","K","A","S"],tiles:["S","A","K","L","U","M"],reply:"Hallo, Lukas!"},
 {prompt:"Baue den Satz: I learn German.",hint:"Arrange the word tiles.",target:["Ich","lerne","Deutsch."],tiles:["Deutsch.","lerne","Ich","lernst"],reply:"Ich lerne Deutsch."}]},
 "A1-1.2":{name:"Wer macht was?",icon:"🧩",kind:"actions",rounds:[
 {prompt:"Ama: Ich lerne Deutsch.",hint:"Find the picture of Ama studying.",person:"Ama",objects:[["study","lernen"],["sleep","schlafen"],["play","spielen"]],answer:0,reply:"Ich lerne Deutsch."},
 {prompt:"Lukas: Du spielst Fußball.",hint:"Choose the action that matches the sentence.",person:"Lukas",objects:[["study","lernen"],["play","spielen"],["sleep","schlafen"]],answer:1,reply:"Du spielst Fußball."},
 {prompt:"Ama und Lukas: Wir wohnen in Accra.",hint:"Match the sentence to the house.",person:"Ama und Lukas",objects:[["play","spielen"],["study","lernen"],["home","wohnen"]],answer:2,reply:"Wir wohnen in Accra."}]},
 "A1-1.3":{name:"Mein Namensschild",icon:"🪪",kind:"badge",rounds:[
 {prompt:"Ich heiße Ama. Wähle das Namensschild.",hint:"Choose Ama's name badge.",objects:[["badge","Lukas"],["badge","Ama"],["badge","Nora"]],answer:1,reply:"Ich heiße Ama."},
 {prompt:"Finde den Tisch: der Tisch.",hint:"Find the table.",objects:[["book","das Buch"],["table","der Tisch"],["bag","die Tasche"]],answer:1,reply:"Das ist der Tisch."},
 {prompt:"Finde die Tasche.",hint:"Find the bag.",objects:[["bag","die Tasche"],["table","der Tisch"],["book","das Buch"]],answer:0,reply:"Das ist die Tasche."},
 {prompt:"Finde das Buch.",hint:"Find the book.",objects:[["table","der Tisch"],["bag","die Tasche"],["book","das Buch"]],answer:2,reply:"Das ist das Buch."}]}
};
