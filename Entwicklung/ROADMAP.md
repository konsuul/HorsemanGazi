# Pfert – Roadmap

Die Einträge nennen die Urheberschaft. Vorschläge sind keine Zusage zur Umsetzung.

Jeder Punkt hat eine feste ID direkt über seinem Eintrag. IDs beim Ergänzen, Verschieben oder Erledigen nicht neu vergeben. Unterpunkte nutzen die Eltern-ID mit eigener Endnummer (z. B. `2.2.1`). Offene Anforderungen und Restprüfungen stehen beim zugehörigen Punkt oder unter einer stabilen Unter-ID. Fertige Umsetzungen werden im selben Änderungspaket abgehakt und mit ihrer Urheberschaft ins [Archiv](ROADMAP_done.md) verschoben.

## Vorschläge von Konsuul

### Stage 1 · Gegner und Basar

#### 1.6

- [ ] **Gegner-Spawns pro Run mischen.** Seit 1.1.26 werden Standardtypen und Einstiegsspuren ausgelost. Einführung und Basar mischen ihre Wellen, und die Rollenwelle kann gespiegelt einfliegen. Der gezielte Spawn-Test prüft unterschiedliche Folgen mit festen Zufallsseeds sowie Freischaltung, Wellenstärke und Basar-Manöver. Bestätigung in der GitHub-Pipeline steht aus.

##### 1.2.1

- [ ] **Lesbarkeit der Eskortenbänder.** Der vorhandene Flugprofiltest bestätigt, dass die Bänder nach den jeweiligen Abschüssen verschwinden und die Eskorte ohne Texteinblendung gezeichnet wird. Ob die Rolle der Eskorte ohne Erklärung erkennbar ist, bleibt offen.

##### 1.3.1

- [ ] **Kamerafahrt im verkleinerten Flugraum.** Konsuul bestätigte das Mitscrollen im älteren Stand. Kamera und Fluggrenzen verwenden im aktuellen Code dasselbe Geländeprofil. Für die neue Ausdehnung und den sichtbaren Übergang aus festen Arenen fehlt eine direkte vorhandene Prüfung.

##### 1.4.1

- [ ] **Höhlengabel im laufenden Run.** Der vorhandene Begegnungstest mit `--permute` hat Most, Siegelbelohnung und die Sperre der Siegel nach der oberen Wahl bestätigt. Die Kollision hält die gewählte Spur im Code fest. Lesbarkeit, später und mittiger Einflug sowie die Spurbindung im regulären Spielfluss bleiben offen.

#### 1.5

- [ ] **Wiederkehrende verpflichtende Präzisionsflüge.** Seit 1.1.14 beginnt die erste 30-sekündige Passage bei 1:34 Hauptspielzeit. Nach je drei weiteren Hauptspielminuten wird der nächste Flug fällig. Laufende Sonderbegegnungen haben Vorrang. Hafenslalom, gestufter Steigflug, Sturzflug mit Abfangen und tiefe sowie hohe Etagen wechseln sich ab. Die freie Spur ist zwischen Ein- und Ausflug 140 px hoch. Zeichnung und Kollision verwenden dasselbe Profil. Die Hauptrunde setzt mit ihren Begegnungen und Funden fort. Ein direkter vorhandener Test für die Wiederkehr, Manöver, Wandkontakt und Rückkehr fehlt. Die Abnahme bleibt offen.

### Stage 2 · Pferteranch

Stage 1 bleibt als manueller Pfert-Run spielbar. Stage 2 baut darauf auf: **Eier finden → ausbrüten → Pfohlen aufziehen → Berufe meistern → Fame sammeln**. Die folgende Reihenfolge ist verbindlich für die Umsetzung.

##### 2.1.1

- [ ] **Aktuellen Ranch-Zugang prüfen.** Der aktuelle Quellstand öffnet die Ranch aus dem Hauptmenü und lädt den versionierten Speicher. `node tests/test-ranch-yard.cjs` prüft Menü, geladenen Tierbestand und Auswahl. Die Abnahme in der GitHub-Pipeline steht aus.
- [ ] **Lebendigen Pferdehof abnehmen.** Seit 1.1.24 zeigt die Ranch eine ovale Weide mit animierten Pfohlen, wackelnden Eiern in der Brutkoppel, Heuballen, Unterstand und wechselndem Wetter. Eier und Pfohlen lassen sich im Hof oder über die Bestandsliste öffnen. `node tests/test-ranch-yard.cjs` prüft die Hofzustände und die Tierauswahl. Pipeline- und visuelle Abnahme stehen aus.

##### 2.2.2

