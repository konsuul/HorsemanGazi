# Pfert – Roadmap

Die Einträge nennen die Urheberschaft. Vorschläge sind keine Zusage zur Umsetzung.

Jeder Punkt hat eine feste ID direkt über seinem Eintrag. IDs beim Ergänzen, Verschieben oder Erledigen nicht neu vergeben. Unterpunkte nutzen die Eltern-ID mit eigener Endnummer (z. B. `2.2.1`). Offene Anforderungen und Restprüfungen stehen beim zugehörigen Punkt oder unter einer stabilen Unter-ID. Fertige Umsetzungen werden im selben Änderungspaket abgehakt und mit ihrer Urheberschaft ins [Archiv](ROADMAP_done.md) verschoben.

## Pfert 2.0 – Der Zorn des Bosporus

**Releaseplanung von Konsuul und Codex auf Basis von 1.6.0.** Konsuul hat neue Effekte für alle 15 Weine, verpflichtende Weinprüfungen, die Hafenschleuse und neue Schlussphasen für alle sieben Hauptbosse festgelegt. Multiplayer bleibt vollständig außerhalb des Releases. Die zwei Ruhrpott-Bosse behalten ihre Phasen.

Der 16-Bit-Stil bleibt erhalten. Spezialeffekte dürfen ihn lokal durchbrechen. Keine neuen Kamerafahrten, Erschütterungen oder flächigen Leuchteffekte. Bestehende Spielstände, Ranch, Talente, Pfohlen, Tastatur- und Controllersteuerung bleiben erhalten.

Arbeitstitel, konkrete Muster, Zeiten, Belohnungen, Sound und Aufwand sind Entwürfe von Codex zur Spielabnahme. Die IDs mit Präfix R20 kennzeichnen Aufgaben, keine Patchversionen.

**Lokaler Stand 2.0.0 auf docs/pfert-2-0-roadmap.** M1–M5 sind im Entwicklungsbranch implementiert. Für M6 bestanden die gezielten Node-Tests einschließlich test-pfert2, Boss-Team und Langlauf. Drei von vier Simulationen erreichten die letzte Zugabe. Der Dreierlauf mit Startwert 291 endete nach 960 Sekunden. Der lokale Chromium-Zeichentest mit allen 30 Angriffen und Käserausch ergab über 90 Bilder im Mittel rund 12,0 / 13,9 / 16,7 ms je Grafikstufe. Das ist keine garantierte Bildrate im Spiel. Das entpackte ZIP bestand den Start-, Pause- und Fortsetzungstest mit lokal bereitgestellten Dateien. GitHub-Prüfung, persönliche Grafikabnahme und Veröffentlichung bleiben offen. Die Einträge bleiben bis zur Bestätigung offen.

### M1 · Grundlage (10 %)

##### R20.01

- [ ] Bildrate, Gegnerdichte und Schadensentwicklung erfassen. Referenzaufnahmen aller Weine und Bosse sichern und offene Abnahmen aus 1.6.0 berücksichtigen.

##### R20.02

- [ ] Gemeinsame Canvas-Effektverwaltung für wiederverwendbare Partikel, Sprites, Flugspuren, Druckwellen und lokale Verzerrungen aufbauen. Effektanzahl begrenzen und Darstellung von Trefferlogik trennen. Klassisch nutzt reine Pixelgrafik, Verbessert als Standard ergänzt lokale Lichtakzente und moderne Animationen, Spektakulär erhöht die Partikeldichte. Reduzierte Bewegung respektieren. Zuerst Cabernet, Burgunder und Malbec gemeinsam beurteilen und danach den Termin schätzen.

### M2 · Weinmagie (30 %)

##### R20.03

- [ ] Für alle 30 Varianten Abschuss, Flug, Treffer und Nachwirkung ausarbeiten. Schaden zunächst unverändert lassen. Form und Bewegung müssen die Angriffe auch ohne Farbe unterscheiden.

