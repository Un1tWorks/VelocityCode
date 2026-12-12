// Jocul Drop, date demo. Lista de răspunsuri ține loc de server: ecranul primește doar cerințele
// și verdictul, niciodată lista. Când A face ruta, un model AI va judeca și ce nu e pe listă.
import { getLang, tr, type Lang } from "./i18n";
import { bankEn } from "./mock-drop-en";
import { artists } from "./mock-fan";

/** Treptele, de la ce spune toată lumea la ce nu spune nimeni. Un punct înseamnă 10 metri. */
export const dropGrades = [
  { get name() { return tr("Nimic", "Nothing"); }, points: 0, get line() { return tr("Globul a rămas pe loc.", "The ball didn't move."); } },
  { get name() { return tr("Hit de radio", "Radio hit"); }, points: 10, get line() { return tr("L-au spus toți.", "Everyone said it."); } },
  { get name() { return tr("Remix", "Remix"); }, points: 15, get line() { return tr("Părea rar. Mulți au gândit la fel.", "It felt rare. Plenty of people thought the same."); } },
  { get name() { return tr("Fața B", "B-side"); }, points: 30, get line() { return tr("Îl știu cei care ascultă tot albumul.", "Known by those who play the whole album."); } },
  { get name() { return tr("Vinil rar", "Rare vinyl"); }, points: 60, get line() { return tr("Puțini au ajuns până aici.", "Few people made it this deep."); } },
  { get name() { return tr("Demo pierdut", "Lost demo"); }, points: 85, get line() { return tr("Aproape nimeni nu și l-a amintit.", "Almost nobody remembered it."); } },
  { get name() { return tr("Nelansată", "Unreleased"); }, points: 100, get line() { return tr("Doar tu ai spus asta.", "Only you said this."); } },
] as const;

export type DropPrompt = { id: number; text: string };
export type DropVerdict = { answer: string; grade: number };
export type DropRival = { name: string; rating: number };

