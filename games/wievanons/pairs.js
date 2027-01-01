// For the imposter: two questions that look alike but usually lead to another person. "group question | imposter question"; the game also swaps them.
const p = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => x.split('|').map((y) => y.trim()));
export const PAIRS = {
  oudnieuw: p(`
    valt vannacht als eerste in slaap | gaat vannacht als laatste naar bed
    eet de meeste oliebollen | bakt de lekkerste oliebollen
    schrikt het hardst van vuurwerk | steekt het liefst vuurwerk af
    houdt goede voornemens het langst vol | bedenkt de meeste goede voornemens
    durft mee te doen aan de nieuwjaarsduik | staat bij de nieuwjaarsduik met een warme jas te kijken
    wint in 2027 de loterij | geeft in 2027 het meeste geld uit
    maakt in 2027 de verste reis | blijft in 2027 het liefst thuis
    leert in 2027 iets nieuws | begint in 2027 aan iets en maakt het niet af
    komt in 2027 in het nieuws | kijkt het vaakst naar het nieuws
    zingt het hardst mee met de Top 2000 | kent de meeste liedjes uit de Top 2000
    ziet er vanavond het netst uit | stond vandaag het langst voor de spiegel
    geeft vannacht de meeste nieuwjaarszoenen | ontwijkt vannacht de nieuwjaarszoenen
    staat vannacht het langst te dansen | kan het best dansen
    is morgen het vroegst wakker | is morgen het chagrijnigst
    organiseert het beste feest | blijft het langst op een feest hangen`),
  familie: p(`
    komt altijd te laat | komt altijd te vroeg
    kookt het lekkerst | eet het meest
    geeft de beste cadeaus | is het moeilijkst om een cadeau voor te kopen
    kan het slechtst tegen verlies | wint de meeste spelletjes
    zit het meest op de telefoon | raakt het vaakst de telefoon kwijt
    lacht het hardst om eigen grappen | maakt de leukste grappen
    kan het best een geheim bewaren | heeft de meeste geheimen
    snurkt het hardst | slaapt het langst uit
    rijdt het best auto | rijdt het hardst in de auto
    huilt bij elke film | valt bij elke film in slaap
    is het netst thuis | heeft de rommeligste kamer
    praat het meest | luistert het best
    weet altijd alles beter | is echt het slimst
    staat het langst onder de douche | is het snelst klaar in de badkamer
    neemt de meeste koffers mee op vakantie | vergeet altijd iets in te pakken
    reageert het snelst op een appje | stuurt de langste appjes
    is het zuinigst met geld | is het gulst met geld
    helpt altijd met de afwas | verdwijnt altijd als er afgewassen moet worden
    is het liefst voor dieren | is het bangst voor dieren
    heeft de beste smaak in muziek | zet de muziek het hardst
    is het handigst met klussen | maakt bij het klussen iets stuk
    lust bijna alles | is de moeilijkste eter`),
  gek: p(`
    overleeft een zombie-aanval het langst | wordt als eerste gepakt door zombies
    wordt per ongeluk beroemd | wil het liefst beroemd zijn
    praat zich overal uit | praat zich altijd in de problemen
    verdwaalt in de IKEA | koopt de meeste onzin in de IKEA
    is stiekem een geheim agent | is stiekem een buitenaards wezen
    zou de beste superheld zijn | zou de beste superschurk zijn
    adopteert tien katten | lijkt het meest op een kat
    krijgt de slappe lach op het verkeerde moment | maakt anderen aan het lachen op het verkeerde moment
    struikelt over de eigen voeten | is het sportiefst
    praat in de slaap | praat hardop tegen zichzelf
    trekt de gekste kleren aan | heeft de mooiste kleren
    zou een bank beroven | zou een bankoverval oplossen
    stuurt een appje naar de verkeerde persoon | stuurt de meeste emoji's
    danst als niemand kijkt | zingt onder de douche
    zou een goede clown zijn | is bang voor clowns
    laat een wind en geeft een ander de schuld | krijgt altijd overal de schuld van
    eet iets op zonder te weten wat het is | eet iets op dat van de grond komt
    zou een week kunnen zwijgen | zou een week zonder internet kunnen`),
  avontuur: p(`
    gaat als eerste naar de maan | heeft het vaakst het hoofd in de wolken
    springt uit een vliegtuig | heeft vliegangst
    overleeft het langst op een onbewoond eiland | gaat op een onbewoond eiland als eerste klagen
    wordt minister-president | is het liefst de baas
    wordt miljonair | geeft een miljoen het snelst uit
    schrijft een boek | leest de meeste boeken
    is de beste mol in Wie is de Mol? | valt als eerste af bij Wie is de Mol?
    wint Heel Holland Bakt | eet bij Heel Holland Bakt alles op
    wordt honderd jaar | voelt zich nu al honderd jaar
    loopt een marathon | heeft het snelst geen adem meer
    emigreert naar een warm land | krijgt het snelst heimwee
    zwemt met haaien | zwemt het best
    durft in de engste achtbaan | gilt het hardst in de achtbaan
    maakt op vakantie overal vrienden | ligt op vakantie de hele dag op een bedje
    spreekt de meeste talen | verzint op vakantie een eigen taal
    vindt iets briljants uit | heeft de vreemdste ideeën
    redt iemand als een echte held | moet zelf gered worden`),
  pittig: p(`
    flirt het meest | wordt rood als er geflirt wordt
    kan het best liegen | kan het slechtst liegen
    is het snelst dronken | kan het best tegen drank
    roddelt het meest | weet het meest over iedereen hier
    appt na drie drankjes een ex | heeft de meeste exen
    zou in Las Vegas trouwen | heeft de romantischste bruiloft
    heeft de meeste geheimen | verklapt de meeste geheimen
    staat als eerste op tafel te dansen | wordt als eerste uit het café gezet
    is het snelst jaloers | maakt anderen het snelst jaloers
    zou meedoen aan een datingprogramma | kijkt stiekem naar datingprogramma's
    neemt een tatoeage in een opwelling | krijgt spijt van een tatoeage
    heeft de wildste jeugd gehad | heeft de braafste jeugd gehad
    heeft de beste openingszin | krijgt de meeste aandacht op een feest
    valt altijd op de verkeerde | heeft de beste smaak in mensen`),
};