| Wein | Automatischer Angriff | Sonderangriff |
|---|---|---|
| Rotwein | Rotierende Glutkerne mit Funken | Feuerkomet mit Explosionsring |
| Weißwein | Kristalliner Dreifachfächer | Fünf sich öffnende Eisklingen |
| Rosé | Suchblüte mit Blütenwirbel und Schild | Drei aufblühende Rosen |
| Portwein | Pulsierender Strahlkern | Breiter Strahl mit gegenläufigen Energiebändern |
| Schaumwein | Zwei Nadeln mit Perlenketten | Durchdringende Nadeln mit platzenden Blasen |
| Riesling | Rotierendes Prisma | Drei Prismen mit regenbogenfarbenen Splittern |
| Merlot | Rotierendes Sägeblatt | Zwei Rückkehrklingen mit Funkenbögen |
| Malbec | Sichtbare Sprünge von Ziel zu Ziel | Zeitlich gestaffelte Blitzkette |
| Muskat | Zwei Monde mit Umlaufspuren | Drei große Monde mit sichtbaren Bahnen |
| Sherry | Rauchender Sprengkörper | Drei Einschläge mit gestaffelten Druckwellen |
| Madeira | Wachsende Schallringe | Breite Wellenfront mit lokaler Verzerrung |
| Eiswein | Zwei Splitter mit Frostspuren | Fünffachfächer mit zerspringenden Eishüllen |
| Cabernet | Rotierender Gravitationstrichter | Schwarzes Loch mit Akkretionsscheibe und eingesogenen Partikeln |
| Tokaj | Gerade Gewitterlanze | Breiter Gewitterstrahl mit Seitenarmen |
| Burgunder | Fliegender Feuerphönix | Drei versetzte Phönixe mit Federschweifen |

##### R20.04

- [ ] Treffer durch Glut und verkohlende Pixel, wachsende Frostkristalle, elektrische Konturen oder Risse mit Gesteinsstaub kennzeichnen. Bestehende Elementkombinationen erhalten eigene Reaktionen.

##### R20.05

- [ ] Käserausch mit goldener Rune, kreisendem Käse, goldenen Projektilvarianten, sichtbarer Restdauer und abschließendem Käseausbruch inszenieren. Warnungen und feindliche Geschosse bleiben auch mit drei Pfohlen erkennbar.

### M3 · Spielwelt und Klang (10 %)

##### R20.06

- [ ] Wasserreflexionen, Schiffe, Möwen, Rauch, Fahnen und Wolken in Pixeloptik animieren. Morgen-, Abend- und Nachtpaletten sowie regionale Details für Bosporus, Basar und Ruhrgebiet ergänzen.

##### R20.07

- [ ] Flug, Ausweichen, Treffer und Weinaufnahme des Pferts animieren. Pfohlen eigene Bewegungen geben und bei Bossen Schäden und Niederlagen individuell darstellen.

##### R20.08

- [ ] Klangbilder für alle 15 Weine erproben und Klangwiederholungen bei hoher Feuerrate begrenzen.

### M4 · Verpflichtende Herausforderungen (20 %)

##### R20.09

- [ ] Der Sommelier demonstriert vor dem Sultan, dem Dschinn und dem Großmeister jeweils eine Prüfung. Den benötigten Wein automatisch bereitstellen, laufende Weinzeiten pausieren und anschließend wiederherstellen. Keine Überschneidung mit Bossen oder Präzisionsflügen. Erfolg bringt Bonus-EP und einen Wein, Scheitern kostet ein Herz. Mit verbleibenden Herzen geht der Flug weiter.

| Prüfung | Zeit | Ziel |
|---|---:|---|
| Die Verkostung | 20 s | Mit Malbec drei markierte Zielgruppen durch Blitzketten treffen |
| Die Dekantierung | 25 s | Mit Cabernet Gegnergruppen in markierten Bereichen zusammenführen |
| Der letzte Jahrgang | 30 s | Mit Burgunder bewegliche Ziele treffen und Hindernissen ausweichen |

##### R20.10

- [ ] Die Bosporus-Hafenschleuse aus 1.5.1 nach dem Sultan als Pflichtpassage von rund 35 Sekunden einplanen. Von der breiten Einfahrt über wechselnde Tore und pendelnde Lasten in enge Kurven führen. Die Ausfahrt kombiniert die Muster. Bewegungen früh ankündigen, Mauern exakt an Kollisionsflächen ausrichten und die gesamte Route ohne Talente bei normalem Tempo fehlerfrei durchfliegbar machen.