/** Șase liste separate de „|”, câte una pentru fiecare treaptă. Variantele aceluiași răspuns sunt legate cu „/”. */
const bank: [string, string][] = [
  ["Un instrument muzical", "chitară/chitară electrică, pian, tobe/baterie, vioară | saxofon, violoncel, flaut, trompetă | acordeon, nai, harpă, clarinet, ukulele, orgă, bas/chitară bas, xilofon | țambal, muzicuță, contrabas, oboi, trombon, banjo, mandolină, cimpoi, tamburină, maracas, trianglu/triunghi, sintetizator/clape, fluier, castaniete | fagot, tubă, corn, sitar, cobză, gong, djembe, bongo, balalaică, kazoo, violă, ocarină, timpane, lăută, bucium, marimba, drâmbă | theremin, tulnic, celestă, spinetă, clavecin, koto, handpan/hang, keytar, vuvuzela, kalimba, cajon, buzuki, shamisen, duduk, bandoneon, glockenspiel, vibrafon, ferăstrău"],
  ["Ceva ce pui în rucsac la festival", "telefon, apă/sticlă de apă, bani/portofel, haine/tricou | încărcător, baterie externă, buletin/acte, cremă de soare | ochelari de soare, șapcă, pelerină de ploaie, prosop, dezodorant, șervețele, bilet, căști | dopuri de urechi, lanternă, pături/pătură, periuță de dinți, pastă de dinți, plasturi, spray de țânțari, hanorac, șosete, cort, sac de dormit, medicamente | evantai, șlapi, cărți de joc, pungi, balsam de buze, oglindă, sclipici, brichetă, aparat foto, gumă de mestecat, batic, umbrelă, săpun, prezervative | bandă adezivă, ață de cusut, hamac, fluier, steag, pilă de unghii, harta/hartă, cretă, magnezium, busolă, cârlige de rufe, ață dentară, bicarbonat"],
  ["Ceva ce mănânci de la o rulotă", "burger/hamburger, cartofi prăjiți, pizza, hot dog | șaorma/kebab, mici, clătite, înghețată | taco/tacos, burrito, gofre, langoș, porumb, kurtoș/kürtőskalács, sandviș, aripioare | noodles/tăiței, falafel, quesadilla, nachos, gogoși, vată de zahăr, pui prăjit, popcorn, frigărui, cârnați, bao | churros, corn dog, pad thai, gyoza, poke, ramen, pulled pork, covrigi, inele de ceapă, crevete, calamari, focaccia, brioșe, dumplings | arancini, takoyaki, empanada, okonomiyaki, samosa, plăcintă cu brânză, bubble waffle, pita cu halloumi/halloumi, ceviche, castane, mochi, banh mi, arepa"],
  ["Un gen muzical", "rock, pop, rap/hip hop, manele | house, techno, jazz, metal | trap, reggae, blues, electro/electronică, folk, populară, clasică/muzică clasică, punk | indie, disco, drum and bass, dubstep, r&b/rnb, soul, country, latino, trance, operă, funk, k-pop | ska, gospel, grunge, ambient, lo-fi, reggaeton, synth-pop, swing, garage, psytrance, hardstyle, bossa nova, salsa, afrobeat | shoegaze, dub, fado, klezmer, zydeco, vaporwave, amapiano, math rock, trip hop, madrigal, doina/doină, flamenco, breakcore, chiptune, krautrock, gregoriană, bluegrass, electroclash"],
  ["Ceva care face zgomot", "tobă, mașină, câine, boxă | avion, motocicletă, tren, copil/bebeluș | claxon, sirenă, aspirator, drujbă, alarmă, telefon, tunet, ceas/deșteptător | bormașină, blender, concert, artificii, elicopter, mașină de spălat, clopot, cocoș, fluier, televizor, pisică, uscător de păr, tractor | lift, mașină de tuns iarba, greier, ploaie, popcorn, balon, scaun, ușă, frigider, broască, vuvuzela, ciocan, tastatură, broscuță | artere, pungă de chipsuri, velcro/scai, gheață, stomac/burtă, vulcan, râșniță, cicadă, pescăruș, fermoar, imprimantă, genunchi, foarfecă, avalanșă, gheizer, balama, ciocănitoare"],
  ["Ceva rotund", "minge, roată/roți, soare, lună | pământ/planetă, măr, farfurie, monedă | glob, portocală, pizza, nasture, inel, ceas, balon, cerc | vinil/disc, glob disco, covrig, ochi, volan, clătită, mărgea, biscuit, gogoașă, cd, capac, hublou | pupilă, cerneală, lentilă, melon/pepene, biliard/bilă, perlă, medalie, farfurie zburătoare, tabletă/pastilă, burger, roată de cașcaval, tobă, tambur, semafor | hula hoop, puc, eclipsă, petri/vas petri, jeton, inel de ceapă, gura de canal/capac de canal, mandală, boabă de mazăre, atol, rozetă, zero, iglu, monoclu, hamster"],
  ["Ceva ce faci la un concert", "cânți/cânt, dansezi/dans, sari/sar, filmezi/filmez | țipi/țip/strigi, aplauzi/aplaud, bei/beau, faci poze/poze | ridici mâinile, aprinzi lanterna, stai la coadă, îți pierzi vocea, plângi, te distrezi, asculți | te săruți/sărut, mănânci, cumperi tricou, fluieri, stai pe umeri, te împingi, îți faci prieteni, transpiri, bați din palme, aștepți | crowd surfing, mosh pit/pogo, îți cauți prietenii, cerși bis/ceri bisul, stai în ploaie, te uiți la ecran, mergi la toaletă, pierzi telefonul, dai cu capul/headbanging, fredonezi | adormi/dorm, ceri în căsătorie, prinzi o pană de chitară, îți scoți tenișii, ții un afiș, prinzi bagheta, faci karaoke, înveți versurile, suni pe cineva, dai autograf, numeri boxele"],
  ["Un animal care trăiește în mare", "pește, rechin, delfin, balenă | caracatiță, meduză, crab, țestoasă/broască țestoasă | căluț de mare, stea de mare, homar, focă, calmar, crevete, orcă, scoică | arici de mare, pisică de mare, morsă, ton, somon, murenă, macrou, sardină, hering, leu de mare, barracudă, melc de mare | sepie, narval, lamantin, peștele clovn/clovn, pește spadă, cod, stridie, coral, burete, krill, castravete de mare, pește balon, rechin ciocan, anemonă | dugong, nautil, pește lanternă, remora, pește piatră, celacant, beluga, langustă, dragon de mare, cașalot, plancton, anghilă, limax de mare, chimeră, isopod, pește lună, marsuin, guvid"],
  ["Un oraș din România", "București, Cluj/Cluj-Napoca, Timișoara, Iași | Constanța, Brașov, Sibiu, Craiova | Oradea, Galați, Ploiești, Arad, Pitești, Bacău, Suceava, Brăila | Alba Iulia, Baia Mare, Satu Mare, Târgu Mureș, Buzău, Deva, Bistrița, Botoșani, Focșani, Piatra Neamț, Râmnicu Vâlcea/Vâlcea, Târgoviște, Sinaia, Mangalia, Hunedoara, Tulcea | Sighișoara, Slatina, Reșița, Călărași, Giurgiu, Slobozia, Zalău, Vaslui, Roman, Mediaș, Turda, Lugoj, Făgăraș, Petroșani, Miercurea Ciuc, Sfântu Gheorghe, Alexandria, Câmpulung, Onești, Predeal | Sulina, Băicoi, Nucet, Jimbolia, Cernavodă, Sighetu Marmației/Sighet, Huși, Dorohoi, Caracal, Anina, Baia de Arieș, Băile Tușnad, Borsec, Solca, Cugir, Abrud, Beiuș, Odobești, Segarcea, Gherla, Calafat, Ocna Mureș, Brad, Copșa Mică, Moreni, Orșova, Urlați, Zimnicea, Mizil, Blaj, Azuga, Bușteni, Năvodari, Eforie, Carei, Dej, Ștei"],
  ["Un dans", "hora/horă, vals, tango, salsa | balet, hip hop, bachata, sârbă/sârba | samba, cha cha/cha-cha-cha, rumba, breakdance, flamenco, street dance, dans din buric, zumba | swing, pasodoble, quickstep, foxtrot, twist, jive, macarena, călușari/căluș, step, polka, contemporan, kizomba | rock and roll, ceardaș, lambada, mambo, shuffle, învârtita/învârtită, dansul pinguinului, menuet, moonwalk, limbo, can-can, dabke, merengue, charleston, floss, brâul/brâu | haka, capoeira, mazurcă, lindy hop, voguing, krump, butoh, sirtaki, gavotă, poloneză, bolero, jumpstyle, perinița/periniță, bollywood, hula, geamparale, forro, locking, popping"],
  ["Ceva ce găsești pe plajă", "nisip, scoici/scoică, umbrelă, prosop | șezlong, apă/mare/valuri, minge, oameni | pescăruș, alge, salvamar, castel de nisip, meduză, pietre/pietricele, înghețată, crab | porumb, gheretă, copii, doze, mucuri/chiștoc, sticlă, barcă, bar, colac, șlapi, ochelari, boxă, hidrobicicletă | jet ski, lopățică/găletușă, plasă de volei, pontoane/ponton, cocoteri/palmier, cremă de soare, capac de bere, carte, câine, hamac, plasă de pescuit, urme de pași, placă de surf, steag | detector de metale, sticlă șlefuită, inel pierdut, lemn plutitor, ou de țestoasă, mesaj în sticlă, epavă, bidon, zmeu, dig, monede/monedă, chihlimbar, purice de nisip, jucărie, os de sepie, ancoră, cabină de schimb"],
  ["O culoare", "roșu, albastru, verde, galben | negru, alb, roz, mov | portocaliu, maro, gri, violet, turcoaz, bej, auriu, argintiu | bleumarin, vișiniu, crem, lila, grena, bleu, indigo, kaki, cărămiziu, turcoaz deschis, fucsia, corai | magenta, cyan, purpuriu, olive/oliv, ivoriu, mentă, lavandă, muștar, piersică, ocru, stacojiu, bordo, smarald, safir, rubiniu, teracotă, cupru | carmin, ultramarin, cobalt, sepia, azuriu, siena, umbra, cinabru, celadon, malachit, taupe, vermillon/vermion, caramel, antracit, șofran, verde praz, ciclamen, pistachio/fistic, somon, acvamarin, vernil"],
  ["Ceva care luminează", "soare, bec, lanternă, lună | stea/stele, lampă, lumânare, telefon | foc, far, fulger, neon, reflector, licurici, televizor, semafor | glob disco, felinar, artificii, brichetă, laser, led, ecran, chibrit, candelă, torță, veioză, stroboscop | meduză, auroră/aurora boreală, cometă, girofar, brățară luminoasă, jar, lavă, lustră, ceas digital, bliț, rachetă de semnalizare, frigider, stop/stopuri, tastatură, proiector | pește lanternă, uraniu, fosfor, lichen, ciupercă bioluminiscentă, arc electric, pulsar, supernovă, plancton, sudură/aparat de sudură, microunde/cuptor cu microunde, meteorit, plasmă, opaiț, tub catodic, scorpion"],
  ["O băutură fără alcool", "apă, suc, cola/coca cola/pepsi, limonadă | cafea, ceai, fanta, suc de portocale/fresh | lapte, sprite, energizant, ice tea/ceai rece, apă minerală, apă tonică, ciocolată caldă, bere fără alcool | milkshake, smoothie, socată, compot, iaurt/iaurt de băut, schweppes, ayran, suc de roșii, apă de cocos, cacao, frappe, sirop | kombucha, bubble tea, matcha, kefir, mojito fără alcool/virgin mojito, suc de mere, borș, sana, ginger ale, espresso tonic, cappuccino, lapte de migdale, granita, bragă | kvas/cvas, horchata, lassi, suc de mesteacăn/sevă de mesteacăn, mate/yerba mate, chai, tamarind, rooibos, hibiscus, suc de varză/moare, suc de sfeclă, root beer, suc de aloe, julep, rodie"],
  ["Ceva ce pierzi la un festival", "telefon, bani/portofel, prieteni, voce | chei, brățară, bilet, mințile/minte | ochelari, pantof/adidași, șapcă, buletin, somn/ore de somn, căști, timp, brichetă | cercei/cercel, încărcător, rucsac, hanorac, loc din față/locul, auz, baterie, cort, inel, răbdare, card, simțul timpului | umbrelă, pelerină, lentilă de contact, unghie, pahar, rușine, trenul/tren, tricou, echilibru, ruj, orientarea, ultimul autobuz/autobuz, pariu, calorii | inhibiții, capacul de la obiectiv, memorie, lanț, dinte/dinți, semnal, șosetă, nasture, aparat dentar, încrederea, numărul de telefon, sprânceană/gene false, cuie de cort, demnitate, iubit/iubită"],
  ["Un fruct", "măr/mere, banană, portocală, căpșună | pară/pere, strugure, pepene, kiwi | cireșe, ananas, piersică, lămâie, mango, prună, zmeură, caisă | afine, mandarină, vișină, mure, rodie, avocado, grapefruit, smochină, nectarină, coacăze, cocos, gutuie | papaya, pomelo, lime, curmală, corcodușă, agrișe, litchi/lychee, fructul pasiunii/maracuja, dudă, clementină, fructul dragonului/pitaya, goji, merișoare | durian, rambutan, kaki, carambola, physalis, jackfruit, kumquat, moșmoană, guava, bergamotă, coarnă, porumbe, cătină, măceșe, yuzu, tamarind, salak, longan, mangostan, feijoa, scorușe, roșie, măslină"],
  ["Ceva ce porți pe cap", "șapcă, pălărie, căciulă, ochelari | cască, căști, bentiță/bandană, glugă | coroană, perucă, batic, eșarfă, tiară/diademă, turban, coif, păr | beretă, coroniță de flori, mască, agrafă, elastic, voal, caschetă/cipilică, pălărie de paie, joben, sombrero, urechi de pisică, clamă | fes, basma, chipiu, pălărie de cowboy, ochelari de înot, cască de înot, mitră, kippa, coc, antifoane, lanternă frontală/frontală, prosop, maramă, moț | clop, fedora, tichie, bowler/melon, boneta/bonetă, coroana de spini, ushanka/rusească, fascinator, toca/tocă, hijab, pălărie de vrăjitoare, aureolă, burka, cunună, gugiuman, cască vr, coarne de ren, pana/pană, comănac, pălărie de folie"],
  ["O țară din Europa", "România, Franța, Italia, Spania | Germania, Grecia, Anglia/Marea Britanie/Regatul Unit, Portugalia | Ungaria, Bulgaria, Austria, Polonia, Olanda, Belgia, Suedia, Elveția | Serbia, Ucraina, Norvegia, Danemarca, Croația, Finlanda, Cehia, Irlanda, Moldova/Republica Moldova, Turcia, Rusia, Slovacia | Slovenia, Albania, Islanda, Estonia, Letonia, Lituania, Malta, Cipru, Luxemburg, Monaco, Vatican, Scoția, Bosnia/Bosnia și Herțegovina, Belarus | Liechtenstein, San Marino, Andorra, Muntenegru, Macedonia de Nord/Macedonia, Kosovo, Țara Galilor, Georgia, Armenia, Azerbaidjan"],
  ["O trupă sau un artist din România", "Holograf, Voltaj, Inna, Smiley | Phoenix, Irina Rimes, The Motans, Loredana | 3 Sud Est, BUG Mafia, Vama/Vama Veche, Vița de Vie, Iris, Andra, Delia, Carla's Dreams | Subcarpați, Coma, Luna Amară, Paraziții, Taxi, Direcția 5, Cargo, Akcent, Compact, Alexandra Stan, Morandi, Puya, Antonia, Guess Who, Connect-R, Theo Rose | Omul cu Șobolani, Robin and the Backstabbers, Fără Zahăr, Animal X, Bosquito, byron, Grimus, Simplu, Hi-Q, Pasărea Colibri, Maria Tănase, Andre, Golan, Șuie Paparude, Macanache, Deliric, Alina Eremia, Roa, Ducu Bertzi | Sfinx, Mondial, Sofia Vicoveanca, Gheorghe Zamfir, Dirty Shirt, Trooper, Timpuri Noi, Bucovina, Negură Bunget, Argatu, Jurjak, Ada Milea, Margareta Pâslaru, Zmei3, Via Daca, Toulouse Lautrec, Fine It's Pink, Les Elephants Bizarres, Balanescu, Anda Adam, Genius, Sarmalele Reci, Kumm, Urma"],
  ["Un mijloc de transport", "mașină, autobuz, tren, avion | bicicletă, metrou, tramvai, trotinetă | motocicletă, taxi, troleibuz, vapor, barcă, elicopter, scuter, camion | autocar, dubă, feribot, atv, telecabină, microbuz, căruță, iaht, cal, limuzină, tractor, skateboard, rulotă | submarin, balon cu aer cald, sanie, ricșă, gondolă, caiac, role, telescaun, planor, rachetă, hidrobicicletă, tiribombă, liftul/lift, segway, trăsură, ambulanță, plută | zepelin, hovercraft, cămilă, elefant, funicular, tuk-tuk, monociclu, parapantă, dirijabil, drezină, catamaran, covor zburător, deltaplan, monorail, canoe, jetpack, picioroange, sanie cu câini, măgar, pirogă, buldozer"],
  ["Ceva de pe o scenă", "microfon, boxe/boxă, tobe, chitară | lumini/reflectoare, artist/cântăreț, ecran, dansatori | cabluri, trupă, dj/pupitru dj, fum/mașină de fum, pian, stativ, cortină, amplificator | laser, artificii/pirotehnie, clape, sticlă de apă, mixer, monitor, decor, platformă, confetti, glob disco, instrumente, scaun | setlist, pedală, pană de chitară, bandă adezivă, prosop, ventilator, stroboscop, dirijor, partitură, schelă, trapă, in-ear/căști, tehnician, costum, covor, acordor | suflor, baghete, prelungitor, praf, metronom, teleprompter, lanternă, stingător, transpirație, partener de duet, clemă, flori, cârlig, case/ladă, capodastru, cutie di/di box, umbră"],
  ["O floare", "trandafir, lalea, ghiocel, margaretă | crin, floarea-soarelui, orhidee, zambilă | bujor, narcisă, garoafă, mac, crizantemă, mușcată, violetă/toporaș, păpădie | liliac, iasomie, lavandă, iris/stânjenel, frezie, gerbera, hortensie, petunie, brândușă, lăcrămioară, magnolie, dalie | gladiolă, begonie, azalee, albăstrea, zorele, cală, mimoză, anemonă, mușețel, regina nopții, gălbenele/crăițe, hibiscus, nufăr, panseluță, floare de cireș | camelie, floare de colț, strelitzia/pasărea paradisului, protea, gențiană, ciclamă, lotus, plumeria, passiflora, ranunculus, rafflesia, degețel, nu-mă-uita, freesia, bănuței, oleandru, amarilis, viorea, clematită, eustoma, gura-leului, cicoare"],
  ["Un sport", "fotbal, tenis, baschet, înot | handbal, volei, box, atletism/alergare | gimnastică, rugby, ciclism, schi, karate, hochei, formula 1, judo | tenis de masă/ping pong, golf, patinaj, snowboard, lupte, polo, canotaj, scrimă, badminton, baseball, surf, culturism, dans sportiv | haltere, tir/tir cu arcul, escaladă, bowling, skateboarding, motocross, kickbox, săritura în înălțime, triatlon, paddle/padel, darts, biliard, șah, squash, fotbal american, bob, sărituri în apă | curling, oină, cricket, lacrosse, biatlon, schi fond, pentatlon, aruncarea ciocanului, parkour, sumo, polo pe cai, înot sincron, fotbal pe plajă, quidditch, petancă, skeleton, ultimate frisbee/frisbee, dresaj, hochei pe iarbă, skandenberg, windsurfing, sanie"],
  ["Ceva ce se topește", "gheață, înghețată, ciocolată, zăpadă | unt, lumânare/ceară, brânză/cașcaval, zahăr | metal, plastic, om de zăpadă, aur, ghețar, aspirină, fier, marshmallow/bezea | săpun, cauciuc, sticlă, aluat/bomboană, margarină, caramel, asfalt, vată de zahăr, plumb, ruj, țurțure, oțel | iglu, argint, cupru, parafină, creion cerat, caș, inimă, granita, jeleuri, machiaj, siguranță, cositor, guma/gumă, sare, smoală, untură | galiu, rocă/piatră, grăsime, permafrost, mercur, tabletă efervescentă, zăpada mieilor, nisip, fondue, zinc, economii, jar, balsam, rimel, spumă, ulei de cocos, aripi/icar, cauciucuri, fulgi"],
  ["O meserie de la un festival", "dj, cântăreț/artist, barman, bodyguard/paznic | bucătar, organizator, fotograf, dansator | sunetist/inginer de sunet, medic/asistent/paramedic, luminist, voluntar, polițist, curățenie/om de serviciu, casier, vânzător | cameraman, tehnician, electrician, prezentator, șofer, manager, pompier, toboșar, promoter, jurnalist, make-up artist/machior, scenograf | salvamar, graficiană/grafician, operator dronă, roadie, stagehand/muncitor la scenă, pirotehnist, stilist, controlor de bilete, chitarist, regizor, influencer, contabil, avocat, instalator, traducător | acordor de piane, meteorolog, păzitor de toalete/vidanjor, șef de protocol, frizer, interpret mimico-gestual/interpret în limba semnelor, alpinist utilitar, tatuator, arhitect, topograf, geamgiu, cascador, florar, plasator, agronom, biolog, programator"],
];

