// Weekly spelling lists (Year 3, Autumn 2) and the school test calendar.
// Each word: word | chunks (hyphens) | gap "tricky bit:decoy,decoy,decoy" (#n = nth time it appears) | wrong spellings | sentence | tip
// To add a new week: copy a block, change the words, and add a theme for it in content.js (or it borrows week 1's).

export const SCHOOL = {
  title: 'Year 3 Spellings: Autumn 2',
  firstTest: '2026-11-09',                 // Monday test for Week 1, then every Monday
  holidays: [['2026-12-19', '2027-01-03']],
  springStart: '2027-01-04',
};

const RAW = {
  1: { title: 'Statutory spellings', list: `
build|build|ui:u,i,ie|bild,buld,biuld|Let's build a fort out of lunch trays.|"ui" here says a short "i". Rule-breaker!
busy|bu-sy|u:i,e,oo|bisy,bizzy,buzy|The zombie teachers are very busy marking.|"u" here says "i". Rule-breaker!
calendar|cal-en-dar|ar:er,a,or|calender,calandar,callendar|Look at the calendar to see when it is Christmas.|Say it in your head as cal-EN-DAR to remember the "ar" at the end.
caught|caught|augh:ough,or,au|cort,caut,cought|I caught the slimy ball with one hand.|"augh" says "or" (like taught and daughter).
centre|cen-tre|tre:ter,tr,tra|sentre,centr,centur|The zombie is in the centre of the playground.|British spelling: "tre" at the end, like metre and theatre.
century|cen-tu-ry|tu:chu,ch,tue|sentury,centuary,centery|A century is one hundred years.|"c" before e says "s".
certain|cer-tain|ai:i,e,a|certin,sertain,certun|I am certain the zombies smell of socks.|The "ai" in "tain" is quiet, but it is spelled "ai" (like captain).
circle|cir-cle|le:el,ul,al|circel,sircle,cirkle|Sit in a circle for story time.|"le" ending: the e goes at the end, not "el".
complete|com-plete|ete:eat,eet,et|compleet,compleat,complet|I will complete my spelling test.|Magic "e" at the end makes the first e say its name.
consider|con-sid-er|er:a,ur,or|konsider,considur,concider|Please consider sharing your sweets.|Three beats: con-sid-er.` },
  2: { title: 'Suffix -ation', list: `
information|in-form-a-tion|tion:shun,sion,tian|informashun,infomation,informasion|The museum has information about dinosaurs.|Root word: inform. Add "ation".
sensation|sen-sa-tion|tion:shun,sion,tian|sensashun,sensasion,censation|The fart cannon was a sensation.|Root word: sense. Drop the e, add "ation".
adoration|a-dor-a-tion|or:ore,oor,aw|adoreation,adorashun,addoration|The puppy looked at me with adoration.|Root word: adore. Drop the e, add "ation".
preparation|prep-a-ra-tion|a:e,u,i|preperation,prepareation,preparashun|Preparation is the key to beating zombies.|Root word: prepare. Drop the e, add "ation".
admiration|ad-mi-ra-tion|mir:mire,mer,myr|admireation,admeration,admirashun|We looked at the castle with admiration.|Root word: admire. Drop the e, add "ation".
translation|trans-la-tion|trans:trance,tranz,trens|transelation,tranzlation,translashun|Can you give me a translation of this word?|Root word: translate. Drop the e, add "ion".
decoration|dec-o-ra-tion|o:a,u,oa|decaration,decorashun,deckoration|Put a decoration on the classroom door.|Root word: decorate. Drop the e, add "ion".
location|lo-ca-tion|c:k,ck,s|lokation,locashun,loacation|The secret location of the treasure is the sandpit.|Root word: locate. Drop the e, add "ion".
vibration|vi-bra-tion|vi:vy,ve,vie|vybration,vibrashun,vibrasion|I felt the vibration of a giant burp.|Root word: vibrate. Drop the e, add "ion".
celebration|cel-e-bra-tion|cel:sel,sell,cell|selebration,celabration,celebrashun|We had a celebration when we beat the zombies.|Root word: celebrate. "c" before e says "s".` },
  3: { title: 'Medic + revision', list: `
medic|med-ic|ic:ick,ik,ec|medick,medik,meddic|The medic put a plaster on my knee.|Root word for this week: medic. Spot it inside the next words!
medical|med-i-cal|cal:kal,cul,cle|medicle,medikal,meddical|A medical kit has plasters and bandages.|medic + al
medicine|med-i-cine|cine:sine,sin,cin|medisine,medicin,medecine|Yuck, this medicine tastes like old socks.|"c" before i says "s".
medication|med-i-ca-tion|ca:ka,cka,sa|medicashun,medakation,medecation|The doctor gave Grandma her medication.|medic + ation
paramedic|par-a-med-ic|a#2:e,u,o|paremedic,paramedick,parramedic|The paramedic drove the ambulance with the lights on.|para + medic
because|be-cause|au:or,o,aw|becos,becuase,becorse|I am laughing because the zombie fell over.|"au" here says "o". Big Elephants Can Always Understand Small Elephants.
beautiful|beau-ti-ful|eau:ue,eu,ew|butiful,beautyful,beutiful|What a beautiful sunny day.|"eau" says "you". Only one l at the end of "ful".
clothes|clothes|othes:oze,ose,oths|cloze,clothz,cloathes|Put your dirty clothes in the wash basket.|Spot the word "the" hiding in clothes.
improve|im-prove|ove:oov,uve,oove|impruve,improov,inprove|Practise every day to improve your spelling.|"o" says "oo" in this word.
parents|par-ents|ents:ence,ints,unts|parence,parints,perents|My parents say I must brush my teeth.|Two beats: par-ents.` },
  4: { title: 'History word family', list: `
history|his-to-ry|to:tu,ter,t|histery,histry,hisstory|We are learning about history at school.|Root word for this week: history. Spot it inside the next words!
historic|his-tor-ic|ic:ick,ik,ec|historick,historik,histeric|The castle is a historic building.|history becomes historic.
historical|his-tor-i-cal|cal:kal,cle,cul|historicle,historikal,histerical|We watched a historical film about knights.|historic + al
historically|his-tor-i-cal-ly|cally:caly,cly,kly|historicaly,historicly,historikly|Historically, children wrote on slates.|historical + ly. Two l's!
historian|his-tor-i-an|ian:ean,en,yan|historean,historien,historyan|A historian studies the past.|A historian is a person who studies history.
prehistory|pre-his-to-ry|pre:pri,pree,pra|prihistory,prehistery,prehisstory|Dinosaurs lived in prehistory.|pre means before. pre + history.
prehistoric|pre-his-tor-ic|pre:pri,pree,per|prehistorick,prihistoric,prehisteric|A T-rex is a prehistoric monster.|pre + historic
histories|his-tor-ies|ies:ys,eys,yes|historys,historeys,histores|The book has histories of every king.|history becomes histories: change the y to i, then add "es".
story|sto-ry|ry:rie,rey,ree|storie,stori,storry|Tell me a story about a zombie dinner lady.|"y" at the end says "ee".
storytelling|sto-ry-tell-ing|tell:tel,tal,tall|storitelling,storytelin,storytaling|We had storytelling round the campfire.|story + tell + ing` },
  5: { title: 'Vary + revision', list: `
vary|va-ry|a:ai,e,air|vairy,varey,varry|The weather can vary from day to day.|Root word for this week: vary.
varied|var-ied|ied:yed,eed,id|varyed,vareed,varid|We had a varied lunch with lots of different food.|vary becomes varied: change the y to i, then add "ed".
varies|var-ies|ies:ys,eys,ese|varys,vareys,varrys|The price of sweets varies from shop to shop.|vary becomes varies: change the y to i, then add "es".
variety|va-ri-e-ty|iety:ety,aty,iaty|varity,varietty,vairiety|The shop sells a variety of smelly cheeses.|Four beats: va-ri-e-ty.
various|var-i-ous|ous:us,ious,ouse|varius,varyous,varouse|There are various ways to beat a zombie.|"ous" says "us".
climb|climb|mb:m,mm,mbe|clime,clim,climbe|Can you climb to the top of the climbing frame?|Silent b at the end, a ninja letter.
whole|whole|wh:h,w,wo|hoal,whol,wole|I ate the whole pizza by myself.|"wh" says "h" here.
people|peo-ple|eo:ee,e,eeo|peeple,pepole,peopel|Lots of people came to watch the show.|The "o" is silent in people.
sugar|sug-ar|ar:er,a,ur|shuger,suger,shugar|Too much sugar is bad for your teeth.|"s" here says "sh".
hour|hour|h:w,o,a|houre,howr,hower|Lunch is in one hour.|Silent h: the word starts with an "ow" sound.` },
  6: { title: 'Suffix -ure', list: `
nature|na-ture|ture:cher,tcher,chure|nacher,natcher,naturre|We went on a nature walk.|"ture" says "cher".
picture|pic-ture|ture:cher,chure,tcher|picsher,picher,pikture|Draw a picture of a zombie teacher.|"ture" says "cher".
treasure|trea-sure|sure:zure,sher,zher|treshure,tresure,treazure|The pirates buried their treasure on the field.|"ea" here says a short "e" (like bread).
measure|mea-sure|ea:e,ee,ae|mesure,meazure,measher|Measure how long your bogey is.|"ea" here says a short "e" (like bread).
pleasure|plea-sure|ea:e,ee,ai|plesure,pleazure,plezher|It is a pleasure to meet you.|"ea" here says a short "e" (like bread).
creature|crea-ture|ea:ee,e,ia|creecher,creture,creeture|A slimy creature crawled out of the pond.|"ea" here says a long "ee" (like eat).
gesture|ges-ture|g:j,dg,ge|jesture,gescher,gestur|Wave your hand as a friendly gesture.|"g" before e says "j".
departure|de-par-ture|ture:cher,tcher,chure|departcher,deparcher,departur|The departure board said the train was late.|depart + ure
pressure|pres-sure|ss:s,sh,c|presure,preshure,pressur|Squeeze the custard pie with lots of pressure.|press + ure. Keep both s's!
enclosure|en-clo-sure|sure:zure,zher,shure|enclozure,enclosher,enclosur|The lions are in a big enclosure at the zoo.|enclose + ure` },
  xmas: { title: 'Christmas Special', list: `
christmas|christ-mas|ch:c,k,ck|crismas,chrismas,kristmas|We open presents on Christmas morning.|"ch" says "k" and the "t" is silent.
december|de-cem-ber|c:s,ss,k|desember,decembur,disember|Christmas is in December.|Months always start with a capital letter.
present|pres-ent|ent:unt,int,ant|prezent,presant,presunt|I hope my present is a rubber chicken.|Two beats: pres-ent.
reindeer|rein-deer|ei:ai,ay,a|raindeer,reindear,raindear|Santa's reindeer pull the sleigh.|"ei" says "ay" (like rein and eight).
sleigh|sleigh|eigh:ay,ai,ey|sleygh,sliegh,slaigh|Santa's sleigh flew over the school.|"eigh" says "ay" (like eight and weigh).
chimney|chim-ney|ey:y,ee,ie|chimny,chimnee,chimley|Santa climbs down the chimney.|"ey" at the end says "ee".
stocking|stock-ing|ck:k,c,kk|stoking,stocing,stokking|Hang your stocking by the fire.|"ck" comes straight after a short vowel.
snowflake|snow-flake|ake:aik,ayk,ack|snoflake,snowflaik,snowflak|Every snowflake is different.|Two words stuck together: snow + flake.
angel|an-gel|el:le,al,ul|anjel,angul,angell|The angel goes on top of the tree.|"g" before e says "j".
celebrate|cel-e-brate|cel:sel,sell,cell|selebrate,celabrate,celebrait|Let's celebrate beating the zombies!|"c" before e says "s".` },
};