### M5 · Sieben Bossfinale (20 %)

##### R20.11

- [ ] Bestehende Phasen bei 72 und 34 % erhalten. Bei 15 % Restenergie eine zusätzliche Schlussphase mit eigener Übergangsanimation, Klangvariation und mindestens einem vollständigen Muster auslösen. Phasensprünge verhindern, Gefahren vorwarnen und sichere Wege offenhalten. Keine pauschale Erhöhung der Lebenspunkte.

| Boss | Finale | Bewegungsaufgabe |
|---|---|---|
| Großwesir der Teppiche | Der letzte Teppich | Wandernde Lücken in versetzten Teppichwänden verfolgen |
| Sultan der Kaffeekessel | Espresso Inferno | Zwischen Dampfsäulen und überkochenden Kesseln wechseln |
| Dschinn der Gewürzmühle | Der Gewürzsturm | Sichere Bereiche zwischen kreisenden Wolken finden |
| Großmeister der Basarkarawane | Alles muss raus! | Fallenden Waren und kreuzenden Karawanen ausweichen |
| Pascha der Sucuk | Die letzte Wurst | Angekündigte Richtungswechsel rotierender Sucuk-Ketten lesen |
| Prisma-Observatorium | Spektraler Kollaps | Durch Lücken rotierender Prismenstrahlen fliegen |
| Gezeitenwerft | Die letzte Flut | Zwischen Wasserstand und Schleusentoren manövrieren |

### M6 · Abnahme und Veröffentlichung (10 %)

##### R20.12

- [ ] Bei 960 × 540 auf gemeinsam festgelegter Referenzhardware 60 FPS anstreben. Alle 30 Angriffe vergleichen und maximale Effektdichte mit Käserausch testen. Sichtbarkeit, reduzierte Bewegung und alle Qualitätsstufen prüfen.
- [ ] Automatisierte Tests ergänzen. Prüfungen und Hafenschleuse mit null bis drei Pfohlen, Bossfinale mit schwachen, typischen und starken Builds testen. Ganze Läufe samt Zugabe, ältere Spielstände, Tastatur, Controller und Offline-ZIP abnehmen.

##### R20.13

- [ ] Getrennt von main entwickeln. Alpha 1 zeigt die drei Referenzweine, Alpha 2 alle Weine und Käserausch, Alpha 3 die Spielwelt und Pflichtpassagen, Alpha 4 alle Bossfinale. In der Beta die Balance abstimmen. Im Release Candidate nur Fehler beheben und abnehmen. Anschließend über den [bestehenden Workflow](DEPLOYMENT.md) veröffentlichen und die Live-Version prüfen.

Neue Weinsorten, zusätzliche Ranch-Berufe, Ruhrpott-Finale, eigener Endlos-Prüfungsmodus, tägliche Herausforderungen und weitere Welten bleiben spätere Optionen.

## Abgleich für Version 1.6.0

| Bereich | Stand im Repository | Offene Abnahme |
| --- | --- | --- |
| Hauptflug | Gemischte Wellen, Basar, Höhlengabel, vier Präzisionsrouten, sieben Hauptbosse und zwei Ruhrpott-Abstecher sind spielbar. Die neun Bosse haben eigene Arenaangriffe und zwei feste Lebensschwellen für die Phasenwechsel. | Lesbarkeit und Schwierigkeitsgefühl im Browser, offene Einzelprüfungen unten. |
| Ranch | Einmaliger Eifund im Run, gespeicherte Brut, Aufzucht, Berufe, Expeditionen und Fame-Zugang sind vorhanden. | Typischer Aufwand bis zum Schlupf und bis zur Fame-Schwelle. Der spielbare Inhalt hinter dem Stage-3-Zugang bleibt offen. |
| Pfohlen | Null bis drei Begleiter, eigene Talente, vier erbliche Schusstypen sowie 14 Einzel- und Duokarten sind angebunden. | Grafische Abnahme und Laufbalance mit unterschiedlichen Aufstellungen. |
| Wertung | Arcade und Zugabe haben getrennte Bestzeiten je Basisskill. | GitHub-Abnahme der vorhandenen Wertungstests. |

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