/** Cerința legată de festival: melodiile din programul de azi. Răspunsurile sunt pe paginile artiștilor. */
const songs = (): [string, string] => [
  tr("O melodie de la un artist din programul de azi", "A song by an artist playing today"),
  [0, 9, 1, 2, 3, 4].map((i) => artists.map((x) => x.songs[i]).filter(Boolean).join(", ")).join(" | ").replace(/, oraș/g, " oraș"),
];

type Entry = { answer: string; grade: number; forms: string[] };
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9&]+/g, " ").trim().replace(tr(/^(un|o|niste|pe|in|la) (?=.)/, /^((the|an?|some|my|your) )+(?=.)/), "");
/** Fără articol și plural, ca „tobele”, „tobă” și „tobe” să însemne același lucru. În engleză cad pluralul și „-ing”. */
const stem = (s: string) => { const x = s.replace(tr(/(urile|urilor|uri|ile|ele|ului|ul|le|ii|a|e|i|u)$/, /(ies|ing|es|s|y|e)$/), ""); return x.length > 2 ? x : s; };

type Prompt = { text: string; entries: Entry[] };
const ready: Partial<Record<Lang, Prompt[]>> = {};
/** Lista în limba aleasă, făcută o singură dată pentru fiecare limbă. */
const prompts = (): Prompt[] => (ready[getLang()] ??= [...tr(bank, bankEn), songs()].map(([text, lists]) => ({
  text,
  entries: lists.split("|").flatMap((list, g) => list.split(",").map((x) => x.trim()).filter(Boolean).map((x): Entry => {
    const forms = x.split("/");
    return { answer: forms[0], grade: g + 1, forms: forms.map(plain) };
  })),
})));

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const dropPromptCount = bank.length + 1;
export const dropPrompt = (id: number): DropPrompt | undefined => prompts()[id] && { id, text: prompts()[id].text };

