# Pfert – Spielarchitektur

Stand der Einzelspieler-Implementierung in Version 1.6.0. Die Formeln beziehen sich auf Spielzeit in Sekunden, Positionen in Canvas-Pixeln und intern ungerundete Schadenswerte. Die [Spielanleitung](README.md) beschreibt die Bedienung. Anforderungen und offene Balancefragen stehen in der [Roadmap](ROADMAP.md).

## Änderungen für 2.0

Die nachfolgenden Angaben zum Stand 1.6.0 gelten mit diesen Ergänzungen.

- Die reguläre Hauptuhr stellt bei 530, 700, 1120 und 1410 Sekunden je eine Pflichtpassage in die Warteschlange. Der nächste freie Abschnitt ohne Boss, Geheimroute, Goldfund, Formation, Arkadenfeuer oder Präzisionsflug startet die dreisekündige Vorführung. Hauptzeit und Kampfzustand pausieren. Die Ranch läuft weiter.
- Die Prüfungen verwenden eigene Geschosse und Ziele. Malbec verlangt drei Gruppen in 20 s, Cabernet drei Gruppen mit je fünf normalen Trefferwerten in 25 s und Burgunder fünf Ziele in 30 s. Automatikintervall 0,32 s, verstärkter Schuss alle 3 s mit größerer Toleranz und dreifachem Sog. Erfolg gibt 0,25 × xpNeeded und einen Wein als Fund. Zeitablauf kostet ein Herz. Rückkehr stellt Position, Kamera und Wein wieder her.
- Die Schleuse dauert 35 s. Kollision und Zeichnung lesen dieselben acht Pixel breiten Spalten aus lockColumn. Die Prüfung umfasst die ganze Pfertbreite. Mauerkontakt verwendet den vorhandenen Präzisionsschaden.
- Nach der zweiten Panzerphase begrenzt finalReady den Schaden bei sieben Bossen auf 15 % Restenergie. Erst die letzte aktive Welle hebt den Schutz auf. Die Warn- und Schadensflächen teilen die Zonendaten. finalComplete kennzeichnet den Abschluss unabhängig vom Zähler der zwei Panzerphasen.
- Die Darstellung nutzt 0, 32 oder 64 wiederverwendbare Impulse, die lokale Einstellung pfert-fx und einen Detailwechsel oberhalb von 32 Projektilen (Strahlen zählen vierfach). Eine Änderung der Grafikstufe verändert weder Schaden noch Trefferflächen. Spielstände benötigen keine Migration.

## Einstiegspunkte

| Datei | Verantwortung |
| --- | --- |
| [Pfert/index.html](../Pfert/index.html) und [style.css](../Pfert/style.css) | Einstieg per Datei-URL, Canvas mit 960 × 540 Pixeln, Menüs und sichtbare Versionsnummer |
| [game.js](../Pfert/game.js) | Spielzustand, Eingaben, Begegnungen, Schaden, Progression und HUD-Daten in einer geschlossenen Browserfunktion |
| [art.js](../Pfert/art.js) und [assets.js](../Pfert/assets.js) | Canvas-Zeichnung, Sprites und Fallbacks, Effektformen sowie Bosssegmente einschließlich Trefferpolygonen |
| [sound.js](../Pfert/sound.js) | Synthetische Kampfsignale mit Stimmenlimit und Prioritäten, Musikplaylist und Lautstärke |
| [meta.js](../Pfert/meta.js) und [meta-data.js](../Pfert/meta-data.js) | Talentgraph, Kauf, Verkauf, Speicherung, importierbare Sicherung sowie generierte Texte und Icons |
| [pfohlen-combat.js](../Pfert/pfohlen-combat.js) und [ranch-art.js](../Pfert/ranch-art.js) | Solo-Begleiter, Schussprofile, Einzel- und Duokarten sowie geerbte Formen und Farben für Tier und Projektil |

`index.html` lädt `sound → assets → art → meta → meta-data → ranch → ranch-art → ranch-yard → pfohlen-combat → game`. Die Skripte laufen direkt im Browser. `Pfert/` ist der vollständige Spielordner für ZIP und GitHub Pages. [Deployment](DEPLOYMENT.md)

## Rundenablauf und Zeitsystem

Die Rundenauswertung bietet vor den Laufdetails einen Hauptmenü-Button. Die Siegdialoge nach Pascha und Gezeitenwerft bieten Wertung, Weiterspielen und den direkten Rückweg per Button, Escape oder Controller-Start. Beim Rückweg wird die jeweilige Wertung vor dem Menüwechsel gespeichert.

- Vom Menü oder der Rundenauswertung führt die Basisskill-Auswahl über `reset` zu `startRun('regular', skill)`. Der Start setzt Karten, Ausrüstung, Projektile, Gegner, Begegnungszähler und beide Uhren zurück. Das Pfert startet mit fünf Herzen, Stufe 1 und 10 XP bis zur ersten Karte. Die letzte Skill-Auswahl bleibt innerhalb derselben Seiteninstanz vorausgewählt.
- `frame` fragt den Controller ab, begrenzt den Simulationsschritt auf 0,05 s und ruft `update` über `requestAnimationFrame` auf. `updateGameplay` läuft in `playing`. Kartenauswahl (`upgrade`), Pause samt Ausrüstung (`paused`), Talentbaum und Rundenauswertung halten die Simulation an. Fokusverlust setzt Bewegungs- und Tastenzustand zurück und pausiert die laufende Runde. Der Controller muss nach blockierten Zustandswechseln erst losgelassen werden.
- `runTime` zählt aktive Zeit in Haupt- und Geheimgebieten für Talentpunkte, Patronen, Windschatten und Rundenauswertung. `t` zählt Hauptspielzeit für Gebiete, Wellen, Hauptbosse und Portale. `secretTime` läuft im aktuellen Ruhrpott-Abstecher. `transition` hat eine eigene Zeitspanne von 3 s und wechselt das Gebiet nach 1,5 s.
- Ein Spielschritt prüft zuerst fällige Karten und aktualisiert Uhren, Bedrohung und Timer. Danach folgen Bewegung, Autofeuer und Spawns, die Bewegung der Projektile und Gegner, Bossverhalten, Treffer, Orbs, Flaschen und Ausrüstung. Ein Tod stoppt die weitere Simulation im selben Schritt. `beginTransition` beendet den aktuellen Spielschritt gezielt, damit nach dem Portalwechsel keine alten Kollisionen verarbeitet werden.
- Tastatur und Controller speisen dieselbe Bewegung. `updateGameplay` normalisiert diagonale Eingaben und begrenzt die Figur auf x = 30–928. Obere und untere Fluggrenzen liefert das Geländeprofil. Die Basisgeschwindigkeit beträgt `220 × 1,15 × 1,05 × 1,15` px/s vor Karten, Talenten und Ausrüstung. Beim Schaumwein ersetzt 300 den Wert 220.