function parseGap(word, gap) {
  const [target, decoys] = gap.split(':');
  let [bit, nth] = target.split('#');
  nth = +(nth || 1);
  let at = -1;
  for (let i = 0; i < nth; i++) at = word.indexOf(bit, at + 1);
  return { at, bit, decoys: decoys.split(',') };
}

export const WEEKS = {};
for (const key of Object.keys(RAW)) {
  const { title, list } = RAW[key];
  WEEKS[key] = {
    key, title,
    words: list.trim().split('\n').map(line => {
      const [w, chunks, gap, miss, sentence, tip] = line.split('|');
      return { w, chunks: chunks.split('-'), gap: parseGap(w, gap), miss: miss.split(','), sentence, tip };
    }),
  };
}

// ---------- Calendar ----------
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const inHoliday = s => SCHOOL.holidays.some(([a, b]) => s >= a && s <= b);

export function schedule() {
  let d = parse(SCHOOL.firstTest);
  const out = [];
  for (const k of [1, 2, 3, 4, 5, 6]) {
    while (inHoliday(ymd(d))) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7);
    out.push({ key: k, test: ymd(d) });
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7);
  }
  return out;
}
// The week to practise today: the next test that hasn't happened yet, Christmas in the holidays
export function currentWeek(today = ymd(new Date())) {
  const next = schedule().find(w => w.test >= today);
  if (next) return next.key;
  if (today < SCHOOL.springStart) return 'xmas';
  return 6;
}
export function testDateText(key) {
  const w = schedule().find(x => x.key === key);
  if (!w) return '';
  return parse(w.test).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 'xmas'];
