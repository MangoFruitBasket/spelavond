// The questions, by theme, one per line. Each one is read as "Wie van ons ...?", so start with the verb.
const q = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
export const THEMES = {
  oudnieuw: { name: 'Oud en nieuw', list: q(`
    valt vannacht als eerste in slaap
    heeft morgen de meeste spijt van vannacht
    houdt goede voornemens het kortst vol
    eet in één avond de meeste oliebollen
    huilt bij het aftellen
    schrikt het hardst van een rotje
    staat na middernacht nog als laatste te dansen
    belt om vijf over twaalf de hele telefoonlijst af
    doet morgen echt mee aan de nieuwjaarsduik
    ligt morgen tot drie uur 's middags in bed
    wint in 2027 de Staatsloterij
    wint de loterij en raakt het lot kwijt
    heeft over een week nog steeds poedersuiker op de trui
    kiest een sportschool als voornemen en gaat nooit
    vergeet morgen dat het 2027 is
    schrijft in maart nog steeds 2026
    komt in 2027 in het nieuws
    gaat in 2027 verhuizen
    begint in 2027 een eigen bedrijf
    maakt in 2027 de verste reis
    krijgt in 2027 een nieuw huisdier
    leert in 2027 iets wat niemand verwacht
    heeft in 2027 de grootste verrassing voor ons
    neemt in 2027 een kapsel waar we van schrikken
    organiseert volgend jaar oudejaarsavond
    begint om half tien al over naar huis gaan
    praat dwars door de oudejaarsconference heen
    steekt een sterretje aan de verkeerde kant aan
    zingt het hardst mee met de Top 2000
    brandt vanavond de tong aan een oliebol`) },
  familie: { name: 'Familie en thuis', list: q(`
    komt altijd te laat
    is altijd als eerste klaar om te vertrekken
    raakt de telefoon kwijt terwijl die in de hand zit
    zegt "vijf minuutjes" en komt een uur later
    eet stiekem het laatste koekje op
    ontkent het laatste koekje te hebben opgegeten
    vertelt hetzelfde verhaal voor de tiende keer
    lacht het hardst om eigen grappen
    kan het slechtst tegen verlies
    speelt vals bij een spelletje
    leest de gebruiksaanwijzing pas als het mis is
    vergeet een verjaardag
    stuurt de langste spraakberichten
    reageert pas na drie dagen op een appje
    geeft de beste cadeaus
    geeft een cadeau door dat eerst zelf gekregen was
    laat de boel aanbranden
    kookt het lekkerst
    neemt nog een derde keer toetje
    zit altijd aan de thermostaat
    laat overal het licht aan
    snurkt het hardst
    is 's ochtends het chagrijnigst
    zou je bellen als je autopech hebt
    kan een geheim het best bewaren
    verklapt per ongeluk een verrassing
    huilt bij elke film
    praat tegen dieren alsof het mensen zijn
    bemoeit zich het meest met de route
    rijdt verkeerd en geeft het niet toe
    neemt voor een weekend drie koffers mee
    weet altijd alles beter
    heeft ook nog echt gelijk
    geeft de beste knuffels
    kan het langst onder de douche staan
    wordt later de leukste opa of oma`) },
  gek: { name: 'Gek en grappig', list: q(`
    wordt per ongeluk beroemd op internet
    overleeft een zombie-aanval het langst
    wordt als eerste opgegeten door de zombies
    wordt per ongeluk lid van een sekte omdat er gratis eten was
    praat zich overal uit
    lacht op het verkeerde moment
    zwaait terug naar iemand die niet zwaaide
    loopt tegen een glazen deur
    duwt tegen een deur waar "trekken" op staat
    heeft een geheime dubbele identiteit
    is eigenlijk een buitenaards wezen
    zou als spion meteen door de mand vallen
    koopt iets nutteloos om drie uur 's nachts
    adopteert tien katten
    begint een ruzie met een zelfscankassa
    zegt "jij ook" als de ober "eet smakelijk" zegt
    valt van een stoel zonder dat er iets gebeurt
    wint een wedstrijd waar niemand anders aan meedoet
    zou een pinguïn mee naar huis smokkelen
    bouwt een hut in de woonkamer
    eet iets op waarvan niemand weet wat het is
    praat in de slaap en verklapt alles
    verdwaalt in de IKEA
    stuurt een appje naar precies de verkeerde persoon
    danst als niemand kijkt
    danst juist als iedereen kijkt
    zou de slechtste superheld zijn
    trekt twee verschillende schoenen aan
    wordt vrienden met een duif
    laat een wind en kijkt boos naar de hond
    denkt een bekende te zien en begroet een vreemde
    krijgt de slappe lach in een stilteruimte`) },
  avontuur: { name: 'Dromen en avontuur', list: q(`
    gaat als eerste naar de maan
    zegt morgen alles op en gaat de wereld rond
    springt uit een vliegtuig, met parachute
    overleeft het langst op een onbewoond eiland
    wordt minister-president
    wordt miljonair
    geeft een miljoen in één week uit
    schrijft een boek
    wint een Oscar
    doet mee aan Wie is de Mol?
    is de Mol en wordt meteen ontmaskerd
    haalt de finale van Expeditie Robinson
    wint Heel Holland Bakt
    wordt honderd jaar
    loopt een marathon
    zegt een marathon te lopen en pakt de bus
    emigreert naar een warm land
    gaat in een tiny house wonen
    koopt een kasteel
    zwemt met haaien
    rent het hardst weg voor een spin
    mist het vliegtuig
    raakt op vakantie het paspoort kwijt
    maakt overal meteen vrienden
    spreekt op vakantie vol vertrouwen een verzonnen taal
    durft in de engste achtbaan
    gilt het hardst in de achtbaan
    leert als eerste een nieuwe taal
    vindt iets uit waar iedereen op zit te wachten
    zou een eigen kookprogramma krijgen
    haalt de voorpagina van de krant
    redt ooit iemand als een echte held`) },
  pittig: { name: 'Pittig', list: q(`
    is het grootste feestbeest
    heeft de meeste geheimen
    flirt zonder het zelf door te hebben
    stuurt na drie drankjes een appje naar een ex
    staat als eerste op tafel te dansen
    zou in Las Vegas trouwen
    heeft de slechtste openingszin
    bekijkt stiekem het profiel van een ex
    zegt "ik drink vanavond niet" en houdt dat een kwartier vol
    heeft de spannendste jeugd gehad
    kan het slechtst liegen
    kan juist eng goed liegen
    wordt uit een café gezet
    zou meedoen aan een datingprogramma
    heeft de gênantste zoekgeschiedenis
    is het snelst jaloers
    roddelt het meest
    valt altijd op de verkeerde
    zou het slechtst zonder telefoon kunnen
    zegt precies wat iedereen denkt
    heeft ooit iets gedaan waar niemand hier van weet
    neemt een tatoeage in een opwelling
    praat na twee wijntjes het hardst
    heeft de wildste vakantieverhalen
    laat een date betalen en "vergeet" de portemonnee
    wordt wakker met een verkeersbord in de kamer`) },
};