[Rundenstart](../Pfert/game.js#L809) · [Simulation](../Pfert/game.js#L2714) · [Frame und Portalübergänge](../Pfert/game.js#L3210)

## Vertikaler Flugraum

Figuren, Trefferflächen, Geschosse und Gelände verwenden Weltkoordinaten. Die Kamera zieht ihre Y-Position bei der Wiedergabe der Spielfeldebene ab. Die Kulisse deckt den Canvas ab, das HUD wird danach ohne Kameratransformation gezeichnet. Die Kamera folgt außerhalb der Totzone bei Bildschirm-Y 161–407 und hält Pfert auch bei schnellen Bewegungen im Ausschnitt. Für eine Räumstrahl-Zielwahl über den Zeiger wird die Kamera-Y-Position zur Bildschirmposition addiert. Räumstrahl, Suchraketen und Käserausch wählen Ziele am sichtbaren Ausschnitt. Verfolgte Ziele werden bei jedem Tick erneut auf Sicht geprüft.

Die fünf Bezirke und beide Ruhrpott-Gebiete nutzen interpolierte, horizontal laufende Ober- und Unterkanten. Auch bei negativen Weltphasen wiederholen sich die vier Profilsegmente zyklisch. Dieselben Kanten begrenzen Pferts Bewegung und schneiden die gezeichnete Flugfläche an den Profilknicken ab. Die größte lichte Höhe beträgt 573 px gegenüber 478 px im ursprünglichen Ausschnitt zwischen HUD und Unterkante. Die Kamera übernimmt ihren Bewegungsbereich aus den äußersten Profilpunkten. Weicher Himmel am Bosporus öffnet die Vertikale, Dächer und Felsen verengen sie im Basar und im Stollen. Einführungswellen, Boss-, Formations-, Gabel- und Arkadenphasen behalten eine feste, breite Arena. Warnstreifen behalten dort ihre bekannten Positionen. Spielfigur und Kamera werden beim Übergang begrenzt, bevor Schaden ausgewertet wird. Die Lebensdauer und äußerste Begrenzung von Geschossen verwenden Weltkoordinaten. Feindgeschosse hinter der Geländekante verschwinden. Standardgegner feuern erst bei sichtbarem Ursprung.

Die Basar-Höhlengabel zieht ab 4:04 mit 145 px/s ein. Dieselben sieben Querschnitte bestimmen Decke, Boden und die beiden Seiten der Mittelwand im Renderer und in der Flugkollision. Wenn Pferts Trefferfläche die Felsspitze erreicht, bleibt die gewählte Spur bis zum Ende der Passage festgelegt. Bei einem Einflug in die Spitze wird die Figur auf die nächstgelegene freie Seite gesetzt. Die Gänge liegen in der festen Spezialarena und bleiben nach Einlösen der Belohnung bis zum Ausflug sichtbar.

### Verpflichtender Präzisionsflug (1.5)

Bei 1:34 Hauptspielzeit wird im regulären Lauf der erste 30-sekündige Präzisionsflug fällig. Danach wird der nächste jeweils 180 Hauptspielsekunden nach dem tatsächlichen Start der vorigen Passage fällig. Ohne Wartezeit beginnt der zweite bei 4:34. Ein fälliger Flug wartet auf laufende Bosse, Portale und Ruhrpott-Abstecher, Sternenpost und die Basar-Höhlengabel, Formationen und Umgebungsgefahren. Ein unmittelbar fälliger Boss startet zuerst. Die Route wechselt bei jedem Start in fester Folge zwischen Hafenslalom, gestuftem Steigflug, Sturzflug mit Abfangen und einem Kurs mit langen tiefen und hohen Etagen. Dann beginnt die Folge von vorn.

Die Hauptrunde hält währenddessen Uhren, Begegnungen, Funde und Kampf-Effekte an. Die aktive Ranch-Brutzeit läuft weiter. Die Basar-Höhlengabel, Boss- und Belohnungsabläufe folgen bei ihren bisherigen Hauptspielzeiten.

Der Korridor bewegt sich mit 145 px/s. Seine Querschnitte bestimmen sowohl die gezeichnete Ober- und Unterkante als auch die Kollision über die ganze Breite von Pfert, inklusive der Profilknicke. Zwischen dem aufgeweiteten Ein- und Ausflug beträgt die lichte Höhe 140 px. Beide Richtungsachsen verwenden die normale Flugsteuerung. Bei Wandkontakt greift der übliche Trefferschutz. Pfert bleibt im freien Querschnitt und wird bei einem Treffer zur Mitte zurückgesetzt. Eine Passage ohne Wandkontakt füllt ein Herz bis zum Herzmaximum auf. Beim Rückwechsel schützt ein kurzes Trefferfenster von mindestens 0,8 s vor den wieder anlaufenden Gefahren.

## Begegnungen und Schwierigkeitsanstieg

Der Hauptflug ist auf etwa 30–40 Minuten einschließlich der Zugabe ausgelegt. Der Pascha bei 15:00 Hauptspielzeit beendet den Arcade-Abschnitt. Vier weitere Hauptbosse bringen die Runde bis zur Gezeitenwerft bei 31:00 Hauptspielzeit. Präzisionsflüge und optionale Ruhrpott-Abstecher beanspruchen zusätzliche Flugzeit. Nach beiden Meilensteinen kann der Spieler werten oder weiterfliegen.

### Zeitkurven für Schaden und Leben

| Hauptspielminute | Grundschaden | Gegnerleben vor Rundung | Boss-Lebenstopf |
| ---: | ---: | ---: | ---: |
| 0 | ×1,00 | ×1,00 | ×1,00 |
| 5 | ×1,42 | ×1,30 | ×1,10 |
| 10 | ×2,10 | ×1,65 | ×1,23 |
| 15 | ×3,10 | ×2,11 | ×1,40 |
| 20 | ×3,85 | ×2,65 | ×1,90 |
| 25 | ×4,70 | ×3,18 | ×2,36 |
| 30 | ×5,60 | ×3,80 | ×2,92 |
| 35 | ×6,60 | ×4,45 | ×3,55 |
| 40 | ×7,50 | ×5,10 | ×4,20 |

Die Faktoren bleiben die ersten 15 Sekunden bei ×1 und wachsen dann linear bis zur nächsten Stützstelle. Ab 40:00 bleiben sie auf dem letzten Tabellenwert. Die Hauptspieluhr hält im Ruhrpott und während der Präzisionsflüge an. Bei der Erzeugung eines Schusses greift der aktuelle Schadensfaktor, beim Spawn der aktuelle Lebensfaktor. Die Flugbonus-Anzeige verwendet den Zeitfaktor vor Karten, Talenten, Ausrüstung und Wein. Ein bereits lebender Gegner behält seine Maximal-HP.

- Fünf Hauptgebiete wechseln alle 180 s Hauptspielzeit. Die Einführungswelle mischt bei jedem Run die Gegner samt Flugspuren innerhalb der Abschnitte 0–32 s, 32–54 s und 54–90 s. Der Basar von 4:00 bis 5:00 mischt die Reihenfolge der drei typreinen Wellen, ihre Spuren und die Einträge der Abschlusswelle. Der Gegner für das Schildmanöver behält seinen Spawnplatz. Die Rollenwelle ab 12:00 nach zwei gestarteten Hauptbossen wird pro Run mit gleicher Chance vertikal gespiegelt. Die Zeitpunkte und Gegnerzahlen dieser Wellen bleiben fest.
- Außerhalb dieser Wellen zieht jeder reguläre Spawn gleichverteilt einen freigeschalteten Grundtyp und eine Einstiegsspur. Wiederholungen sind möglich. Im Hauptspiel kommt alle 32 s ein weiterer Grundtyp hinzu, bis alle zehn Typen verfügbar sind. Das Spawnbudget tickt mit `(25 + 125 × min(t / 1200, 1)) / 60` pro Sekunde. Nach dem ersten Großwesir-Sieg kommt der Faktor 0,85 hinzu. Ab 1:40 ist jeder siebte reguläre Spawnplatz im Hauptspiel für eine zufällig gewählte Maschine vorgesehen, sofern kein seltener Gegner fällig ist.
- Hinterhalt, Blocker und Blockerpatrouillen laufen über eigene Zeitpläne. Fünf Bezirksformationen beginnen mit einer 1,6-s-Warnung, erstmals bei 2:12. Fällige Formationen werden bei Boss, Portal oder Sternenpost übersprungen. Die Sternenpost wartet auf eine freie Strecke. Ab 1:40 können Maschinen reguläre Spawns ersetzen. Seltene Sondergegner rotieren aus einem gemischten Vorrat, die Zeit bis zum nächsten beträgt 120–145 s.
- **Flugprofile für Standardgegner ab 1.1.5.** Die Profile greifen nur bei regulären Standardspawns in der Hauptwelt. Typen 1 und 4 fliegen abwechselnd mit 94 px/s auf- und abwärts ein und wechseln nach 170 px im Spielfeld zum regulären Muster. Typen 2 und 5 können ab 1:55 und Bedrohung 0,25 anstürmen. Es gibt jeweils höchstens einen aktiven Ansturm. Der Abstand zwischen Zuteilungen sinkt von rund 18 auf mindestens 10 s. Bei Sonderbegegnungen und kurz vor planbaren Gefahren unterbleibt die Zuteilung oder Zielerfassung. Der Gegner prescht mit 220 px/s bis x=650, hält mit sichtbaren Doppelwinkeln 0,65 s an und erfasst dann Pferts aktuelle Position. Er startet nur mit mindestens 210 px Abstand und 145 px Platz nach links. Danach behält er bis zu 1,2 s seine Richtung bei und erreicht ohne Frost 510 px/s. Frost bremst Bewegung, Pause friert alle Phasen ein. Beim Zielen und Stürmen ruht das eigene Projektilfeuer. Die Kontaktprüfung erfasst die relative Bewegung beider Figuren im Zeitschritt. Gegner, die das Spielfeld verlassen, zählen nicht als Abschüsse.
- **Umgebungsgefahren.** Pro Hauptgebiet startet an einer festen Gebietssekunde eine Gefahrenfolge. Die Tabelle nennt Achse und freie Breite je Welle. `y` bedeutet eine horizontale Flugspur, `x` eine vertikale Passage. Auf derselben Achse wechselt die freie Spur zwischen y = 216 und 324 oder x = 340 und 620. Beim Achsenwechsel wird die erste Lage aus der Pfert-Position bestimmt.

| Gebiet | Sekunde im Gebiet | Herausforderung | Freie Spuren in Pixeln |
| --- | ---: | --- | --- |
| Goldene Stadt | 169 | Arkadenfeuer | y 144 → y 144 |
| Basar | 16 | Fallgitter | x 230 → x 212 |
| Wüste | 92 | Kreuzfeuer | y 120 → x 220 → y 108 |
| Bosporus | 70 | Flutkammer | y 120 → y 108 → y 96 |
| Palast | 110 | Palastgitter | x 226 → y 100 → x 196 |

- Die erste und alle vertikalen Warnphasen dauern 1,45 s, weitere horizontale Phasen 1,05 s. Jede Gefahrenzone ist 0,32 s aktiv. Ein überstehendes Kollisionsrechteck zählt einmal pro Welle als Kontakt und verwendet den normalen Schutz- und Schadenspfad. Eine berührungsfreie Passage bringt für zwei Wellen 350 und für drei Wellen 450 Punkte. Kartenwahl und Pause frieren die Phase ein. Die Gefahr fällt bei Bossen, einem Bossstart innerhalb von 6 s, Portalzielen, Ruhrpott, Sternenpost oder laufenden Formationen aus. Neue Sternenpost und Formationen warten bei aktiver Gefahr.
- **Vorstoß der Säbelteppiche.** Normale Säbelteppiche (Typ 6) erhöhen ihr Flugtempo ab Phase 1,1 s im 3-s-Zyklus für 0,63 s um 180 px/s. Das ergibt 113,4 zusätzliche Pixel statt 81 ohne Verlangsamung. Der Bewegungsschritt berücksichtigt den Zeitanteil im Sturmfenster. Die festen Flugspuren der Formationen behalten ihr eigenes Tempo.
- Die Bedrohung bildet aktive Karten und Hauptspielzeit ab. `komfort` ist die Rangsumme aus Heilung, Flugtempo, Magnet und Schutzimpuls. `synergien` ist `0,30 × Splittergelage + 0,25 × Kettenreaktion + 0,30 × Thermischer Schock + 0,35 × Echokammer + 0,30 × Mondschmelze`.

```text
Druckbonus = min(0,65, 0,055 × (alle Kartenränge − komfort)
                      + 0,5 × synergien + (Wein aktiv ? 0,1 : 0))
Ziel = min(3,8, t / 520 + Druckbonus)
threat += (Ziel − threat) × min(1, dt × 0,25)

Standardgegner-HP = round(Typbasis × Gegner-Zeitfaktor × (Elite ? 1,4 : 1))
                  × (Elite ? 1 : 0,9) × 2 × (Typindex 0 ? 2 : 1) × Begleiterfaktor
Typbasis nach Index 0–9 = [2, 3, 4, 5, 4, 6, 6, 9, 9, 14]
Elite-Chance = t > 120 ? min(0,22, 0,06 + t / 4500) : 0
```

Seltene Gegner starten mit 16 HP vor Zeit- und Begleiterfaktor. Teppichblocker und Blockerpatrouillen runden ihre mit dem Zeitfaktor multiplizierten Basiswerte vor Verdopplung und Begleiterfaktor. Rückwärtige Gegner multiplizieren 8 HP mit dem Zeitfaktor und runden vor dem Begleiterfaktor. Der reguläre Feuerabstand sinkt mit dem Faktor `1 / (1 + threat × 0,16)` und bei Eliten zusätzlich mit `1 / 1,12`. Der Feuertimer normaler Gegner einschließlich Eliten und Einführungswellen läuft mit Faktor 0,7. Die Zielposition wird 0,55 s vor dem Schuss gespeichert. Formationen, Maschinen, rückwärtige Gegner, Blocker und seltene Gegner verwenden ihre eigenen Feuertimer. Beispiel bei 20:00 Hauptspielzeit und ohne Begleiter erhält ein nicht elitärer Gegner des Typs 3 nach Rundung 23,4 HP gegenüber 9 HP zu Beginn.

[Wellen und Spawns](../Pfert/game.js#L1694) · [Standardgegner](../Pfert/game.js#L1779) · [Bedrohung](../Pfert/game.js#L2718)

### Optionales Basar-Manöver

Ein Gegner der letzten Basarwelle vor dem Großwesir kündigt den vorhandenen Ansturm an. Kiste und Dachfirst wechseln zwischen Begegnungen. Der Ansturm speichert Pferts Position nach dem Ausholen. Die Kiste wertet die Kreuzung zwischen Ansturmsegment und Kistenhöhe aus. Der Dachfirst braucht eine passende festgelegte Höhe, eine anschließende Spuränderung und ein Vorbeiziehen. In beiden Fällen verhindert Kontakt während des Ansturms die Freigabe, auch bei aktiver Unverwundbarkeit. Ein einziges Flag pro Begegnung verhindert mehrfache Schild-Drops. Kiste und Dachfirst blockieren die Flugroute nicht und richten keinen Schaden an.

## Bosse und Segment-Lebenspunkte

Die ersten fünf Hauptbosse sind zwischen 5:00 und 25:00 in Abständen von 300 s Hauptspielzeit fällig. Observatorium und Werft folgen bei 29:00 und 31:00. Danach wiederholt sich die Reihenfolge alle fünf Hauptspielminuten pro Boss. `bossCount` zählt gestartete Hauptbosse. Ruhrpott-Bosse haben eine eigene Uhr und erhöhen diesen Zähler nicht. Die Sucuk und die Grubenlampe erscheinen einmal pro Runde ab Hauptspielminute 7 bzw. 14, sobald Platz zwischen Bosskämpfen ist. Ein erfolgreicher Abschuss öffnet das Portal, die Ziele können vorbeifliegen.

| ID | Boss | Erste Begegnung laut Zeitplan | Segmentgewichte in Layout-Reihenfolge | Kalibrierung der Basis |
| --- | --- | --- | --- | ---: |
| 0 | Großwesir der Teppiche | 5:00 | 1 / 1,2 / 0,55 / 0,65 / 0,55 | ×0,35 |
| 1 | Sultan der Kaffeekessel | 10:00 | 1 / 1 / 2 / 1 | ×0,44 |
| 2 | Pascha der Sucuk | 15:00 | 1 / 1 | ×0,52 |
| 3 | Dschinn der Gewürzmühle | 20:00 | 1 / 1,5 / 1 | ×0,75 |
| 4 | Großmeister der Basarkarawane | 25:00 | 1 / 1 / 1 / 1 / 1 | ×0,80 |
| 7 | Prisma-Observatorium | 29:00 | 1 / 1 / 1 / 1 | ×1,00 |
| 8 | Gezeitenwerft | 31:00 | 1 / 1 / 1 / 1 | ×1,00 |
| 5 | Krasser Schalke-04-Fan | Ruhrpott 1 nach 45 s | 1 / 1 / 1 / 1,2 / 0,4 / 0,4 | Basis 104 |
| 6 | Hochofen-Horst | Ruhrpott 2 nach 60 s | 1 / 1 / 2 / 1 / 1 | Basis 46,5 |

```text
Zyklus = floor(bossCount / 7) vor dem Start
Erster Zyklus   = (90 + Boss-ID × 15) × Kalibrierung
Spätere Zyklen  = 176 + 18 × Zyklus + 9 × Position im Zyklus (0–6)
HP-Topf          = Bossbasis × Boss-Zeitfaktor × 12,5 × 0,9
Segment-HP       = ceil(HP-Topf × Segmentgewicht / Summe der Gewichte)
                   × 2 × 1,2 × (Fan ? 0,6 : 1) × Begleiterfaktor
Boss-HP          = Summe aller Segment-HP
```

Die Aufrundung erfolgt pro Segment vor den letzten Multiplikatoren. Der Pascha hat bei 15:00 im ersten Zyklus solo zwei Segmente zu je 1.180,8 HP. Der Wert `boss.max` wird beim Aufbau vom Rohwert zur Summe der Segment-Maxima. Änderungen an Segmentgewichten oder Segmentzahl beeinflussen auch die Rundung und damit die Summe.

`PfertArt.bossLayout` liefert lokale Polygone, Zielpunkte `aim`, Rollen und Gewichte. `setupSegments` ergänzt Kollisionsgrenzen und HP. `partHit` prüft Kanten und Innenraum gegen das Trefferrechteck, bei gedrehten Strahlen in dessen lokalem Koordinatensystem. Zerstörte Segmente können weder feuern noch Kontakt- oder Schusstreffer auslösen. Das letzte zerstörte Segment beendet den Kampf. Beim Start werden Flaschen zwischengespeichert und normale Gegner und Feindgeschosse entfernt. Nach dem Sieg kehren die Flaschen zurück, im Ruhrpott startet zusätzlich der Rückübergang.

`bossAttackPatterns` und `bossSpecials` definieren die Eröffnung aus normalen Angriffen und zwei Spezialangriffen. Anschließend wird der Stapel je Durchgang gemischt. Der erste Angriff eines neuen Stapels unterscheidet sich vom letzten des vorigen. `bossVolley` wechselt zwischen lebenden Segmenten und speichert die Spezialwellen beim Warnsignal. Der Feuerabstand ist `Phasenintervall / ((1 + threat × 0,12) × attackRate × (1 + Bossrang × 0,035 + abgeschlossene Panzerphasen × 0,10))`. Die normale Basis beträgt 2,5 s, beim Großmeister 1,8 s und beim Sultan gilt `attackRate = 1,5`. Der Basar-Großwesir, der Sultan, beide Ruhrpott-Bosse sowie Prisma-Observatorium und Gezeitenwerft haben bei halbem Leben zusätzlich einen angekündigten Positionswechsel. Aktive Spezialwellen laufen zuerst aus.

### Arenaangriffe und Panzerphasen

| Rang | Boss | Arenaangriffe |
| ---: | --- | --- |
| 0 | Großwesir | Teppichschlag mit einer versetzten Flugspur und Glutfransen um die markierte Flugposition |
| 1 | Schalke-Fan | Flutlichtkeil und markierte Aufschlagstellen beim Kurvensprung |
| 2 | Sultan | Frostkreuz der Dampfschere und wechselnde Blitzspuren beim Ventilsprung |
| 3 | Hochofen-Horst | Anhaltende Schlackeninseln und die wechselnden Achsen des Kälteschotts |
| 4 | Pascha | Grillfugen auf wechselnden Achsen und gekreuzte Salzspieße |
| 5 | Dschinn | Markierte Chaosfelder und ein enges Ausweichfeld zwischen Frostzonen |
| 6 | Großmeister | Torviereck und Zollgitter mit gekoppelten Wellen |
| 7 | Prisma-Observatorium | Facettenfolge in markierten Ausweichfeldern und Sternenbruch auf wechselnden Achsen |
| 8 | Gezeitenwerft | Frost- und Chaoswellen mit mehreren aufeinanderfolgenden Ausweichfeldern |

Die Bosse fliegen zwischen fünf Ankerpunkten an der rechten Seite. Auf einen Anker folgt ein anderer. Flug- und Haltezeit werden innerhalb der Grenzen des Profils variiert. Der Vorstoß des Großwesirs hat seine eigene Vorwarnung. Pfohlen korrigieren ihren Vorhalt anhand des laufenden Bosskurses. Nach dem ersten Umlauf verwenden wiederkehrende Hauptbosse Rang 8.

Bei 72 % und 34 % Gesamtleben endet das aktuelle Schadensfenster. Das Limit gilt für Treffer, Laser und Zeitschaden gemeinsam. Bereits laufende Angriffe kommen zuerst zur Auflösung. Beim Beginn der Panzerfolge werden die bisherigen Geschosse geräumt. Erst nach zwei Wellen, bei Rang 6 bis 8 im zweiten Wechsel nach drei, kann das nächste Schadensfenster beginnen. Beim Großwesir erhält ein markiertes lebendes Kernsegment bis zu 4,4 s lang 30 % mehr Schaden. Die nächste Warnzone zeigt den vorgesehenen Ausweichraum. Ab Rang 6 ist bei mehrteiligen Folgen zusätzlich das nächste sichere Feld gestrichelt markiert.

Warnung und Trefferprüfung verwenden dieselben Rechtecke und Kreise. Ihre Lage steht ab Warnbeginn fest. Die Warnzeit beträgt `1,48 s − Bossrang × 0,055 s − abgeschlossene Panzerphasen × 0,07 s`. Der horizontale freie Korridor ist je nach Rang 172 bis 124 px hoch. Ein Feld verursacht einen Herzverlust über den bestehenden Trefferpfad je Welle, sofern vorhandener Schutz den Treffer zulässt. Druck ist ein kurzer Flächenschlag, Glutflächen bleiben 0,88 s aktiv. Die anderen Flächen enden nach 0,26 s. Bei Herzverlust bremst Frost die Bewegung für 1,6 s um 20 %, Blitz setzt die Schutzkapsel auf mindestens 2,4 s Nachladung und Chaos halbiert Heilung für 2,8 s.

Als Anregung dienten Kitavas Ausholbewegungen und Phasenwechsel sowie die räumlichen Prüfungen bei Shaper und Maven. Die Ausweichfelder, Namen und Schadensregeln oben gehören zur Pfert-Arena. [The Fall of Oriath](https://www.pathofexile.com/oriath) · [Kitava-Spielaufnahme](https://www.youtube.com/watch?v=jp-8SnkZHvw) · [Sentinel-Herausforderungen von Grinding Gear Games](https://store.steampowered.com/news/posts/?appids=238960&enddate=1652918885&feed=steam_community_announcements)

[Boss-Layout](../Pfert/art.js#L1330) · [Segment-HP und Kollision](../Pfert/game.js#L2293) · [Spawns und Phasen](../Pfert/game.js#L2396)

## Schaden vom Abschuss bis zum Treffer

**1. Angriff erzeugen.** `fireCharge(false)` erzeugt das Dauerfeuer des Basisskills oder der aktiven Weinwaffe. `fireSpecial` ruft mit aktivem Wein `fireCharge(true)` auf. Das Grundintervall eines Käseschusses beträgt `0,24 / 1,5 = 0,16 s`. Für die Lichtlanze gilt `0,62 / 1,5 ≈ 0,413 s`. Die Waffenintervalle und Boni für Feuerrate stehen in `shotInterval`. Der Spieler schießt automatisch. Ein Wein-Sonderangriff kostet standardmäßig 10 % der ursprünglichen Kapazität der Flasche, auch wenn weniger Restzeit vorhanden ist. Ausrüstung und Talente können die Kosten beeinflussen. Wein startet mit 18 s Grunddauer, die mit Karten, Talenten und Ausrüstung skaliert.

**2. Schaden beim Abschuss.** `damage` legt für einen neu erzeugten Grundangriff den Schaden und den Krit-Wurf fest. Kopien und Folgeeffekte können den Wert der Vorlage übernehmen. Käsereifung und Feinschliff sind getrennte Faktoren. Ausrüstungsboni für den Angriffstyp werden bei Standard-, Wein- und Sonderangriffen am Ende von `fireCharge` additiv im Ausrüstungsfaktor zusammengezählt und einmal multipliziert.

```text
Schaden = 0,8625 × Flugbonus × Basis × S1-Faktor × 1,24^Käsereifung × (1 + 0,02 × Feinschliff)
          × Rauschfaktor × Niedrige-Herzen-Faktor × Q10-Rauschfaktor
          × (1 + Q1-Bonus + Vergeltungsbonus) × Wein-Talentfaktor × Krit-Faktor
0,8625 = 1,5 × playerHitDamage (0,575)
Krit-Chance = min(1, 0,05 × Goldene Rinde + A2-Krit-Chance + Ausrüstungs-Krit-Chance)
Ausrüstungsfaktor = 1 + Angriffstyp-Bonus + aktiver Rauschbonus
                      + aktiver Vollherzenbonus + aktiver Niedrige-Herzen-Bonus
```

S1 gibt ×1,06. Käserausch gibt aktiv ×1,35 vor weiteren Talenten, Q10 im Rausch zusätzlich ×2. Der normale Krit-Faktor ist 2 bei Erfolg und 1 sonst. A2-Talente und Ausrüstung können ihn ändern, A2-23 setzt den Faktor ohne Krit auf 0,85. Der Basiswert ist 1 für den Hauptschuss des Eisfächers und vor Stilfaktoren 6,5 für ein Standardprojektil aus dem Sonderangriff. Der Erdbolzen multipliziert den Hauptschuss mit 1,77 (50 % mehr als zuvor 1,18) vor seinen Talentboni, der Glutkern mit 0,9 plus Nachbrennen. `fireCharge` ergänzt Angriffsmuster, den Indexfaktor für automatisches Weinfeuer, den Weinbonus ×1,15 und bei Sonderangriffen den Faktor `1 + 0,18 × Schnellgärung + 0,02 × Fingerfertigkeit` vor Sonderangriffstalenten. Die Lichtlanze startet mit `Basis = 1,22 × 1,6` vor Boni. Mehr Laserdauer erhöht bei ihr zusätzlich Schaden und Lebensdauer.

**3. Treffer auswerten.** Ein direkter Treffer startet mit dem gespeicherten Schaden des Angriffs. Bei Bossen erhalten geladene Projektile und Laser davor einen Faktor 0,35, mit Q8 zusätzlich ×1,075. `modifyDirectHit` berechnet direkte Zielboni, etwa Ersttreffer, hohe HP, Krit am Boss, Zielserie und vorhandene Elemente. Die Basarlaterne erhält für Treffer aus ihrer gepanzerten Vorderseite ×0,55. Beim Großwesir bekommt die Brustrüstung während Vorwarnung und Vorstoß ×0,65. `damageEnemy` und `damagePart` ergänzen bei weniger als 35 % Ziel-HP den Faktor `1 + 0,10 × Letzter Bissen`. Am Boss greift zusätzlich der gespeicherte Ausrüstungsfaktor `1 + bossDamage`. HP bleiben gebrochen. Der Kampf zeigt Trefferzustände und Balken über HUD und Effekte an.

**Vergleichswerte zu Run-Beginn.** Ein unverstärkter Eisfächer-Schuss trifft für 0,8625 und liefert theoretisch rund 5,39 Schaden/s auf ein durchgehend getroffenes Ziel. Bei 20:00 sind es vor Karten, Talenten und Ausrüstung 3,320625 pro Schuss. Zwei Ränge Käsereifung ergeben bei Run-Beginn 1,32618 pro Hauptschuss. Der Lichtlanzen-Impuls trifft zu Beginn vor Boni für 1,6836 pro erfasstem Ziel. Beim Balancing einer Waffe zählen zusätzlich Trefferfläche, Anzahl der Ziele, Zweiteffekte und nutzbare Zeit mit Wein.

[Grundschaden](../Pfert/game.js#L1211) · [Angriffsaufbau](../Pfert/game.js#L1549) · [Treffermodifikatoren](../Pfert/game.js#L2422)

## Projektile, Laser und Elemente

| Mechanik | Berechnung und Zuständigkeit |
| --- | --- |
| Spielerprojektil | `addBullet` startet bei `player.x + 28 − offset, player.y − 2`. Geschwindigkeit `(geladen ? 650 + 170 × power : 470)`, bei schnellen Nadeln zusätzlich 260. Die Winkelkomponenten werden mit `1 + 0,12 × Rückenwind` multipliziert. Grundkantenlänge `(geladen ? 22 + 18 × power : Standardschuss ? 14 : 11) × (1 + 0,12 × Große Portion) × sqrt(scale)`. Standardlebensdauer 3,5 s. Waffenmuster und Talente verändern die Werte danach. |
| Zusatzschüsse | `extraShotScale` verteilt maximal sechs Plätze mit 48 / 48 / 34 / 34 / 22 / 22 % Stärke. Doppelter Käse belegt die ersten Plätze und setzt zusätzlich ×0,48 an. Streuflug belegt zwei weitere Plätze je Rang. Bei Eisfächer ohne Wein kommen passende Talente hinzu. Für andere Skills und Wein-Sonderangriffe gilt vor weiteren Effekten ×0,85 auf die Platzwerte. Zusätzliche Eisfächer-Schüsse aus Doppelter Käse starten damit bei je 23,04 % Grundstärke. Rückendeckung verwendet `2,4 × Rang` (Rang 1 mit 240 %, Rang 4 mit 960 % der Grundstärke). |
| Flug und Kollision | `updateGameplay` bewegt die Geschosse mit `vx × dt` und `vy × dt`. Waffen können Gravitation, Wellenwachstum, Orbit, Rückflug oder Vortexpulse hinzufügen. Spürnase lenkt zum nächsten sichtbaren, noch ungetroffenen Gegner in Flugrichtung, sonst zu einem lebenden Bosssegment. Schlangenlinie addiert eine Sinusverschiebung. Spielerprojektil und regulärer Gegner kollidieren über achsenparallele Rechtecke, Bosse über ihre Segmentpolygone. |
| Durchschlag und Kartenformen | `hit` am Projektil ist eine Zielmenge gegen Mehrfachtreffer. `remaining` aus Harte Kruste zählt zusätzliche Ziele, `pierce` erlaubt fortlaufenden Durchschlag. Bumerangkäse ist aus der Kartenauswahl entfernt. Der historische Kartencode AH bleibt reserviert. Mondhaken und Merlot behalten ihren eigenen zeitgesteuerten Rückflug. Sprungkruste fügt einen Abpraller bei y = 80 bzw. 510 hinzu und erzeugt beim ersten Abpraller einen Splitter mit 21 % Schaden. |
| Lichtlanze und Weinlaser | `updateBeam` bindet den Ursprung an die aktuelle Pfert-Position. `traceBeam` prüft alle Ziele entlang des Strahls. Die Lichtlanze trifft einmal pro Impuls, bei suchenden oder schlängelnden Impulsen sichert eine Zielmenge einen Treffer pro Ziel. Port- und Tokaj-Laser treffen bei aktivem Strahl im Abstand von 0,12 s. |
| Umlaufgeschosse | Käsekarussell ergänzt den automatischen Angriff um eine Kugel im Radius 96 px mit 55 % seines Schadens. Mondorbit (Muskat) feuert geradeaus und ergänzt zwei um 180° versetzte Monde im Radius 46 px mit je 45 % des Schussschadens bis zum Weinende. Der gerade Schuss nutzt den automatischen Mondorbit-Balancefaktor 1,875 und zielt auf rund 6,2 Schaden/s am einzelnen Ziel außerhalb der Umlaufbahn. Der Sonderangriff behält drei abfliegende Monde. Jedes bleibende Geschoss trifft je Ziel einmal pro 0,65-s-Umlauf. Die Umläufer teilen sich den Treffercode mit den Projektilen und liegen außerhalb des 360er-Pools. |
| Feindprojektile | `hostileProjectile` skaliert die vorgegebene Startgeschwindigkeit mit `1,3 × 1,1 × (1 + threat × 0,075)` und die Gravitation mit `1,3 × 1,1`. `emitHostileShot` dosiert Gegnerprojektile über ein 3/4-Budget und ergänzt jeden vierten aufgenommenen Boss-Schuss um eine Variante. `projectile` versucht außerdem bei jedem fünften bewegten Aufruf ein Zusatzgeschoss. Minen und Splitter können zeitgesteuert zerplatzen. Boss-Fußbälle enden nach fünf Abprallern. |
| Obergrenzen | Höchstens 360 Spielerprojektile und 216 Feindgeschosse. Bei vollem Spielerpool räumt ein neuer physischer Hauptangriff dem Hauptschuss Platz ein. Lebensdauer und Spielfeldgrenzen entfernen verbrauchte Projektile. Laser haben eine eigene Liste. Die Darstellung behält Formen und Spuren auch bei hoher Dichte. |

Die Elemente werden beim Abschuss in `elements` festgehalten. Frost addiert den neuen Anteil auf den noch unverlangsamten Rest, bis höchstens 65 % erreicht sind. Feuer setzt die Brenndauer auf 1,8 s vor Talentfaktoren und behält den höchsten anliegenden Brennschaden pro Sekunde. Normale Gegner brennen pro Simulationsschritt, Bosssegmente in gesammelten Ticks ab 0,25 s. `onHit` leitet Brennen, Frost, elektrische Ketten, Thermischen Schock und Splitter ein. Ketten suchen nacheinander reguläre Gegner im Radius 120 px, bei Waffen-Ketten 175 px, und beginnen bei 20 % bzw. 50 % des gespeicherten Schadens vor Kettenreaktion `1,9^Rang`. Erde liefert mindestens zwei Basissplitter. Käsebruch-Splitter übernehmen 25,2 % des auslösenden Schadens, andere Treffer-Splitter 21 %. Pro Treffer entstehen höchstens sieben Splitter und höchstens eine Kindgeneration.

Kopien von Doppelter Käse, Streuflug, Doppelter Boden und Echokammer behalten Direktschaden und Elementareffekte. Sie erzeugen keine eigenen Splitter durch Treffer oder Sprungkruste. Hauptangriffe können weiterhin bei Treffern und beim ersten Abpraller splittern. Das gilt für Projektile und Laser einschließlich kopierter Wein-Sonderangriffe.

Direkttreffer, Brennen, Splitter, Ketten und Flächenschaden haben eigene Pfade. Bei neuen Effekten die gewünschten Zielklassen ausdrücklich prüfen. `splash` und der Thermische Schock verteilen ihre Flächentreffer auf reguläre Gegner. Bosssegmente können direkt getroffen, verlangsamt und in Brand gesetzt werden. Suchraketen und Räumstrahl haben eigene Schadenspfade.

[Projektilanlage](../Pfert/game.js#L1285) · [Feindgeschosse](../Pfert/game.js#L1922) · [Laser](../Pfert/game.js#L2327) · [Elemente und Splitter](../Pfert/game.js#L2454)

## Überleben, Beute und Karten

- **Schutz.** Feindgeschosse werden zuerst vom aktiven Räumstrahl, dann vom temporären Schild, der Talentwache und der nachladenden Schutzkapsel abgefangen. Verlauf und Trefferlupe verwenden für direkten Geschosstreffer und Gegnerkontakt ein Pfert-Rechteck von 32 × 21 px. Durchgehender Kontakt mit einem normalen Gegner zählt beim Eintritt in die Überlappung. Ein durchgekommener Treffer geht an `hurt`. Dort folgen Unverwundbarkeit, einmaliger Talentschutz, Rosé-Schutz und sonst ein Herzverlust. Unverwundbarkeit nach einem Treffer dauert vor Boni 1,5 s. Bei reduzierter Bewegung bleibt die Figur mit ruhiger Kontur sichtbar. Alle 300 s aktiver Spielzeit und nach einem regulären Hauptboss füllt das Spiel je ein Herz auf. Bei null Herzen beendet `end` die Runde, sofern kein Talent sie rettet.
- **Käserausch und Flugmanöver.** `addRage` sammelt Käserausch aus Abschüssen, Blocks und Streifpunkten bis 100. `activateRage` leert den Vorrat, heilt vor Modifikatoren zwei Herzen, entfernt sichtbare Feindgeschosse und besiegt sichtbare Gegner einschließlich seltener Gegner und ihrer regulären Belohnungen. Bosssegmente bleiben im Kampf. Der Rausch dauert 12 s vor Boni und ergänzt das Dauerfeuer um Seitenangriffe. Drei unterschiedliche knappe Ausweichmanöver in 2,5 s gewähren Windschatten mit 125 Zusatzpunkten und bis zu 1,5 s Nachladeschub für jede gerade nachladende Patrone.
- **Flaschen und Feld-Power-ups.** `updatePickupSpawns` behandelt Wein, Heilmost und Sonderwein. Von Sekunde 45 bis vor Sekunde 90 kann ein ersatzweiser Waffenwein in Pfert-Höhe erscheinen, wenn im Run bisher keiner aufgetaucht ist. Bei höchstens zwei Herzen kann außerhalb von Bosskämpfen alle 75 s aktiver Spielzeit ein auffangbarer Most vor Pfert erscheinen, falls aktuell kein Most fliegt. Bei höchstens zwei Herzen erscheint außerdem ein Most beim Beginn eines regulären Hauptbosses. `updateFieldPowerupSpawns` zählt 45–65 s spielbare Hauptzeit außerhalb von Bosskämpfen und zieht aus einer gemischten Dreierfolge. Das Raketenset hat fünf Ladungen. Suchraketen sind doppelt breit und hoch (Trefferrechteck 24 × 20 statt 12 × 10 px). Bei Zielen bis 200 px liegen mindestens 0,6 s zwischen Starts. Der Schild absorbiert zwei Geschosse in acht Sekunden vor Boni. Der Räumstrahl hält vier Sekunden, prüft sein Ziel in 0,16-s-Ticks und entfernt Feindgeschosse auf der Strahllinie.
- **XP und Stufen.** `death` erzeugt Gegner-Orbs mit Typbasis, Elite- und möglichen Talentfaktoren. Rote und goldene Orbs und Boss-Orbs verdoppeln bei `dropOrb` den übergebenen XP-Wert einmal. Beim Einsammeln ergibt sich `Orbwert × 1,875 × (1 + Talentbonus) × (1 + Ausrüstungsbonus)`. Der Ansaugradius startet bei 78 px. Bei Stufenaufstieg zieht `chooseCard` die Kosten ab und erhöht den Bedarf auf `min(820, ceil(alte Kosten × (neue Stufe < 9 ? 1,38 : 1,19)))`. Rest-XP können sofort eine weitere Auswahl öffnen.
- **Kartenauswahl.** `cardDefs` definiert Ränge und Voraussetzungen, `cardValues` die Rechenwerte. `offerCards` filtert gültige Karten für den aktuellen Build und zieht bis zu drei Angebote. Bis Stufe 5 erscheint bei weniger als zwei Rängen aus Schaden, Mehrfachschuss und Zielsuche eine verfügbare Karte aus dieser Gruppe, sofern ein Platz zur Verfügung steht. Ab zwei fehlenden Herzen hat Heilung bei der Auswahl Vorrang. Seltene Synergien werden ab 120 s aktiver Spielzeit mit passenden Vorstufen berücksichtigt. Wiederholbare Karten füllen einen zu kleinen normalen Kartenpool. Die Karten gelten bis zum Ende dieser Runde.
- **Patronen und Sternenpost.** Karten AK–AT legen je eine Patronenart frei. Das Nachladeintervall ist `Tabellenbasis / 2,60`, die Hälfte des bisherigen Intervalls `Tabellenbasis / 1,30`, und liegt bei rund 0,92 bis 2,46 s. Die Zündrakete lädt zum Beispiel in rund 1,77 s. `dischargeCartridge` feuert bei einem automatischen Basisskill-Angriff höchstens eine bereite Patrone ab; tatsächliche Starts bleiben damit an Basisskill-Angriffe gebunden. `cartridgeReady` hält absolute Zeitpunkte auf `runTime`. Sternenpost verlangt drei Siegel in Reihenfolge und gibt nach Abschluss zehn Orbs plus 30 % Itemchance, wenn ein Item verfügbar ist. Die nächste Gelegenheit ist frühestens 110 s Hauptspielzeit später.
- **Ausrüstung.** `gearCatalog` definiert 50 Items für fünf Plätze. Boss-Siege, seltene Gegner und Sternenpost können gezielt Beute auslösen. `chooseGearDrop` würfelt unter den verfügbaren Seltenheiten und schließt bereits getragene, eingelagerte und offen liegende Items aus. `equipGear` summiert die Effekte der getragenen Items neu. Zwischen acht Reserveplätzen und fünf Ausrüstungsplätzen wird im Pausenmenü getauscht. Offene Beute läuft nach 20 s aktiver Spielzeit ab, die Beute eines Ruhrpott-Bosses wartet auf die Rückkehr ins Hauptspiel.

[Schutz und Punkte](../Pfert/game.js#L2193) · [Kartenwahl](../Pfert/game.js#L1158) · [Inventar und Beute](../Pfert/game.js#L288)

## Dauerhafte Talente und Punktetafel

- `PfertMeta` verwaltet die fünf Startknoten, 15 Talentcluster und zehn Querverbindungen. Ein Kauf kostet einen Punkt und erfordert außer bei S1 einen erreichbaren Nachbarn. Gebündelte Knoten haben bis zu fünf Ränge. `canonical` und `rank` halten frühere Knoten-IDs als Käufe gültig. Der Verkauf ist nur möglich, wenn danach alle gekauften Knoten mit S1 verbunden bleiben.
- `bankRunTalents` bucht einen Punkt je 600 s kumulierter aktiver Spielzeit und je Boss-Sieg. Ein bestätigter Checkpoint wird nicht erneut gutgeschrieben. Zeitreste werden auch bei Rundenende und beim Verbergen des Tabs gespeichert; `pagehide` versucht zusätzlich den letzten Stand zu sichern. Browser können die Ausführung beim unmittelbaren Schließen abbrechen. Debug-Runden bleiben getrennt.
- Alte `{version, points, seconds, purchased}`-Stände bleiben unter `pfert.meta.v1` lesbar. Ein erweiterter Stand unter `pfert.meta.v2` enthält zusätzlich die Zuordnung zur Ranch und Ränge pro stabiler Tier-ID. Nach der Erweiterung liest die Anwendung den neuen Stand vorrangig; ein alter Tab kann nur die alte Kopie beschreiben. Aktuelle Tabs verwenden auf Browsern mit Web Locks denselben Schreibpfad: den jüngsten Stand lesen, Punkte und Ränge gemeinsam ändern und nur einen vollständigen Stand speichern. Ohne sichere Sperre werden keine erweiterten Talentkäufe angeboten; der alte Solo-Pfad bleibt ohne erweiterten Stand verfügbar. Import und Export verwenden dieselbe Validierung. Bei vorhandenen Pfohlen-Rängen wird eine alte Sicherung ohne deren Zuordnung nicht über den laufenden Stand kopiert; eine erweiterte Sicherung mit Rängen wird nur für die zugehörige Ranch und vorhandene Tiere übernommen.
- Zwei Ränge Käsereifung wirken mit ×1,24². Beim Wachsamen Mond sinkt die Abklingzeit pro Rang um 16 % des verbleibenden Werts. Festung reduziert die nach anderen Talenten verbleibende Abklingzeit von Talentwache und Schutzkapsel um 75 %. Abklingzeit-Reduktionen aus den übrigen V2-Talenten und Schutzrausch werden für die Kapsel addiert.
- Feste Herz- und Schutzregeln (Schutzhaut, Aufrappeln, Überlebenswille, Kellerfund, Rettungsring und Überladung), Projektilplätze, Durchschläge, Abpraller, Kettenziele, Splitter und Auslöseintervalle gelten weiter. Feld-Power-ups behalten ihre Basiswerte und profitieren weiterhin von anwendbaren allgemeinen Schadensboni.
- `game.js` wertet Talente über `owns` und `metaCount` aus. Änderungen an Talenttexten und Icons werden mit `node tests/build-meta-data.cjs` in [meta-data.js](../Pfert/meta-data.js) übernommen. Der Generator liest den [Talentbaum-Entwurf](Meta%20progression.md) und [die Icon-Daten](../tests/assets/tabler-talent-icons.json).
- Normale Abschüsse zählen `round((100 + Gegnerindex × 35) × Elitefaktor × (1 + min(2, combo × 0,04)) × Ladefaktor)` Punkte. Die Kette hält vier Sekunden seit dem letzten Abschuss. Ein Bosssegment bringt 500 Punkte, der Bossabschluss zusätzlich `2000 + Boss-ID × 500`. `saveScore` schreibt bei regulärem Tod die jüngsten zehn Runs unter `pfert-scoreboard-v1` und sortiert für die Anzeige nach Punkten, bei Gleichstand jüngere Runs zuerst. Freiwilliges Rundenende erzeugt eine Auswertung ohne Punktetafeleintrag.

[Talentgraph und Speicherung](../Pfert/meta.js) · [Talentgutschrift](../Pfert/game.js#L431) · [Punktetafel](../Pfert/game.js#L2242)

## Pferteranch

Auf dem Pixelhof begleitet eine Gedankenblase mit Schwert jedes Pfohlen, das für den nächsten Flug eingeteilt ist. Sie folgt seiner Position und Sprunghöhe.

- Der Pixelhof liest Brutplätze und Pfohlen aus dem Ranch-Bestand. Unter der Weide stehen die Eier in zwei Spalten mit je einem Balken für Flugzeit und Punkte. Klicks und Berührungen wählen das vorderste Tier unter dem Zeiger. Die Bestandsliste erreicht dieselbe Auswahl mit Tastatur und Controller. Die sichtbare Ranch wechselt zwischen 30 Sekunden Sonne und 18 Sekunden Regen. Bei reduzierter Bewegung bleiben Tiere, Wettereffekte und Risse in Standbildern lesbar.
- Pro gewertetem Abenteuer trägt zufällig der erste oder zweite seltene Gegner vor 15:00 aktiver Flugzeit ein Ei, sofern Platz im Hof ist. Ein 15 px breiter Pixelschein markiert ihn. Nach seinem Abschuss bleibt das Ei an seiner Fundstelle, bis Pfert es berührt. Der Fund wird direkt in der Ranch gespeichert. Ein Ei-Piktogramm mit Haken bleibt bis zum Ende des Runs in der oberen Anzeige. Die Seltenheiten behalten die Gewichte 64/26/9/1 %. Farbe und Muster werden unabhängig gezogen und beim Schlüpfen gemeinsam mit der ID und Seltenheit vererbt.
- Jedes aufgesammelte Ei zählt ab seinem Fund dieselben in folgenden Flugabschnitten erspielten Punkte und Zeit für sich. Nach 20 Minuten aktiver Flugzeit und 5.000.000 erspielten Punkten ist es schlupfbereit. Aktive Präzisionsflüge und Geheimlevel zählen. Pausen, Menüs, Hintergrund-Tabs, Debug-Runs und Unsterblichkeitsläufe liefern keinen Brutfortschritt. Ein wiederkehrender Pixelriss markiert fertige Eier. Drei bestätigte Klicks auf das Ei im Hof oder auf seinen Listeneintrag wechseln es in den Pfohlen-Bestand.
- Der Ranch-Speicher unter dem bestehenden Schlüssel migriert Versionen 1 bis 3 zu Version 4. Bereits angebrütete Eier übernehmen ihre absolvierte Brutzeit, bestehende Pfohlen und Versorgungsvorräte ihren Stand. Beendete Ausfahrten behalten bereits erzielten Fame. Offene historische Ausfahrten enden bei der Migration, verbuchter Proviant wird erstattet. Ranch-Fortschritt wird beim Einsammeln, spätestens alle fünf aktiven Sekunden sowie bei Pause, Rundenende, Gebietsübergang und Seitenwechsel gespeichert. Jeder Checkpoint rechnet seit der letzten erfolgreichen Speicherung erspielte Zeit und Punkte auf den aktuellen Speicherstand an. Jeder Schlupfklick wird zusammen mit dem Bestand gespeichert.
- Training kostet Käse und gibt EP. Berufliche Skillränge kosten Wein und Skillpunkte. Die neuen Aufträge am Pfohlen liefern als Startwerte vier Käse nach 120 oder zwei Wein nach 240 Sekunden aktiver Ranch-Flugzeit vor Berufsboni. Ohne Startgebühr oder Berufe verfügbar, Ertrag nach Rückkehr einmalig abholbar; zugeteilte Begleiter und ausgesandte Pfohlen schließen einander aus. Die Aufträge bringen keinen neuen Missions-Fame. Fame ergibt sich aus vorhandenen Pfohlen (+3), vergebenen Berufen (+24) und gegebenenfalls bereits erworbenem Fame aus alten Ausfahrten. Bei 100 Fame, drei ausgebildeten Pfohlen und zwei Berufen öffnet sich der Stage-3-Zugang. Beim Öffnen wird der Stand frisch geladen. Spielinhalte für Stage 3 stehen aus.

### Pfohlen als Solo-Begleiter

- Der Hof speichert bis zu drei geschlüpfte Begleiter. Beim Start eines regulären Abenteuers übernimmt der Run diese Auswahl und deren Talentstände als Momentaufnahme.
- Die Begleiter fliegen mit gedämpftem Nachlauf und eigenen Posen; an Höhlen und Präzisionskorridoren wird die sichtbare Formation am gemeinsamen Geländeprofil verengt. Sie besitzen keine Herz-, Kollisions- oder Schutzfunktion. Der Flug-Sprite verwendet die geerbte Palette und Fellzeichnung. Begleiterschüsse sind form- und farbcodiert; Feindgeschosse und ihre Warnzeichen bleiben unterscheidbar. Keine Namen oder Texte als Objektbeschriftung.
- Ein Basisprojektil verwendet ungefähr ein Zehntel der normalen Pfert-Haupttreffer-Referenz einschließlich Flugbonus. Der Formfaktor wirkt gleich auf Schussintervall und Einzelschaden. So unterscheiden sich Perlschuss, Präzisionsbolzen, Rautenspitze und Kreuzimpuls in Form, Tempo, Zielwinkel und Bahn bei ähnlichem Grundschaden pro Sekunde. Mit der Fellpalette bleiben Schüsse und Kartenakzent verbunden. Das Startintervall beträgt `0,22 / 1,5 s` vor Form- und Tempofaktoren.
- Treffer, Karten und Effekte tragen die Pfohlen-ID. Eigene Auslöser und gemeinsame Fenster pro Ziel begrenzen die Verknüpfungen. Run-Karten liegen getrennt vom normalen Pfert-Kartenstand. Bei jeder dritten Auswahl können neben einer Pfert-Karte beide Begleiter-Kartenarten erscheinen. Die reine Pfohlen-Karte wird bei 88 % Größe gezeichnet. Duokarten führen beide Partner in voller Größe auf. Je Level wird eine Karte gewählt.
- Pro Begleiter steigen Gegner- und Boss-Maximalleben additiv um 4 %. Ein gemeinsamer Geschosszähler sammelt je erzeugtem Feindgeschoss drei Hundertstel eines Zusatzgeschosses pro Begleiter. Eine geeignete Nadel kann bei vollem Guthaben eine versetzte Kopie erhalten. Vorgegebene Spuren und Boss-Sonderangriffe bleiben frei von Kopien. Die Angriffsobergrenzen betragen 216 Feindgeschosse, 360 Spielerprojektile insgesamt und darin höchstens 54 Pfohlen-Schüsse.
- Der dauerhafte Kampfbaum hat je Pfohlen 20 Knoten mit jeweils fünf Rängen. Pfert- und Pfohlen-Käufe teilen das bestehende freie Talentguthaben, nicht die gekauften Ränge. Berufs- und Run-EP bleiben getrennt. Das [Pfohlen-Konzept](PFOHLEN-KONZEPT.md) legt Knoten, Karten und weiteren Balancebedarf dar.

## Darstellung, Audio und Debug

- Die Divisionstaste auf dem Ziffernblock öffnet vom Hauptmenü aus die Ranch oder bleibt in der geöffneten Ranch. Pro Tastendruck speichert sie drei geschlüpfte Pfohlen mit zufällig gewürfelter Seltenheit, Farbe und Muster im aktuellen Ranch-Bestand. Ein gedrücktes Halten löst keine Wiederholung aus. Reicht der Platz für drei Tiere nicht, wird keines hinzugefügt.

- `render` zeichnet zuerst das Parallax-Panorama, dann Objekte und Kampf in Canvas-Ebenen und zuletzt das HUD über `PfertArt.hud`. Umgebungsgefahren entsättigen den gesamten Hintergrund unter dem HUD. Die Gefahrenflächen liegen hinter den Spielfiguren, Spurmarkierungen über den dekorativen Effekten und Feindgeschosse darüber. Segmentbrüche am Zielpunkt nutzen einen 0,55-s-Effekt mit weniger Bruchstücken bei reduzierter Bewegung. Ausrüstungsmedaillons nutzen pro Slot und Seltenheitsfarbe einen gecachten Sprite mit separatem Zeitbalken. Das HUD liest unter anderem aktuelles und maximales Segmentleben, Weinfüllstand, Patronen, Käsekette, Talente und XP aus dem Spielzustand. Menüs liegen als HTML-Overlay über dem Canvas. Das Pausenmenü verwendet dieselben gesammelten Karten wie das HUD und zeigt sie direkt mit ihrem Rang in einer bei Bedarf scrollbaren Liste. Die Systemeinstellung für reduzierte Bewegung wirkt auf Bildwackeln, Schadensrahmen und reguläre Gebietsüberblendungen.
- `PfertAssets` lädt Laufzeitbilder relativ zu `Pfert/index.html`. `PfertArt` skaliert Sprite-Ausschnitte mit deaktivierter Bildinterpolation und nutzt Canvas-Zeichnungen bei fehlenden Bildern. Boss-Polygone sind gemeinsame Daten für Kampf und Grafik. Vor Änderungen an einem Boss-Sprite müssen sichtbare Flächen, Trefferpolygon und Zielpunkt zusammenpassen. [Grafikrichtlinie](ARTWORK.md)
- Beim ersten Zeichnen speichert `PfertArt` die Leuchthöfe von Projektilen je Farbe und die vier weichgezeichneten Frost-, Feuer- und Erdpartikel in Canvas-Sprites. Beim Zeichnen bleiben Radius und additive Überblendung der Leuchthöfe sowie Anzahl, Flugbewegung und Farben der Partikel erhalten. Blitzlinien, Leuchtspuren und Warnmarkierungen werden weiter pro Frame gezeichnet.
- `PfertSound.play` mischt synthetische Effekte mit 16 Stimmen, davon vier für wichtige Signale reserviert. Die Musik-Playlist startet gemischt mit der Runde und stoppt beim Rundenende. Hintergrund-Tabs pausieren Musik, und die Lautstärke liegt unter `pfert-music-volume`. [Audiocode](../Pfert/sound.js)
- Numpad 0 schaltet ausschließlich im Hauptmenü die Unsterblichkeit um; Tastenwiederholung wird ignoriert. Das Hauptmenü zeigt keinen Hinweis auf den versteckten Schalter. Neue Runden übernehmen den Wert als `player.immortal`; `hurt` fängt damit jeden Herzschaden vor Talenten und Schutzverbrauch ab. Die Einstellung bleibt bis zum Umschalten oder Neuladen erhalten.
- `debugBossJump` benutzt dieselben Startfunktionen wie reguläre Begegnungen. Der Debug-Einstieg setzt den Bosszähler für die jeweilige Begegnung und die Runde wertet Ergebnisse separat aus. Die Tasten für direkte Boss-Sprünge stehen in der [Spielanleitung](README.md#fortschritt-und-geheimnisse).

[Canvas-Renderer und HUD-Daten](../Pfert/game.js#L3072) · [Debug-Einstieg](../Pfert/game.js#L1015)

## Spielregeln ab 1.1.2

- Die Polygone in `PfertArt.bossLayout` steuern Kollision, weißen Trefferblitz, Segment-HP und Zielpunkte. `partHit` prüft die Umrisskanten im Koordinatensystem des Schusses und erkennt vollständig eingeschlossene Schüsse. So bleibt der Innenraum des Kannenhenkels frei. Beim Schalke-Fan sind Kopf, beide Arme, Bauch und beide Beine einzeln treffbar.
- Beim Großwesir entscheidet das erste gebrochene Arm- oder Rüstungssegment. Ein Arm halbiert die Grundgeschosse der Teppichwand (aufgerundet). Die Rüstung erhöht stattdessen den Schaden am Turbankern auf das 1,6-Fache. Rosé fängt regulär einen Treffer aus beliebiger Richtung ab. Horst signalisiert Mörser durch drei Hammerschläge und Sichel durch ein langes Zischen.
- Nach Riesling erzeugen die nächsten drei Glutkern-Salven Brandsplitter. Nach Muskat folgt jeder der drei Lichtlanzen nach 0,16 s ein kurzer Mondstrahl. Wein wirkt direkt beim Einsammeln.
- Seit 1.1.3 löst der Käsezettel für 120 s ohne getrunkenen Wein einmalig acht EP-Orbs aus. Sie fliegen 0,55 s um das Pfert und kehren zu ihm zurück. Ihr gemeinsamer Basiswert entspricht der EP-Schwelle der aktuellen Stufe. Beim ersten Boss-Sieg mit mindestens vier Herzen fällt das Geschirr des Wolkenbrechers mit +15 % Feuerrate und +12 % Bossschaden. Während des offenen Bossauftrags bleibt das Geschirr für die garantierte Belohnung reserviert. Der Fund bleibt bis zur Aufnahme liegen und nutzt beim Ruhrpott-Boss den regulären Rücktransport. Beide Belohnungen zählen ausschließlich für die laufende Runde und geben keine Ranglistenpunkte. Die zwei markierten Basarwachen vor ihrem Chef zu besiegen bringt 250 Punkte und ab 1.5.0 drei Standard-Orbs am Anführer. Beim Käserausch prüft das Spiel die gelösten Bänder vor dem Flächenabschuss. Im Ruhrpott liefern zwei zusammenhängende Sekunden innerhalb von 78 px eines lebenden Kieltauchers ein Bauteil für 50 % mehr Schaden der nächsten tatsächlich abgefeuerten Patrone.
- In den letzten 0,24 s vor der angekündigten Spezialwelle merkt sich der Käserausch diese Welle. Beim Abschuss räumt er ihre neu erzeugten sichtbaren Geschosse ab. Bis zu vier davon geben je einen EP-Orb. Frühere, spätere und fremde Geschosse erzeugen keine Zusatz-EP.
- Die Basargabel ab 4:04 nutzt die bestehende Spezialarena. Der obere Gang führt zum Most vor dem regulären Basar-Boss. Drei untere Siegel lösen zehn Orbs und den vorhandenen Ausrüstungsfund aus.
- Der erste reguläre Pascha-Sieg friert die Runde zur Ergebniswahl ein. Abspann speichert den Arcade-Wert, Zugabe setzt die bestehende Runde fort. Zeit und Bossgutschriften laufen über denselben Talent-Checkpoint. Der zusätzliche Modus im lokalen Ergebnisdatensatz trennt die Ranglisten. Die Trefferlupe hält nur beim letzten Herzverlust das Bild, die Kollisionsmaße und gegebenenfalls die Geschossbewegung fest.

## Reproduzierbare Balancemessung

### Version 1.6.0

`node tests/test-balance-profile.cjs --boss-json` startet Großwesir, Sultan und Pascha bei den vorgesehenen Hauptspielzeiten. Die feste Eingabelogik versucht, in Warnphasen in das freie Feld auszuweichen. „Frisch“ startet ohne Karten und Wein. „Typisch“ erhält Schadensrang 3, Mehrfachschuss, Zielsuche und Frost je Rang 1. „Stark“ erhält Schaden und Tempo je Rang 5, Mehrfachschuss 4, Zielsuche 1, Frost, Fächerschuss und Brand je Rang 2. Beide ausgerüsteten Builds starten mit 18 s Weißwein.

| Boss | Frisch | Typisch | Stark |
| --- | --- | --- | --- |
| Großwesir | Tod nach 88,9 s | Sieg nach 59,9 s | Sieg nach 27,6 s |
| Sultan | Tod nach 137,2 s | Sieg nach 61,1 s | Sieg nach 33,2 s |
| Pascha | Tod nach 83,0 s | Sieg nach 64,4 s | Sieg nach 33,7 s |

Der starke Build verlor gegen den Großwesir ohne Ausweichbewegung nach 27,1 s. Mit Ausweichbewegung kostete der Sieg zwei Herzen. Das Profil `--boss-team` besiegte mit drei Pfohlen alle neun Bosse einzeln und absolvierte sämtliche Panzerphasen. Die Dauer reichte von 30,4 s beim Großwesir über 62,1 s beim Großmeister bis zu 109,5 s an der Gezeitenwerft. Diese Profile messen die Kombination aus Arenaangriffen, Karten und simulierten Eingaben. Die empfundene Schwierigkeit bleibt Gegenstand der Browser-Abnahme.

| Zufallsstart | Pfohlen | Basisskill | Simulierte Flugzeit | Letzter erreichter Stand |
| ---: | ---: | --- | ---: | --- |
| 291 | 0 | Eisfächer | 39:47 | Gezeitenwerft besiegt |
| 731 | 0 | Eisfächer | 39:57 | Gezeitenwerft besiegt |
| 291 | 3 | Eisfächer | 12:44 | Nach dem Schalke-Fan ausgeschieden |
| 731 | 3 | Erdbolzen | 21:06 | Beim Pascha ausgeschieden |

### Vergleich mit Version 1.5.0

Der damalige Bossvergleich startete Sultan bei 10:00 und Pascha bei 15:00. Er steuerte vor allem auf Segmenthöhe und erfasste Dauer, verlorene Herzen und ausgespielte Spezialmuster.

| Boss | Frisch | Typisch | Stark |
| --- | --- | --- | --- |
| Sultan | Tod nach 120,2 s | Sieg nach 50,0 s, 2 Herzen verloren | Sieg nach 19,3 s, 0 Herzen verloren |
| Pascha | Tod nach 57,0 s | Sieg nach 53,8 s, 4 Herzen verloren | Sieg nach 21,6 s, 1 Herz verloren |

Alle sechs Versuche sehen beide Spezialmuster des jeweiligen Bosses. Die Modelle laufen mit festgelegten Builds und Eingaben. Spielgefühl und Schwierigkeit für menschliche Spieler sind im Browser zu prüfen.

`node tests/test-balance-profile.cjs --long-run` fliegt vom regulären Start über die Arcade-Wertung in die Zugabe. Es simuliert zwei feste Zufallsfolgen mit null und mit drei Begleitern. Die Flugzeit erfasst Präzisionspassagen und Ruhrpott-Abstecher. Die Eingabelogik wählt Karten, nutzt Wein und Käserausch und weicht sichtbaren Gefahren aus. Sie startet ohne gekaufte Talente und verwendet den normalen Trefferpfad.

| Zufallsstart | Pfohlen | Simulierte Flugzeit | Letzter erreichter Stand | Stufe |
| ---: | ---: | ---: | --- | ---: |
| 291 | 0 | 39:08 | Gezeitenwerft besiegt | 40 |
| 731 | 0 | 39:34 | Gezeitenwerft besiegt | 43 |
| 291 | 3 | 34:16 | Nach dem Großmeister ausgeschieden | 32 |
| 731 | 3 | 39:44 | Gezeitenwerft besiegt | 37 |

Die vier Läufe kamen auf rund 1,55 bis 2,31 Millionen Punkte. Diese Gesamtwerte geben eine Orientierung für die Brutbilanz. Gespeicherter Brutfortschritt beginnt erst nach dem tatsächlichen Fund des jeweiligen Eis.

### Vergleich mit früheren Versionen

| Boss / Build | 1.1.3 Zeit / Herzen verloren | 1.1.4 Zeit / Herzen verloren | 1.1.6 Zeit / Herzen verloren |
| --- | --- | --- | --- |
| Sultan, frisch | Tod 120,6 s / 5 | Tod 120,6 s / 5 | Tod 121,2 s / 5 |
| Sultan, typisch | Sieg 86,8 s / 3 | Sieg 57,6 s / 1 | Sieg 58,2 s / 3 |
| Sultan, stark | Sieg 37,6 s / 1 | Sieg 19,5 s / 0 | Sieg 19,6 s / 0 |
| Pascha, frisch | Tod 38,9 s / 5 | Tod 38,9 s / 5 | Tod 38,9 s / 5 |
| Pascha, typisch | Tod 54,2 s / 5 | Tod 54,2 s / 5 | Tod 54,2 s / 5 |
| Pascha, stark | Tod 26,0 s / 5 | Tod 51,7 s / 5 | Tod 51,7 s / 5 |

Vergleichsbasis sind die Commits `433cb8a` und `4097ecc`. Der starke Build der 1.1.4 sah den angekündigten Kesseldruck ohne Abschuss. In 1.1.6 wartet der Sultan nach seinen ersten Dampfdüsen höchstens 0,35 s bis zum Beginn der nächsten Warnung. Die Warnzeit selbst bleibt erhalten. Damit spielen im Modell alle sechs Läufe beide Spezialmuster ihres Bosses aus. Der starke Pascha-Versuch endet mit 47,6 Boss-HP. Das ist ein Ergebnis der festgelegten Fluglogik, keine Aussage über menschliche Siegchancen.

Die zwei Einstiegsstrategien des Tests erreichten mit den neuen Flugprofilen die erste Karte weiterhin bei 38,6 s. Beim sofortigen Einsatz des Käserauschs endete die Simulation bei 219,9 statt 359,8 s mit sieben statt fünf Herzverlusten. Beim Aufsparen stieg die Dauer von 206,3 auf 223,2 s bei je sieben Herzverlusten. Diese Einzelläufe zeigen, wie verschieden derselbe Gegnerdruck auf zwei Flugstrategien wirkt. Spielgefühl und Schwierigkeitskurve brauchen einen menschlichen Durchlauf.

## Großwesir und persönliche Zeiten

- **Großwesir.** Beim Einflug startet der Boss rechts außerhalb des Canvas. Beim Ausholen zeigt der intakte Arm eine animierte Kontur, gebrochene Arme werden aus dem Sprite ausgespart. Eine zurückgenommene Kulisse und ein Portwein-Laser mit schmalem Kern und transparentem Rand lassen Treffer und Feindgeschosse besser erkennen.
- **Persönliche Bestlaufzeit.** Beim gewerteten Ergebnis wird die Überlebenszeit in ganzen Sekunden mit dem bisherigen Maximum desselben Basisskills und derselben Wertungsart verglichen. Ein eigener lokaler Speicher hält den Rekord fest, auch wenn der Eintrag aus den letzten zehn Runden fällt. Alte Punktetafeleinträge ohne Skill bleiben lesbar und gehen in keinen Skillvergleich ein.

## Verbindliche Eingabesteuerung

Pfeiltasten sowie Stick oder Steuerkreuz bewegen das Pfert und navigieren durch Menüs. Die Leertaste löst den manuellen Schuss aus, Enter bestätigt die Auswahl. Automatisches Feuer bleibt Teil der regulären Spielsteuerung. Auf dem Controller gelten die jeweils vorhandenen Standardaktionen für Schießen und Bestätigen, wie sie das Spiel im jeweiligen Menü oder beim Schuss anzeigt.

Künftige Features, Modi und Roadmap-Ideen müssen mit dieser Belegung vollständig bedienbar sein. Verwende Richtungseingaben für Auswahl und Bewegung und die vorhandene Bestätigungsaktion für die Auswahl. Zusätzliche Pflicht-Eingaben und alternative oder modusspezifische Steuerschemata sind ausgeschlossen. Bestehende optionale Eingaben und Barrierefreiheitsfunktionen bleiben erhalten.

## Änderungen vorbereiten

Vor jeder Änderung die einschlägigen Markdown-Dateien unter Entwicklung lesen und als verbindlich befolgen. Dazu gehören diese Architektur, ARTWORK.md, ROADMAP.md und die betroffene Bedien- oder Kartendokumentation. Die betroffenen Dokumente und den Roadmap-Status im selben Änderungspaket aktualisieren. Offene Anforderungen und Restprüfungen bei stabilen IDs in der Roadmap festhalten. Fertige Umsetzungen mit ID und Urheberschaft im selben Paket abhaken und in das Roadmap-Archiv verschieben.

1. Bei einer neuen Regel zuerst in der [Roadmap](ROADMAP.md) den gewünschten Effekt und die betroffenen Fälle festhalten. Für Zahlenänderungen Startwert, Multiplikatoren, Rundung und mindestens einen konkreten Zielwert angeben. Bei Bossen zusätzlich Boss-ID, Segment und Vergleichs-Bedrohung festlegen.
2. Den zuständigen Einstiegspunkt in diesem Dokument verwenden. Für eine Schadensänderung getrennt Abschuss und Treffer prüfen, für einen Boss neben den HP auch Teilegeometrie, Feuermuster und Belohnungen. Für eine neue Karte gehören Angebot, Ranggrenze, Texte und tatsächliche Wirkung zusammen.
3. Die neue Regel mit dem passenden Test aus der [Testanleitung](../tests/README.md) prüfen. Formel, Beispiel und Auswirkungen hier zusammen mit dem Code aktualisieren. Beobachtungen zu Spielgefühl und Darstellung beim manuellen Spieltest in der Roadmap dokumentieren.

Glutkern stapelt seinen Brand bis zu drei Treffern auf Gegnern und Bosssegmenten. Jeder Treffer erneuert die gemeinsame Branddauer; der stärkste Glutkern-Stapelschaden wird mit der Stapelzahl multipliziert. Nach Brandende beginnt der nächste Treffer wieder bei einem Stapel.
