# Pfert – Käse über dem Bosporus

Unter goldenen Kuppeln zieht etwas seine Kreise, das besser nie hätte fliegen lernen sollen. Was in Flaschen schlummert, spaltet den Himmel – und hinter manchem Glanz wartet die Nachtschicht. Fünf Chancen bleiben dir, bevor selbst dein Scheitern eine Stimme bekommt.

[Pfert/index.html](../Pfert/index.html) im Browser öffnen. Keine Installation und kein Build nötig. Zum Verschicken den gesamten Ordner `Pfert` zippen.

### Neue Flugoptionen in 1.1.2

Vor der Skillwahl schaltet **C / X** den freiwilligen Käsezettel um. Wer 120 Sekunden ohne Wein übersteht, bekommt eine Explosion aus acht EP-Orbs, die zum Pfert zurückfliegen und ungefähr eine Stufe bringen. Wer den ersten Boss mit mindestens vier Herzen besiegt, erhält das **Geschirr des Wolkenbrechers**. Beim Tragen erhöht es die automatische Feuerrate um 15 % und den Schaden an Bosssegmenten um 12 %. Der Fund wartet bis zum Einsammeln und bleibt für diese Runde nutzbar.

Nach dem letzten Herz zeigt **L / Y** die Trefferlupe. Klick, Esc oder B führen zum Ergebnis zurück. Nach dem ersten Pascha-Sieg wählst du den Abspann oder spielst mit demselben Build die Zugabe. Die Gezeitenwerft erscheint bei 31:00 Hauptspielzeit. Nach dem Sieg kannst du die Zugabe werten oder weiterfliegen.