- [ ] **Eierfund, Brut und Schlupf abnehmen.** Seit 1.1.28 kann pro regulärem Run ein seltener Gegner in den ersten 15 Minuten ein Ei tragen. Pixelschein, ortsfester Fund und HUD-Piktogramm begleiten die Aufnahme. Ab Fund zählen je Ei 20 Minuten Flugzeit und 5.000.000 Punkte. Zwei Balken zeigen den Fortschritt. Ein animierter Riss zeigt Schlupfbereitschaft an. Der dritte Klick lässt das Pfohlen schlüpfen. `node tests/test-ranch-yard.cjs` prüft Fund, Speicherung über mehrere Runs, Migration, Balken, Risseffekt und Schlupf. Pipeline und visuelle Abnahme stehen aus.

##### 2.3.1

- [ ] **Expeditionen direkt am Pfohlen starten.** In der Tieransicht ein Ziel wählen, Reisezeit und erwartete Beute sehen und den Auftrag starten. Den Status und die Rückkehr am Hof ablesen und die Beute dort abholen. Die bisherigen Ausfahrten zu Weinberg und Dorfmarkt wurden in 1.1.25 entfernt.
- [ ] **Pfohlen als Kampfunterstützung anheuern.** Am Hof ein verfügbares Pfohlen für den nächsten Abenteuerlauf auswählen. Rolle, Einsatzdauer, Auswirkungen auf die Balance und Überschneidung mit laufenden Expeditionen festlegen. Die Unterstützung im Flug sichtbar machen und ihre Wirkung im normalen Abenteuer prüfen.

##### 2.4.1

- [ ] **Berufe praktisch prüfen.** Training, Berufswahl und Skillränge haben Regeln im aktuellen Ranch-Code. Eine Quelle für neue Wein- und Käsevorräte festlegen. Training mit gespeicherten Vorräten ist lokal getestet, die Abnahme des Zusammenspiels steht aus.

#### 2.5

- [ ] **Fame und Stage-3-Schwelle.** Mit mehr Pfohlen und aufgebauter Ranch Fame gewinnen. Ab einer Fame-Schwelle öffnet sich Stage 3; deren Inhalte bleiben geheim. Der konkrete Vorschlag für die Schwelle steht unten bei den Dot-Systementwürfen. Fame, einmalige Gutschriften und Schwellenanzeige bestehen. Seit 1.1.13 ist der Zugang in der Ranch bei erfüllter Schwelle per Enter oder Controller-Bestätigung zu öffnen. Von dort geht es zurück zur Ranch. Der spielbare Teil von Stage 3 steht aus. Eine direkte vorhandene automatisierte Prüfung für Fame und Zugang fehlt.

##### 2.6.1

- [ ] **Zusammenspiel und Ranch-Balance prüfen.** Sichtbarkeit und Erreichbarkeit des Funds innerhalb der ersten 15 Minuten sowie die erforderliche Zahl typischer Runs für 5.000.000 Brutpunkte prüfen. Der Fortschritt soll ohne seltenes Pflichtei funktionieren. Anschließend Berufswahl und den Weg zur Fame-Schwelle prüfen.

## Vorschläge vom Dot

### Stage 1 · Entwurf zur Präzisionspassage

##### 1.5.1

- [ ] **Bosporus-Hafenschleuse.** Ein Vorschlag für 1.5 ist eine osmanische Hafenschleuse mit früh erkennbaren, wechselnden Kurven und fairen Übergängen. Ufer, Anlegerelemente und Mauern folgen dem verbindlichen 16-Bit-Stil und zeigen den tatsächlichen Flugkorridor. Es bleiben die vorhandenen Tasten.

### Stage 2 · Systementwürfe zur Pferteranch

- **Level und Skills:** Stufen 1–10, steigender EP-Bedarf und ein Skillpunkt pro Stufe; Berufswahl ab Stufe 3. Käse bezahlt Training und gibt EP, Wein schaltet ausgewählte Skillränge frei. Seltenheit gibt Startneigungen, sperrt Berufe aber nicht.
- **Berufe:** Voltigierhengst erleichtert Ausweichen und schnelle Ausfahrten; Bauarbeiterhengst erhöht Tragkraft und öffnet Hindernis-Abkürzungen; Bauerhengst verbessert verlässliche Käse-Ausbeute; Currywurststandhengst macht Vorräte zu Proviant für die nächste Ausfahrt. Je ein Einstiegsskill und ein späterer Spezialeffekt.
- **Fame:** +3 pro geschlüpftem Pfohlen und +24 je Pfohlen beim Berufsmeilenstein. Bereits gespeicherte Ausfahrt-Erfolge bleiben erhalten. Stage-3-Schwelle als Testwert: 100 Fame, drei ausgebildete Pfohlen, mindestens zwei Berufe. Fortschritt zeigen, Stage 3 selbst geheim lassen.

### P1 · Schwierigkeit und Lesbarkeit

#### 3.1