/** Nimic nu se repetă până nu ai trecut prin toate cerințele. */
export function dealDrop(count: number, seen: number[]): DropPrompt[] {
  const mix = (ids: number[]) => ids.map((id) => [Math.random(), id]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const all = prompts().map((_, id) => id);
  const fresh = mix(all.filter((id) => !seen.includes(id)));
  return [...fresh, ...mix(all.filter((id) => seen.includes(id)))].slice(0, count).map((id) => dropPrompt(id)!);
}

/** `null` înseamnă refuzat: cerința rămâne deschisă. */
export async function judgeDrop(id: number, text: string): Promise<DropVerdict | null> {
  await wait(180);
  const said = plain(text);
  if (said.length < 2) return null;
  const { entries } = prompts()[id];
  const root = stem(said);
  const slack = said.length >= 10 ? 2 : said.length >= 5 ? 1 : 0;
  const hit =
    entries.find((e) => e.forms.includes(said)) ??
    entries.find((e) => e.forms.some((f) => stem(f) === root)) ??
    (slack ? entries.find((e) => e.forms.some((f) => f.length >= 5 && distance(f, said) <= slack)) : undefined) ??
    entries.filter((e) => e.forms.some((f) => f.length >= 4 && ` ${said} `.includes(` ${f} `))).sort((a, b) => b.answer.length - a.answer.length)[0];
  return hit ? { answer: hit.answer, grade: hit.grade } : null;
}

/** Câteva răspunsuri pe care nu le-a spus aproape nimeni, arătate abia la final. */
export const rareDrop = (id: number): string[] => {
  const rare = prompts()[id].entries.filter((e) => e.grade === 6);
  return [0, 1].map((i) => rare[(id * 5 + i * 3) % rare.length].answer);
};

/** Pentru demo: un răspuns de pe o treaptă la întâmplare, ca să se vadă toate. */
export const anyDrop = (id: number): string => {
  const grade = 1 + Math.floor(Math.random() * 6), { entries } = prompts()[id];
  const pool = entries.filter((e) => e.grade === grade);
  return (pool[Math.floor(Math.random() * pool.length)] ?? entries[0]).answer;
};

// Adversarul demo. Cu serverul conectat, aici vine un om cu un punctaj apropiat.
const names = ["Neon Fox 42", "Solar Gull 18", "Disco Crab 77", "Velvet Owl 31", "Turbo Otter 64", "Cosmic Lynx 23", "Salty Wolf 78", "Lucky Panda 50"];
export async function findRival(rating: number): Promise<DropRival> {
  await wait(1800);
  return { name: names[Math.floor(Math.random() * names.length)], rating: Math.max(700, rating + Math.round((Math.random() - 0.5) * 120)) };
}
export function rivalDrop(id: number, rating: number): DropVerdict {
  const skill = Math.min(0.9, Math.max(0.1, (rating - 700) / 900));
  const roll = Math.random();
  const grade = roll < 0.08 ? 0 : Math.min(6, 1 + Math.floor(Math.random() ** (2.3 - skill) * 6));
  const pool = prompts()[id].entries.filter((e) => e.grade === grade);
  return pool.length ? { answer: pool[Math.floor(Math.random() * pool.length)].answer, grade } : { answer: "", grade: 0 };
}

export type DropPlayer = { name: string; metres: number; me?: boolean };
/** Clasamentul serii, inventat pentru demo. */
export function dropRanking(me?: DropPlayer): DropPlayer[] {
  const depths = [5850, 5300, 4950, 4600, 4250, 3900, 3700, 3350, 3000, 2750, 2400, 2100, 1800, 1500, 1150, 800];
  const list: DropPlayer[] = depths.map((metres, i) => ({ name: i < 8 ? names[i] : names[i - 8].replace(/\d+/, (n) => String(99 - Number(n))), metres }));
  if (me) list.push(me);
  return list.sort((a, b) => b.metres - a.metres);
}