- [Verbindliche Eingabesteuerung für neue Features](ARCHITEKTUR.md#verbindliche-eingabesteuerung)
- [Spielarchitektur](ARCHITEKTUR.md) mit Spielablauf, Berechnungen und Einstiegspunkten im Code
- [Roadmap](ROADMAP.md) mit Anforderungen, Spieltest-Feedback und offenen Aufgaben
- [Talentbaum-Entwurf](Meta%20progression.md) und [Grafikrichtlinie](ARTWORK.md)
- [Teaser](TEASER.md), [Deployment](DEPLOYMENT.md) und [Multiplayer-Konzept](MULTIPLAYER-ARCHITEKTUR.md)
- [Testanleitung](../tests/README.md)

- WASD / Pfeiltasten: bewegen; das Pfert schießt automatisch. Leertaste löst sofort einen Sonderangriff aus, ohne das Dauerfeuer zu unterbrechen.
- Controller: Linker Stick oder Steuerkreuz bewegt. A (PlayStation: ×) löst den Wein-Sonderangriff aus und bestätigt die Basisskill-Auswahl. X (PlayStation: □) bestätigt Level-up-Karten. B (PlayStation: ○) aktiviert Käserausch. Links/rechts wählt Karten. Die Tastenhinweise wechseln automatisch zu PlayStation-Symbolen, wenn der Browser den Controller entsprechend meldet. Bei unklarer Kennung erscheinen Xbox-Tasten.
- Eine aktive Weinwaffe ermöglicht Sonderangriffe, die ihren Weinbalken verbrauchen. Der goldene Sonderwein füllt den Balken wieder auf. Ohne aktive Weinwaffe verleiht er dem Standardschuss zehn Sekunden lang zusätzliche Projektile nach oben und unten.
- Fünf Herzen zum Rundenstart. Ausrüstung kann das Maximum erhöhen. Die Bewegung ist gegenüber der vorigen Version weitere 5 % schneller.
- N schaltet die Musik ein oder aus. M schaltet die Soundeffekte separat.
- Esc oder die Menü-Taste am Controller öffnet die Pause mit direkt sichtbaren gesammelten Power-ups, Ausrüstung, Musiklautstärke und bestätigbarem Rundenende. Freiwillig beendete Runden zeigen die Auswertung und zählen nicht für die Punktetafel.
- Q: Käserausch auslösen, sobald die Anzeige voll ist. Abschüsse, Schutzblocks und einmalig gewertete knappe Ausweichmanöver laden sie auf. Zwölf Sekunden Grunddauer mit mehr Schaden und zusätzliche Seitenangriffe; bei Aktivierung werden sichtbare reguläre Gegner besiegt; ihre Belohnungen und Orbs sowie vorhandene Gegenstände bleiben erhalten. Sichtbare feindliche Geschosse werden entfernt. Bosse bleiben.
- Besiegte Gegner hinterlassen Leuchtkugeln mit Erfahrungspunkten. Bei jedem Stufenaufstieg pausiert das Spiel zur Kartenauswahl. Die erste Stufe benötigt 10 Punkte; der Bedarf steigt zunächst auf das aufgerundete 1,5-Fache, ab Stufe 10 um 12 % und höchstens auf 1500. Stärkere Gegner und Bosse geben mehr Punkte. Orbs driften mit dem Spielfeld nach links und fliegen erst in Magnetreichweite zum Pferd. Der Grundradius beträgt 78 Pixel, Korkenzieher erweitert ihn um 12 Pixel pro Rang; der Balken am unteren Spielfeldrand zeigt den Stufenfortschritt. Aufgesammelte Orbs geben vor Talent- und Ausrüstungsboni das 1,875-Fache ihres XP-Werts. Klicken, 1 / 2 / 3 oder mit Pfeiltasten oder A / D wählen und mit Enter bestätigen. Die Verbesserung gilt für die laufende Runde. Sind im späten Spiel nur noch zwei passende Karten verfügbar, zeigt die Auswahl beide.
- Türkis gerahmte Flaschen mit Pluszeichen sind Powerups. Rot umrandete, hohle Projektile sind gefährlich. Getroffene Gegner blitzen weiß auf.
- Noch nicht eingesammelte Flaschen setzen während des Bosskampfs aus. Sie erscheinen nach dem Sieg wieder, bei geheimen Bossen beim Rückwechsel ins Hauptspiel.

## Pfert 2.0 im Entwicklungsbranch

Im Pausenmenü wählst du unter **Effekte** zwischen Klassisch, Verbessert und Spektakulär. Die Einstellung bleibt im Browser gespeichert. Bei vielen gleichzeitigen Angriffen wechselt das Spiel zu kompakteren Sprites. Unter reduzierter Bewegung entfallen zusätzliche Partikel und Hintergrundbewegungen.

Der Sommelier leiht dir den Prüfungswein. Bewege dich auf Zielhöhe, das Pfert feuert automatisch. Leertaste oder A verstärkt den Schuss alle drei Sekunden. Deine vorherige Weinzeit pausiert. Bei Erfolg erhältst du ein Viertel der benötigten Stufen-EP und eine Flasche. Bei Zeitablauf verlierst du ein Herz.

- **Malbec** verbindet drei Dreiergruppen. Triff jeweils das mittlere Ziel.
- **Hafenschleuse** folgt nach dem Sultan. Halte den ganzen Körper zwischen den farbigen Mauerkanten.
- **Cabernet** zieht zwei Trauben pro Gruppe in die Mitte. Bleibe für mehrere Treffer auf Zielhöhe.
- **Burgunder** verlangt fünf Treffer auf bewegliche Ziele. Weiche den Fässern aus.

Bei 15 % Restenergie kündigt jeder der sieben Hauptbosse sein Finale an. Verlasse die gestrichelten Flächen, bevor die Linien durchgezogen werden. Die beiden Ruhrpott-Kämpfe behalten ihre bisherigen Phasen.

## Basisskills und Builds

Gewertete Ergebnisse zeigen die bisherige Bestlaufzeit des Basisskills. Arcade und Zugabe haben eigene Bestzeiten.

Vor jedem Run wählst du einen Basisskill. Der gewählte Angriff kehrt zurück, sobald ein Waffenwein ausläuft oder verbraucht ist. Solange passende Karten verfügbar sind, ist unter den Level-up-Karten mindestens eine Empfehlung für deinen Skill. Die Lichtlanze bietet Karten für Projektile wie Rückenwind, Harte Kruste und Billardkäse erst an, wenn der Build regelmäßig Projektile erzeugt, etwa durch Käsebruch oder eine Geschosspatrone. Sprungkruste und reine Wein-Sonderangriffskarten stehen bei der Lichtlanze nicht zur Wahl. Im Auswahlmenü stehen die Talente, die deinen Basisskill zusätzlich verstärken.

| Basisskill | Spielweise |
| --- | --- |
| Eisfächer | Breite Eiskristalle mit Verlangsamung. Fächer und Abpraller helfen gegen verteilte Gegner. |
| Erdbolzen | Schwerer Schuss mit 18 % mehr Grundschaden. Kritische Treffer, Käsereifung und Letzter Bissen stärken ihn gegen Einzelziele. |
| Glutkern | Brennen ab dem ersten Treffer. Elementarkarten können Ketten und Thermischen Schock ergänzen. |
| Lichtlanze · Wind | Sofortiger, durchdringender Laserimpuls. Große Portion verbreitert ihn, Langer Abgang erhöht Schaden und Dauer. Echos feuern zusätzliche Laserimpulse. |

Doppelter Käse und Streuflug erweitern die Abdeckung. Doppelter Käse verursacht mit den ersten beiden Eisfächer-Kopien je 23,04 % Grundschaden. Beim Erdbolzen, Glutkern, der Lichtlanze und bei Wein-Sonderangriffen liegen diese Werte vor Talentboni 15 % niedriger. Käsebruch-Splitter verursachen 25,2 % des auslösenden Schadens. Goldene Rinde gibt je Rang 5 Prozentpunkte kritische Trefferchance, Letzter Bissen 10 % Schaden gegen Ziele unter 35 % Leben.

## Die 15 Waffen

Die zuletzt aufgenommene Weinsorte bestimmt die Waffe für 18 Sekunden, verlängert durch Karten. Waffenweine erscheinen bei 12 % der für sie vorgesehenen Spawn-Versuche. Traubenmost und goldener Sonderwein behalten ihre bisherige Chance. Traubenmost heilt ein Herz. Karten wirken auf die Waffen mit; Laser bekommen z. B. mehr Breite und Dauer, Geschosse mehr Schaden, Abpraller oder Ketteneffekte.

| Flasche | Automatischer Schuss | Sonderangriff |
| --- | --- | --- |
| Rotwein | Glutsalve | Explosiver Komet |
| Weißwein | Dreifachfächer | Fünffachfächer |
| Rosé | Suchende Blüte und Schild | Drei Suchblüten |
| Portwein | Kurzer Laser | Langer, breiter Laser |
| Schaumwein | Zwei schnelle Nadeln | Große durchdringende Nadeln |
| Riesling | Prisma, zerfällt bei Treffer | Drei Prismen mit je fünf Splittern |
| Merlot | Rückkehrendes Sägeblatt | Zwei große Sägeblätter |
| Malbec | Kettenblitz über zwei Ziele | Kette über vier Ziele |
| Muskat | Gerader Käseschuss und zwei Monde bis zum Weinende | Drei größere Orbitgeschosse |
| Sherry | Ballistischer Sprengsatz | Drei Mörsergranaten |
| Madeira | Wachsende Schallwelle | Große durchdringende Wellenfront |
| Eiswein | Zwei bremsende Eissplitter | Fünffachfächer mit stärkerem Frost |
| Cabernet | Pulsierender Vortex mit 120 Pixeln Anziehungsradius | Länger aktiver Vortex mit 188 Pixeln Anziehungsradius |
| Tokaj | Gewitterlanze | Breiter verzweigter Gewitterstrahl |
| Burgunder | Wellenförmiger Phönix | Drei versetzte Phönixbahnen |

## Elementareffekte

Jede Weinwaffe bekommt ein Element für automatische und Sonderangriffe:

- Feuer: Rotwein, Rosé, Burgunder. Treffer brennen 1,8 Sekunden nach.
- Frost: Weißwein, Madeira, Eiswein. Treffer verlangsamen Bewegung und Angriffe.
- Blitz: Portwein, Schaumwein, Malbec, Tokaj. Schaden springt auf weitere Ziele über.
- Erde: Riesling, Merlot, Muskat, Sherry, Cabernet. Geschosse splittern bei Treffern.

Kühlkette, Räucherkammer, Statische Rinde und Splittergelage kombinieren diese Elemente. Echos und Splitter erben sie; Laser erhalten ebenfalls Treffer-Effekte. Splitter erzeugen keine endlosen weiteren Generationen. Bereits abgefeuerte Angriffe behalten ihre Elemente auch nach einem Waffenwechsel. Bossflächen können ebenfalls brennen und werden durch Frost gebremst.

Elementartreffer lassen Pixelart direkt aus dem getroffenen Gegner oder Bosssegment austreten. Feuer steigt als orange Flammen auf, Blitz zuckt als helle Zacken nach außen, Frost streut blaue Eiskristalle und Erde wirft braune Gesteinsbrocken aus. Bei kombinierten Treffern sind mehrere Motive gleichzeitig sichtbar.

Das dauerhafte schwebende Objekt vor dem Pfert-Mund wurde entfernt. Ein automatischer Schutzimpuls fängt weiterhin gelegentlich einen nahen Treffer ab und ist nur beim Auslösen kurz sichtbar. Wachsamer Mond verkürzt dessen Abklingzeit.

## Fortschritt und Geheimnisse

Es gibt 45 Kartentypen einschließlich drei endlos wiederholbarer Verbesserungen. Doppelter Käse, Streuflug, Schlangenlinie, Spürnase und Käsebruch lassen sich beim Standardschuss und bei Wein-Sonderangriffen kombinieren. Spürnase lenkt auch das automatische Weinfeuer. Aktiver Wein übernimmt das Dauerfeuer bis zum Ablauf oder Verbrauch.

- **Käsekarussell** ergänzt den automatischen Angriff um eine dauerhaft kreisende Käsekugel im Radius von 96 Pixeln mit 55 % des Schussschadens. Der reguläre Angriff feuert weiter geradeaus.
- **Sprungkruste** gibt dem Schuss einen zusätzlichen Abpraller. Beim ersten Abpraller entsteht ein Splitter mit 21 % Schaden, der Spürnase und Schlangenlinie übernimmt. Der Hauptschuss kann zusätzlich Käsebruch auslösen.

Mit Sprungkruste prallen der Standardschuss und seine Kartenkopien ab. Nur der Hauptschuss erzeugt dabei einen Splitter. Auch Käsebruch und Splittergelage lösen bei Zusatzschüssen von Doppelter Käse, Streuflug, Doppelter Boden und Echokammer keine Splitter aus. Käsekarussell ist auch für die Lichtlanze verfügbar. Schnellgärung, Käsefondue und Fingerfertigkeit haben ein Viertel des normalen Ziehgewichts. Ab Minute 2 sind seltene Synergien mit passenden Grundkarten verfügbar. Ein gezogenes Angebot für Mondschmelze erscheint mit 25 % Wahrscheinlichkeit.

### Seltene Synergien

- **Splittergelage** (Flankenkäse oder Harte Kruste): zusätzliche Verzweigungen. Die Kinder erben Ketten, Frost und Nachbrennen; ihre Generation ist begrenzt, damit keine Endlosschleife entsteht. Auch Laser können am Trefferort Splitter erzeugen.
- **Kettenreaktion** (Statische Rinde): 45 % mehr Kettenschaden pro Rang; Ketten übertragen Elementareffekte.
- **Thermischer Schock** (Kühlkette und Räucherkammer): Frost plus Glut zünden zusätzliche Flächentreffer.
- **Echokammer** (Doppelter Boden): jeder vierte Angriff erzeugt schwächere Kopien der echten Geschosse oder Laser.
- **Mondschmelze** (Wachsamer Mond): Ladeangriffe erschaffen zwei zusätzliche Orbitgeschosse.

Käsereifung multipliziert den Schaden je Rang mit 1,24. Der Flugbonus in der Anzeige wächst mit der Hauptspielzeit. Er verstärkt den Grundschaden, auf den Karten, Ausrüstung und Talente aufbauen. Normale Gegner und Bosse haben eigene Lebenskurven. Bei niedrigen Herzen kannst du in der Kartenauswahl Heilung wählen oder unterwegs Traubenmost auffangen.

Bei 1:34 beginnt der erste 30-sekündige Präzisionsflug. Jeweils nach drei weiteren Hauptspielminuten ist der nächste fällig. Die Strecken wechseln zwischen Hafenslalom, Steigflug in Etappen, Sturzflug mit Abfangen und tiefen sowie hohen Etagen. Laufende Sonderbegegnungen haben Vorrang. Eine Passage ohne Wandkontakt füllt ein Herz auf. Danach setzt der Hauptflug mit seinen Begegnungen und Funden fort.

Im Bosskampf zeigt der Balken unter den Segmenten die nächste Arenawelle an. Wechsle vor dem Einschlag in die freie Spur oder aus dem markierten Feld. Beim Übergang zwischen Kampfphasen hält der Panzer des Bosses Treffer ab, bis die Wellen vorbei sind. Am Großwesir kannst du anschließend den hervorgehobenen Kern treffen. Spätere Bosse zeigen das nächste Ausweichfeld einer Wellenfolge zusätzlich gestrichelt an.

Im Hauptspiel erscheint außerhalb von Bosskämpfen alle 45 bis 65 Sekunden eines von drei Power-ups. Alle drei kommen pro Durchgang in gemischter Reihenfolge vor.

- **Suchraketen** füllen auf fünf kreisende Raketen auf. Sie sind doppelt so breit und hoch und besitzen eine Raketensilhouette mit Spitze und Heckflossen. Jede Rakete verursacht vor weiteren Boni das Sechsfache des Standardschadens. Sobald ein sichtbarer Gegner oder ein lebendes Bosssegment höchstens 200 Pixel entfernt ist, startet eine Rakete. Zwischen Starts liegen mindestens 0,6 Sekunden. Ladungen bleiben bei Gebietswechseln erhalten.
- **Schutzschild** fängt zwei feindliche Geschosse innerhalb von acht Sekunden ab. Kontakt mit Gegnern bleibt gefährlich.
- **Räumstrahl** bleibt vier Sekunden aktiv, schmilzt feindliche Geschosse entlang des Strahls und beschädigt das aktuell markierte Ziel. Klicke einen Gegner oder ein Bosssegment an oder wechsle mit E bzw. Y (PlayStation △) zum nächsten Ziel. Der Strahl wählt beim Einsammeln und nach einem Abschuss automatisch ein lebendes Ziel in der Nähe.

Widerstandskraft und Angriffsdruck steigen schrittweise mit Zeit und Karten. Seit 1.1.11 erhöht die gleiche Bedrohung die Lebenspunkte progressionsabhängiger Gegner stärker. Ihre Anfangswerte und ihr Angriffsverhalten gelten weiter. Die Basarlaterne nimmt von ihrer gepanzerten Vorderseite 55 % des direkten Schadens. Beim Großwesir dämpft das markierte Segment **Arme & Gewand** direkten Schaden bei Vorwarnung und Vorstoß um 35 %. Elitegegner tragen ein goldenes Zeichen. Schnelle Abschussfolgen erhöhen die Punktekette.

Boss-Lebenspunkte richten sich nach Boss, Segment und Bedrohung. Ab 2:12 können in den fünf Hauptgebieten angekündigte Formationen einfliegen. Randpfeile zeigen 1,6 Sekunden lang Einflugseite und Höhe. Die Staffeln feuern zweimal in ihren festen Spuren. Wechsle beim Signal in eine freie Höhe. Während eines Bosskampfs, Portals oder einer Sternenpost wird eine fällige Formation übersprungen. Eine fällige Sternenpost wartet, bis die Staffel aus dem Spielfeld ist. [Berechnung der Boss-Lebenspunkte](ARCHITEKTUR.md#bosse-und-segment-lebenspunkte)

Bei Minute 7 öffnet eine abgeschossene goldene Sucuk den ersten Ruhrpott-Abstecher. Bei Minute 14 öffnet eine abgeschossene Grubenlampe die Nachtschicht am Hochofen. Während eines laufenden Bosskampfes warten die Zugänge. Sie erscheinen jeweils nur einmal pro Runde. Im ersten Abstecher stehen die Puszta-Stube, die Maschinenhalle Zweckel und der Getränkegroßhandel Getränke Jörg Kopatz an der Strecke. Der erste Abstecher dauert 45 Sekunden bis zum Fan-Boss, der zweite 60 Sekunden bis Hochofen-Horst. Nach dem Boss kehrt man mit seinen Herzen und Karten in das Hauptspiel zurück; dessen Uhr pausiert im Abstecher.

Die obere Leiste zählt die Talentpunkte dieser Runde. Ein besiegter Boss oder zehn angesammelte Spielminuten bringen jeweils einen Punkt. Das Spiel speichert ihn bei Vergabe im Browser. Im Talentbaum zeigen Symbole und Detailansicht, was ein Knoten verbessert.

Der Talentbaum zeigt fünf Bereiche mit 15 benannten Clustern. Große Abschlussknoten markieren die stärksten Spezialisierungen. Gestrichelte Querverbindungen erlauben Mischungen zwischen den Bereichen. Käufe geben benachbarte Knoten frei. Inspiriert von den Notables und Keystones im [passiven Talentbaum von Path of Exile 1](https://www.pathofexile.com/passive-skill-tree).

**Debug:** Numpad 0 schaltet im Hauptmenü die Unsterblichkeit für neue Runden an oder aus; der Schalter bleibt im Menü verborgen und die Einstellung gilt bis zum Neuladen. Numpad 1 gibt im Menü und regulären Talentbaum 360 dauerhaft gespeicherte Talentpunkte. Während einer Runde gehen die Zusatzpunkte in den getrennten Debug-Stand. Numpad 2–8 starten direkt einen Debug-Kampf gegen Großwesir, Sultan, Pascha, Dschinn, Großmeister, Schalke-Fan und Hochofen-Horst. Umschalt + Numpad 2 startet das Prisma-Observatorium, Umschalt + Numpad 3 die Gezeitenwerft. Numpad 9 startet die Basar-Variante des Großwesirs mit zweiter Phase. Die Kürzel funktionieren im Hauptmenü und während des Spiels.

Ab drei Abschüssen in Folge zeigt ein Balken unter der Käsekette, wie lange du Zeit für den nächsten Abschuss hast.

Nach dem Spielende siehst du deine Stufe, Abschüsse, Boss-Siege, beste Käsekette, Windschatten und zugestellte Sternenpost. Die lokale Punktetafel sortiert die letzten zehn Runden nach Punkten und hebt die aktuelle Runde hervor. Bei nicht verfügbarem Browserspeicher bleiben Ergebnisse für die laufende Sitzung erhalten.

Bei Herzverlust leuchtet der Spielfeldrand kurz rot. Mit der Systemeinstellung „Bewegung reduzieren“ entfallen Bildwackeln und das Randblinken. Beim Ruhrpott-Portal blenden die Schauplätze aus und wieder ein.

Das Game Over wählt einen spöttischen Roast und einen motivierenden Nachsatz. Zwei aufeinanderfolgende Runden erhalten nicht denselben Roast.

In der Pferteranch öffnet sich der Zugang zu Stage 3 bei mindestens 100 Fame, drei ausgebildeten Pfohlen und zwei vertretenen Berufen. Wähle ihn mit Richtung und Enter oder der Controller-Bestätigung. Vom Zugang aus kannst du zur Ranch zurückkehren. Die Spielinhalte für Stage 3 stehen aus.

## Ausrüstung im Run

Jeder besiegte Boss und jeder der zehn seltenen Sondergegner lässt ein Ausrüstungsitem fallen. Sondergegner würfeln 75 % gewöhnliche und 25 % seltene Beute. Bei Bossen sind es 20 % gewöhnliche, 65 % seltene und 15 % legendäre Beute. Im Spiel gibt es 50 Items. Das Symbol zeigt den Ausrüstungsplatz, der Rahmen die Seltenheit. Die Beute bleibt 20 Sekunden aktiver Spielzeit liegen und wird durch Berührung aufgenommen. Die Beute der Ruhrpott-Bosse erscheint nach der Rückkehr ins Hauptspiel.

Das Pfert trägt je ein Item an Kopf, Hufen, Sattel, Geschirr und Talisman. Ein Fund belegt automatisch einen freien passenden Platz. Weitere Funde landen im Rucksack mit acht Reserveplätzen. Unter **Pause → Ausrüstung** zeigt dir jede Karte den passenden Ausrüstungsplatz. Dort kannst du die Werte ansehen und ein Reserveitem gegen das getragene Item tauschen. Ist der Rucksack voll, pausiert die Runde zur Auswahl. Du kannst das getragene Item oder einen Rucksackplatz ersetzen oder den Fund zurücklassen. Wähle per Klick oder mit Pfeiltasten, Stick oder Steuerkreuz und bestätige mit Enter oder A (PlayStation ×).

Getragene Items verstärken zum Beispiel Angriff, Flugtempo, Käserausch oder Weinwaffen. Ein erhöhtes Herzmaximum lässt sich durch Heilung auffüllen. Beim Tod gehen getragene Items, Rucksack und offene Beute verloren. Die gesammelten Talentpunkte werden wie gewohnt gespeichert.

## Aktuelles Grafikpaket

Projektlokale PNG-Assets liefern detaillierte Figuren, eigene Bosskörper, Panoramen und texturierte Effekte. `assets.js` lädt die Figuren anhand geprüfter Quellrechtecke. Bei Ladefehlern greifen die Canvas-Grafiken. Das Spiel startet direkt aus dem Spielordner.

Basar, Wüstenpass, Bosporus-Überfahrt und Palast besitzen eigene Panoramen. Die Goldene Stadt und beide Ruhrpott-Abstecher haben zusätzliche Vordergrunddetails. Gebietswechsel im Hauptspiel blenden kurz über. Bei aktivierter Systemeinstellung „Bewegung reduzieren“ wechselt die Kulisse direkt.

Kampflicht reagiert lokal auf geladene Geschosse und Treffer. Die Bosskörper besitzen je nach Figur zwei bis fünf getrennte Bereiche, etwa Kopf, Arme, Kessel, Henkel, Rüstung oder Fahrwerk. Jeder Bereich hat eigene Lebenspunkte. Nur die getroffene Körperfläche blitzt weiß auf; zerstörte Flächen werden dunkel. Pixel-Herzen, Mündungsblitze, Waffen-VFX und Explosionsphasen sind mit dem Artwork abgestimmt.

[Dateien und Erstellungsprotokoll](ARTWORK.md) · [Vollständige Prompts](../tests/assets/prompts.json)

## Flugmanöver und Sternenpost

Im regulären Gegnerstrom kommen einige Gegner diagonal von oben oder unten. Ab etwa zwei Minuten preschen einzelne Gegner vor und halten zwischen zwei hellen Winkeln an. Am Ende der Warnung peilen sie das Pfert einmal an. Ein seitlicher Spurwechsel beim Losstürmen lässt die Attacke vorbeigehen.

In der Basarformation führen Bannerbänder von beiden Wachen zum Anführer. Mit jeder besiegten Wache verschwindet ihr Band. Beide Wachen vor dem Anführer zu besiegen bringt den Kettenbonus.

- **Umgebungsgefahren** — Ab 2:49 können Arkadenfeuer, Fallgitter, Kreuzfeuer, Flutkammer und Palastgitter zwei oder drei Gefahrwellen auslösen. Das Spielfeld wird grau. Pfeile weisen zwischen die gestrichelten Gefahrenzonen. Wechsle rechtzeitig in die neue Spur, die auch senkrecht verlaufen kann. Eine berührungsfreie Passage bringt je nach Gebiet 350 oder 450 Punkte.

- **Windschatten** — Innerhalb von 2,5 Sekunden drei verschiedene Feindgeschosse knapp passieren. Das bringt zusätzlich zu den Streifpunkten 125 Punkte und zieht bei jeder nachladenden Patrone bis zu 1,5 Sekunden ab. Ein Herzverlust unterbricht die Serie. Im HUD zeigen drei Rauten den Stand.
- **Sternenpost** — Frühestens ab 1:40 erscheinen im Hauptspiel drei offene goldgrüne Siegel. Wer alle drei der Reihe nach durchfliegt, löst eine Explosion mit zehn XP-Orbs aus. Jeder Orb wird einzeln gewürfelt: 50 % blau (1 Basis-XP), 30 % grün (2), 15 % rot (6) und 5 % golden (20). Rote und goldene Orbs geben auch bei Gegner- und Boss-Drops doppelte XP. Nach dem Auseinanderfliegen bleiben sie 0,25 Sekunden gesperrt. Zusätzlich besteht eine Chance von 30 % auf ein Item. Die nächste Gelegenheit kommt frühestens 110 Sekunden später. Ein verpasstes Siegel beendet nur die Lieferung.
- Beim Standardschuss zeigt das mittlere HUD-Feld die nächste Patrone und ihren Ladefortschritt.

## Basar-Höhlengabel und Pferteranch

Ab 4:04 öffnet sich die Basar-Höhlengabel. Wähle vor der Felsspitze. Oben wartet Traubenmost vor dem regulären Basar-Boss. Unten bringen drei Siegel EP und Ausrüstung. Die Mittelwand trennt die Gänge nach dem Einflug.

Im regulären Abenteuer verrät ein goldener Pixelschein einen seltenen Gegner, der innerhalb der ersten 15 Minuten ein Ei trägt. Schieße ihn ab und flieg zum liegen gebliebenen Ei. Es landet direkt in der Ranch. Ein Ei mit Haken in der oberen Leiste bestätigt den Fund. Pro Run kannst du höchstens ein Ei aufsammeln. Jedes Ei braucht ab seinem Fund 20 Minuten Flugzeit und 5.000.000 erspielte Punkte. Die beiden Balken unter der Weide zeigen, wie viel jeweils noch fehlt. Eier und Fortschritt werden über Runs hinweg gespeichert. Sobald ein Ei wiederholt einen Riss zeigt, klicke dreimal darauf oder bestätige seinen Listeneintrag dreimal. Das Pfohlen läuft danach in der Ranch herum.

Wähle vor dem Start bis zu drei geschlüpfte Pfohlen auf der Ranch. Ihre Schüsse übernehmen Fellfarbe und Muster. An der kleineren Karte erkennst du eine Verbesserung nur für das genannte Pfohlen. Duokarten nennen Pfert und seinen Partner. Sie können zum Beispiel einen gemeinsamen Treffer verstärken oder gegnerische Flugspuren aufteilen.

## Die mechanische Karawane

Die Karten AK–AT laden beim Spielen je nach Patrone alle rund 0,92 bis 2,46 Sekunden eine eigene Patrone. Der nächste automatische Angriff mit dem Basisskill löst eine bereite Patrone zusätzlich aus. Die Sonnenlanze durchschlägt ihre Spur sofort als Laserimpuls. Bei mehreren bereiten Karten wechselt die Reihenfolge. Während eines Waffenweins sammeln die Patronen weiter Ladezeit.

Ab 1:40 tauchen in den regulären Wellen drei Maschinen auf. Beim **Spurweber** kreuzen sich zwei Nadeln vor seinem Bug. Der **Kieltaucher** schießt eine an den Feldrändern abprallende Kugel. Die **Splitterbake** legt zwei zeitversetzt zum Abschuss aufplatzende Ladungen.

Das **Prisma-Observatorium** und die **Gezeitenwerft** folgen als sechster und siebter Hauptboss. Zum direkten Anspielen im Debuglauf dienen **Umschalt + Num 2** und **Umschalt + Num 3**.

**Num /** legt aus dem Hauptmenü oder der Ranch drei zufällige, geschlüpfte Pfohlen im aktuellen Ranch-Spielstand ab und zeigt den Hof.

## Talentfortschritt sichern

Pfert speichert Talentpunkte, gekaufte Ränge und angefangene Spielzeit automatisch in den Websitedaten. Im Talentbaum lädt **Sicherung herunterladen** den aktuellen Stand als JSON-Datei herunter. **Sicherung laden** stellt diesen Stand auch nach dem Löschen der Websitedaten oder in einem anderen Browser wieder her.

## Ideenquellen

Die eigenständigen Kombinationen folgen dem Prinzip verhaltensändernder Support-Effekte aus [Path of Exile](https://www.pathofexile.com/game). Geladene Abschüsse und Punktekombinationen greifen das Arcade-Prinzip auf, das [SNK für Blazing Star beschreibt](https://www.snk-corp.co.jp/us/games/acaneogeo/blazingstar/). Grafiken, Texte und Soundeffekte sind eigens für Pfert erstellt. Die Hintergrundmusik besteht aus neun bereitgestellten Rekonstruktionen von 8-BeatsVGM aus *Super Street Fighter 2*. Sie läuft ab Spielstart in zufälliger Reihenfolge und wird nach jedem Durchlauf neu gemischt. Wenn der Browser die Musik beim Start per Controller blockiert, genügt ein Klick ins Spiel oder ein Tastendruck.

Die Ruhrpott-Level haben getrennte Bilder: Das erste zeigt das bestehende Industriepanorama; die Nachtschicht zeigt einen aktiven Hochofen-Innenraum in ruhrgebiet-nachtschicht-v1.png.