- [ ] **Boss-Balancing mit drei Builds prüfen.** Sultan und Pascha jeweils mit frischem, typischem und starkem Build unter vergleichbaren Bedingungen testen. Zeit bis zum Sieg, verlorene Herzen und ausgespielte Angriffsmuster erfassen. In 1.1.4 ergeben fünf Ränge Käsereifung allein rund 2,93× statt 1,76× Schaden; ob dadurch ganze Bossphasen entfallen, ist noch nicht im Spiel belegt. Falls das regelmäßig passiert, zuerst Ausreißer oder gezielte Angriffsmuster anpassen. Wertvolle Power-ups erhalten; Gegnerleben nicht pauschal erhöhen. Reproduzierbarer Vergleich und gezielte Sultan-Anpassung sind in der Architektur dokumentiert.

#### 3.2

- [ ] **Basar und Großwesir lesbarer inszenieren.** Einen 20-Sekunden-Vergleich mit Einflug, sichtbarem Ausholen und Armbruch bauen. Die Flugbahn bleibt kontrastarm, der gebrochene Arm am Boss sichtbar. Beim Laser einen schmalen hellen Kern mit transparenter Außenkante erproben. Ziel: Gefahr und Trefferfortschritt bleiben ohne Ton und bei halber Fenstergröße erkennbar. Einflug, Ausholen und Armbruch in drei stummen Chromium-Szenen bei halber Größe geprüft.

##### 3.2.2

- [ ] **Sichtbarkeit des zerstörten Großwesir-Segments prüfen.** Das stehenbleibende, abgedunkelte Segment ist im Kampf noch visuell zu prüfen.

##### 3.3.2

- [ ] **Basar-Schildmanöver prüfen.** Für beide Varianten fehlen der direkte Nachweis des Manövers und die Lesbarkeitsprüfung im Kampf.

#### 3.4

- [ ] **Basar-Eskorte mit EP statt nur Punkten belohnen.** Vorschlag: Wer erst beide Bannerverbindungen löst und danach den Anführer besiegt, erhält zusätzlich drei normale EP-Orbs direkt am Anführer. Die sichtbare Reihenfolge zahlt sich so in derselben Runde aus. Der Anführer bleibt jederzeit treffbar, und ein gleichzeitiger Käserausch-Abschuss zählt nicht als vollständige Reihenfolge. Kleine Änderung am bestehenden Eskortenbonus; keine Eingabe oder Spielfeldbeschriftung ergänzen. [Aktueller Bonus](https://github.com/konsuul/HorsemanGazi/blob/11c353a4a74c15a5143f00403828953a91e38b31/Pfert/game.js#L1381-L1397).

#### 3.5

- [ ] **Pfert bei reduzierter Bewegung sichtbar halten.** Vorschlag: Ist die Systemeinstellung für reduzierte Bewegung aktiv, die Figur nach einem Treffer nicht mehr ausblenden. Stattdessen zeigt eine ruhige Kontur an, wie lange der Schutz aktiv ist. Trefferpfeil, Kollisionsregeln und normale Animation bleiben unverändert. Kleine Darstellungsänderung ohne zusätzliche Eingabe oder Spielfeldtext. [Aktueller Blinkeffekt](https://github.com/konsuul/HorsemanGazi/blob/11c353a4a74c15a5143f00403828953a91e38b31/Pfert/art.js#L1230-L1257).

##### 3.6.1

- [ ] **Neue HP-Kurve im vollständigen Run prüfen.** Die gezielten Spiel- und Bossprüfungen liefen lokal. Die Auswirkung der HP-Kurve auf die Schwierigkeitsentwicklung über einen vollständigen Run ist offen.

##### 3.6.2

- [ ] **Schadensspitzen bei kombinierten Schusskarten senken.** In 1.1.16 erzeugen die Zusatzschüsse aus Doppelter Käse, Streuflug und Echo-Karten keine eigenen Splitter mehr. Im festen Drei-Ziele-Profil sank der Schaden von 18,0 auf 14,4 pro Sekunde. Die lokalen Regressionstests für Standardschüsse, Lichtlanze und Wein-Sonderangriffe sind bestanden. GitHub-Prüfung und Spielgefühl im Browser stehen aus.

### P2 · Übung und Wiederspielwert

#### 4.1

Großwesir-Training · Auf Wunsch in 1.1.7 entfernt.

#### 4.2

- [ ] **Bestlauf pro Basisskill in der Rundenauswertung.** Neben der bestehenden gemeinsamen Punktetafel anzeigen, wie viel länger der aktuelle Lauf gegenüber der bisherigen Bestzeit desselben Basisskills war. Arcade und Zugabe getrennt vergleichen; ältere Einträge ohne Basisskill nicht falsch zuordnen. Speicherung, Trennung und alte Einträge lokal geprüft.

#### 4.3

Sternenpost-Kurierlauf · Auf Wunsch in 1.1.7 entfernt.