- [ ] **Wiederkehrende verpflichtende Präzisionsflüge.** Die erste 30-sekündige Passage beginnt bei 1:34 Hauptspielzeit. Nach je drei weiteren Hauptspielminuten folgt die nächste freie Gelegenheit. Hafenslalom, gestufter Steigflug, Sturzflug mit Abfangen und tiefe sowie hohe Etagen wechseln sich ab. Zeichnung und Kollision verwenden dasselbe Profil mit 140 px freier Spur. Seit 1.5.0 füllt eine berührungsfreie Passage ein Herz auf. `test-game.cjs` prüft die angehaltenen Uhren und die Rückkehr. Das Langlaufprofil erfasst wiederholte Passagen im regulären Spiel. Visuelle Abnahme ausstehend.

### Stage 2 · Pferteranch

Stage 1 bleibt als manueller Pfert-Run spielbar. Stage 2 baut darauf auf: **Eier finden → ausbrüten → Pfohlen aufziehen → Berufe meistern → Fame sammeln**. Die folgende Reihenfolge ist verbindlich für die Umsetzung. Das [ausgearbeitete Pfohlen-Konzept](PFOHLEN-KONZEPT.md) beschreibt Ranch, Talentbaum, Begleiter und Run-Karten als eigenständige Erweiterung für das Solospiel.

##### 2.1.1

- [ ] **Aktuellen Ranch-Zugang prüfen.** Der aktuelle Quellstand öffnet die Ranch aus dem Hauptmenü und lädt den versionierten Speicher. `node tests/test-ranch-yard.cjs` prüft Menü, geladenen Tierbestand und Auswahl. Die Abnahme in der GitHub-Pipeline steht aus.
- [ ] **Lebendigen Pferdehof abnehmen.** Seit 1.1.24 zeigt die Ranch eine ovale Weide mit animierten Pfohlen, wackelnden Eiern in der Brutkoppel, Heuballen, Unterstand und wechselndem Wetter. Eier und Pfohlen lassen sich im Hof oder über die Bestandsliste öffnen. `node tests/test-ranch-yard.cjs` prüft die Hofzustände und die Tierauswahl. Pipeline- und visuelle Abnahme stehen aus.

##### 2.2.2

- [ ] **Eierfund, Brut und Schlupf abnehmen.** Seit 1.1.28 kann pro regulärem Run ein seltener Gegner in den ersten 15 Minuten ein Ei tragen. Pixelschein, ortsfester Fund und HUD-Piktogramm begleiten die Aufnahme. Ab Fund zählen je Ei 20 Minuten Flugzeit und 5.000.000 Punkte. Zwei Balken zeigen den Fortschritt. Ein animierter Riss zeigt Schlupfbereitschaft an. Der dritte Klick lässt das Pfohlen schlüpfen. `node tests/test-ranch-yard.cjs` prüft Fund, Speicherung über mehrere Runs, Migration, Balken, Risseffekt und Schlupf. Pipeline und visuelle Abnahme stehen aus.

##### 2.3.1

- [ ] **Expeditionen direkt am Pfohlen starten.** In der Tieransicht ein Ziel wählen, Reisezeit und erwartete Beute sehen und den Auftrag starten. Den Status und die Rückkehr am Hof ablesen und die Beute dort abholen. Die bisherigen Ausfahrten zu Weinberg und Dorfmarkt wurden in 1.1.25 entfernt. Im lokalen 1.3.0-Stand sind Käseplateau und Rebterrassen mit aktiver Flugzeit, Berufsboni und einmaliger Abholung umgesetzt. Startwerte siehe [Pfohlen-Konzept](PFOHLEN-KONZEPT.md#2-expedition-aufzucht-und-fame). GitHub-Abnahme ausstehend.

##### 2.3.2

- [ ] **Pfohlen auf Abenteuer mitnehmen.** Vor dem Start in der Ranch null bis drei geschlüpfte Pfohlen für den nächsten Run auswählen. Die Begleiter fliegen unzerstörbar in Formation und schießen selbstständig. Ihr Schuss übernimmt Fellfarbe und Muster, verursacht je Treffer rund 10 % des normalen Pfert-Haupttreffers und nutzt ein eigenes Budget. Pfert sammelt die gemeinsame Run-EP. Eigene Begleiterkarten und Duokarten gelten für diesen Run. Aufträge auf der Ranch und Mitflug schließen sich aus. Die [Aufstellung und ihre Zuschläge](#2323) sind in 1.5.0 neu abgestimmt. GitHub-Abnahme ausstehend.

###### 2.3.2.1

- [ ] **Auswahl und Formationsflug ausarbeiten (Dot-Entwurf).** Die Auswahl am Hof gilt für den ganzen Run. Kein Aufladen, Schadennehmen, Sterben oder Abschirmen von Projektilen durch Pfohlen; keine eigene Spielersteuerung. Versetzte Positionen mit sanftem Aufholen, eigener Flugphase und maßvollem Nachlauf bilden eine lockere Gruppe statt starrer Satelliten. In Höhlen und Präzisionspassagen rückt die Formation zusammen und bleibt im sichtbaren freien Korridor; die Spieler-Kollision und die Routenwahl bleiben unverändert. Fellfarbe und geerbte Muster bleiben erkennbar. Kleine 16-Bit-Projektile mit klarer Form und farbigem Kern, ohne Texte auf dem Spielfeld; Warnsignale und Feindgeschosse haben visuell Vorrang. Auswahl und Karten bleiben über Richtung und Bestätigung bedienbar, ohne neue Tasten. Formation, schmale Durchgänge und Angriffstrennung sind im lokalen Stand automatisiert geprüft; visuelle Abnahme ausstehend.

###### 2.3.2.2

- [ ] **Eigene Karten und Synergiekarten an die bestehenden Run-Level binden (Dot-Entwurf).** Der [Kartenkatalog](PFOHLEN-KONZEPT.md#4-karten-im-laufenden-run) umfasst neun Einzelkarten und fünf Duokarten. Ein Level gibt die Wahl aus bis zu drei Angeboten. Mit Begleitung erscheint mindestens eine gültige Pfert-Karte, wenn der Pool sie hergibt. Staffelmarke und Signalduett funktionieren in beiden Trefferreihenfolgen. Käse-Duett wirkt auch auf Bosssegmente, Taktflug auf laufendes Wein-Autofeuer und Doppelte Deckung auf beide Beteiligten. Scharfe Kruste und Flinkes Hufeisen geben je +23 % gegenüber +20 % pro Duo-Partner im passenden Zeitfenster. `test-pfohlen.cjs` prüft Auswahl, Besitzer, Auslösefenster, Elemente und Abklingzeiten. Browser- und GitHub-Abnahme ausstehend.

###### 2.3.2.3

- [ ] **Startbalance für 0 bis 3 Begleiter abnehmen (Dot-Entwurf).** Seit 1.5.0 erhöht jedes Pfohlen Gegnerleben um 4 % und das Budget für geeignete Feindnadeln um 3 %. Drei Begleiter ergeben 112 % Leben und 109 % Geschossbudget. Geschossgrenzen und sichere Spuren gelten weiter. `test-pfohlen.cjs` kontrolliert alle vier Aufstellungen, Segmentleben und das Budget. Das Langlaufprofil vergleicht dieselbe Fluglogik mit und ohne Begleitung. Browser- und GitHub-Abnahme ausstehend.

###### 2.3.2.4

- [ ] **Eigenen Kampftalentbaum je Pfohlen mit bestehenden Punkten ausbauen.** Die gleiche Baumvorlage mit individueller Belegung je Pfohlen: vier Äste (Salve, Präzision, Elemente, Verbund), fünf Knoten pro Ast, fünf Ränge pro Knoten. Ein Rang kostet einen bereits vorhandenen Talentpunkt aus demselben freien Guthaben wie der Pfert-Talentbaum. Das ergibt **100 kaufbare Ränge und maximal 100 Punkte je Pfohlen**, keine zweite Währung und keine Kaufpflicht. Ranch-Berufsskills und temporäre Run-Karten bleiben getrennt. Bestehende Spielstände und Sicherungen weiter lesen; Kauf und Gutschrift der erworbenen Ränge nur gemeinsam speichern. Genaue Knoten, Startwerte und Freischaltregeln stehen im [Pfohlen-Talentbaum](PFOHLEN-KONZEPT.md#3-dauerhafter-pfohlen-talentbaum). Im lokalen Stand umfasst der gezielte Test Kaufgrenzen, gemeinsame Kasse, Rückerstattung und Sicherungen; keine GitHub-Abnahme.

###### 2.3.2.5

- [ ] **Fohlen am Schuss und bei der Kartenwahl erkennen.** Kreis wird zum Perlschuss, Rechteck zum Präzisionsbolzen, Raute zur Rautenspitze und Kreuz zum Kreuzimpuls. Schussfarbe und Kartenakzent kommen aus der Fellpalette. Einzelkarten für ein Pfohlen erscheinen in 88 % der Größe, Duo-Karten nennen Pfert und den betreffenden Begleiter in voller Größe. Automatisierte Form-, Farb- und Menüprüfung in `test-pfohlen.cjs`. Sichtprüfung auf unterschiedlichen Fenstergrößen und GitHub-Abnahme ausstehend.

##### 2.4.1

- [ ] **Berufe praktisch prüfen.** Training, Berufswahl und Skillränge haben Regeln im aktuellen Ranch-Code. Die Expeditionen aus 2.3.1 liefern im lokalen Stand beide Vorräte. Training und Berufsregeln sind lokal getestet; der Fortschritt über typische vollständige Runs bleibt offen.

#### 2.5

- [ ] **Fame und Stage-3-Schwelle.** Mit mehr Pfohlen und aufgebauter Ranch Fame gewinnen. Bei 100 Fame, drei ausgebildeten Pfohlen und zwei Berufen öffnet sich der Zugang, von dem aus der Rückweg zur Ranch möglich ist. `test-pfohlen.cjs` prüft die Schwelle mit alten Spielständen und den Zugang im Ranch-Menü. Der spielbare Inhalt hinter dem Zugang steht aus.

##### 2.6.1

- [ ] **Zusammenspiel und Ranch-Balance prüfen.** Sichtbarkeit und Erreichbarkeit des Funds innerhalb der ersten 15 Minuten sowie die erforderliche Zahl typischer Runs für 5.000.000 Brutpunkte prüfen. Der Fortschritt soll ohne seltenes Pflichtei funktionieren. Die vier Langlaufprofile in 1.5.0 erzielen rund 1,55 bis 2,31 Millionen Gesamtpunkte. Damit verteilen sich die Brutpunkte bei diesem Spielprofil über mehrere Läufe. Der Bedarf ab tatsächlichem Fund, die Berufswahl und der Weg zur Fame-Schwelle bleiben im Browser zu prüfen.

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

- [ ] **Boss-Balancing mit drei Builds prüfen.** Das Profil für 1.6.0 erfasst für Großwesir, Sultan und Pascha Zeit, Herzverluste und Arenaangriffe. Der typische Build mit Ausweichlogik besiegte sie nach 59,9, 61,1 und 64,4 Sekunden. Der starke Build verlor gegen den Großwesir, wenn er auf seiner Spur blieb. GitHub- und Browser-Abnahme ausstehend. [Messwerte und Aufbau](ARCHITEKTUR.md#reproduzierbare-balancemessung)

##### 3.1.1

- [ ] **Bossleiter mit anspruchsvollen Phasen ausbauen (Konsuul).** Der Großwesir setzt den Einstieg mit gemischten Druck- und Glutwellen sowie einem Kernfenster nach den Panzerphasen. Spätere Ränge verschärfen Takt und Ausweichräume. Alle neun Profile, fünf Schadensarten, angekündigte und aktive Zonen, beide Panzerphasen und der Schutz vor Phasensprüngen sind lokal geprüft. Das starke Profil mit drei Pfohlen besiegte alle neun Bosse einzeln. Die vollständigen Dreierläufe endeten früher als die Sololäufe. Praktische Schwierigkeit und GitHub-Abnahme bleiben zu prüfen. [Arenaangriffe und Panzerphasen](ARCHITEKTUR.md#arenaangriffe-und-panzerphasen)

#### 3.2

- [ ] **Basar und Großwesir lesbarer inszenieren.** Einen 20-Sekunden-Vergleich mit Einflug, sichtbarem Ausholen und Armbruch bauen. Die Flugbahn bleibt kontrastarm, der gebrochene Arm am Boss sichtbar. Beim Laser einen schmalen hellen Kern mit transparenter Außenkante erproben. Ziel: Gefahr und Trefferfortschritt bleiben ohne Ton und bei halber Fenstergröße erkennbar. Einflug, Ausholen und Armbruch in drei stummen Chromium-Szenen bei halber Größe geprüft.

##### 3.2.2

- [ ] **Sichtbarkeit des zerstörten Großwesir-Segments prüfen.** Das stehenbleibende, abgedunkelte Segment ist im Kampf noch visuell zu prüfen.

##### 3.3.2

- [ ] **Basar-Schildmanöver prüfen.** Für beide Varianten fehlen der direkte Nachweis des Manövers und die Lesbarkeitsprüfung im Kampf.

#### 3.4

- [ ] **Basar-Eskorte mit EP belohnen.** Seit 1.5.0 hinterlässt der Anführer drei zusätzliche Standard-Orbs und bringt 250 Punkte, wenn beide Bannerwachen vorher besiegt wurden. Der Anführer bleibt jederzeit treffbar. Die Flugprofilprüfung kontrolliert den Bonus für die Reihenfolge und die regulären Orbs bei gemeinsamem Käserausch-Abschuss. GitHub-Abnahme ausstehend.

#### 3.5

- [ ] **Pfert bei reduzierter Bewegung sichtbar halten.** Bei reduzierter Bewegung zeichnet 1.5.0 Pfert durchgehend und zeigt aktiven Trefferschutz mit einer ruhigen Kontur. `test-readability.cjs` prüft die Blinkphase im normalen Modus sowie Figur und Kontur im bewegungsreduzierten Modus. Browser- und GitHub-Abnahme ausstehend.

##### 3.6.1

- [ ] **Schadens- und HP-Kurve für 30–40 Minuten verfeinern (Konsuul).** Hauptspielzeit erhöht den Grundschaden, das Leben regulärer Gegner und die Segmentleben über eigene Kurven. Die Ausrüstung und Run-Karten bleiben wirksam. Die Arcade-Wertung liegt nach dem Pascha. Die Zugabe führt über vier weitere Bosse zur Gezeitenwerft bei 31:00 Hauptspielzeit. Dort sind Wertung und Weiterspielen möglich. Vier lokale Simulationen dauerten einschließlich Präzisionsflügen und Ruhrpott-Abstechern 34:16 bis 39:44. Drei besiegten die Gezeitenwerft. Browser- und GitHub-Abnahme ausstehend. [Messwerte und Aufbau](ARCHITEKTUR.md#reproduzierbare-balancemessung)

##### 3.6.2

- [ ] **Schadensspitzen bei kombinierten Schusskarten senken.** In 1.1.16 erzeugen die Zusatzschüsse aus Doppelter Käse, Streuflug und Echo-Karten keine eigenen Splitter mehr. Im festen Drei-Ziele-Profil sank der Schaden von 18,0 auf 14,4 pro Sekunde. Die lokalen Regressionstests für Standardschüsse, Lichtlanze und Wein-Sonderangriffe sind bestanden. GitHub-Prüfung und Spielgefühl im Browser stehen aus.

### P2 · Übung und Wiederspielwert

#### 4.1

Großwesir-Training · Auf Wunsch in 1.1.7 entfernt.

#### 4.2

- [ ] **Bestlauf pro Basisskill in der Rundenauswertung.** Neben der bestehenden gemeinsamen Punktetafel anzeigen, wie viel länger der aktuelle Lauf gegenüber der bisherigen Bestzeit desselben Basisskills war. Arcade und Zugabe getrennt vergleichen; ältere Einträge ohne Basisskill nicht falsch zuordnen. Speicherung, Trennung und alte Einträge lokal geprüft.

#### 4.3

Sternenpost-Kurierlauf · Auf Wunsch in 1.1.7 entfernt.

## Multiplayer · pausiert

Dieser Bereich bleibt bei allen künftigen Aufträgen pausiert, bis Konsuul ihn ausdrücklich wieder freigibt. Die Pause umfasst auch Koop, ChatGPT Sites und vorbereitende Architektur- oder Hosting-Arbeiten.

### Bosporus-Staffel · Vorschlag von Konsuul

#### 5.1

- [ ] **Vier Personen gemeinsam über die bestehende Spielseite spielen lassen.** Mindestens vier Spieler auf getrennten Geräten sollen eine gemeinsame Online-Runde starten können. Jeder behält die eigenen persistenten Talentpunkte, gekauften Talente und den persönlichen Zeitrest wie im Solospiel. Builds sollen einander ergänzen, ohne Gegner oder Bossmuster belanglos zu machen. Solo und Offline-ZIP bleiben erhalten.

### Umsetzungsvorschläge vom Dot

Der [ältere ChatGPT-Sites-Entwurf](MULTIPLAYER-ARCHITEKTUR.md) ist eine unbestätigte Variante und kein Implementierungsstand. Für GitHub Pages wird ein anderer Transport vorgeschlagen; Anbieter und Infrastruktur sind offen.

##### 5.1.1

- [ ] **Privaten Viererraum und gemeinsamen Spielkern vorbereiten.** GitHub Pages liefert weiterhin HTML, JavaScript und Grafiken aus. Separater Echtzeitdienst mit verschlüsselter WebSocket-Verbindung: Browser senden Eingaben, der Raumserver entscheidet über Treffer, Bewegung, Wellen, Beute und Belohnungen. Einen gemeinsamen, vom Canvas getrennten Simulationskern für Solo und Koop vorsehen. Private Lobby per Einladungslink, persönliche Platzberechtigung, Beitritt vor Start. Nach Verbindungsabbruch kann ein Spieler nur seinen eigenen Platz innerhalb einer kurzen Frist wieder aufnehmen; die Runde hängt nicht am Browser des Einladenden. Keine Kontopflicht, keine öffentlichen Ranglisten, kein Hostingentscheid.

##### 5.1.2

- [ ] **Persönliche Talente, Zeitreste und Gutschriften trennen.** Auf derselben Spieladresse und im selben Browserprofil nutzen Solo und Koop denselben eigenen Spielstand. Dieselbe Regel wie solo: ein Punkt je 600 Sekunden eigener aktiver Flugzeit sowie ein Punkt pro Boss-Sieg für lebend Beteiligte, nicht nur für den letzten Treffer. Kein Fortschritt für Zuschauen, Pausen, Kartenwahl oder Abwesenheit. Persönliche Gutschrift und Vermerk über ihre Einlösung zusammen speichern; Wiederholung, Wiederverbindung und parallele Tabs dürfen keine doppelte Verbuchung oder gegenseitiges Überschreiben erlauben. Keine gemeinsame Punktebank und kein Export eines Mitspielerstands. Bestehende Sicherungen kompatibel halten; kein automatischer Abgleich mit Offline-ZIP oder anderen Browsern. Lokal editierbare Spielstände gelten nicht als Nachweis für eine manipulationssichere Rangliste.

##### 5.1.3

- [ ] **Ersten spielbaren Abschnitt bis zum Großwesir ausarbeiten.** Ein Orb füllt den gemeinsamen Run-EP-Balken einmal; danach eigene Kartenwahl, Herzen und Waffen. Keine Kollision, kein Friendly Fire zwischen Pferts, keine Pflichtrollen oder zusätzlichen Eingaben. Pferts per Silhouette und Farbakzent erkennbar halten, ohne Namensschilder im Spielfeld. Frost und Feuer verschiedener Builds können einen begrenzten Thermischen Schock vorbereiten. Beim Großwesir hält ein Flächen-Build Eskorten unter Druck, während ein Präzisions-Build das gewählte Segment angreift. Gegnerdruck vor allem über erkennbare Angriffswinkel und Wellen, nicht bloß über Lebenspunkte; der Verlust eines Mitspielers senkt die Werte eines laufenden Bosses nicht. Vor weiterer Ausweitung nachweisen: Vier Geräte über getrennte Internetanschlüsse, gleicher Weltzustand, Rückkehr in den eigenen Platz, getrennte Gutschriften und lesbare Bossphasen bei frischen, gemischten und starken Builds. Danach erst den restlichen Koop-Run planen. Ranch und Pfohlen sind nicht Teil dieses Multiplayer-Umfangs.
