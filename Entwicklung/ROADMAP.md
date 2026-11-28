# Pfert – Roadmap

Die Einträge nennen die Urheberschaft. Vorschläge sind keine Zusage zur Umsetzung.

Jeder Punkt hat eine feste ID direkt über seinem Eintrag. IDs beim Ergänzen, Verschieben oder Erledigen nicht neu vergeben. Unterpunkte nutzen die Eltern-ID mit eigener Endnummer (z. B. `2.2.1`). Offene Anforderungen und Restprüfungen stehen beim zugehörigen Punkt oder unter einer stabilen Unter-ID. Fertige Umsetzungen werden im selben Änderungspaket abgehakt und mit ihrer Urheberschaft ins [Archiv](ROADMAP_done.md) verschoben.

## Vorschläge von Konsuul

### Stage 1 · Gegner und Basar

##### 1.2.1

- [ ] **Lesbarkeit der Eskortenbänder.** Prüfen, ob die Eskorte ohne Erklärung erkennbar ist.

##### 1.3.1

- [ ] **Kamerafahrt im verkleinerten Flugraum.** Konsuul bestätigte das Mitscrollen im älteren Stand. Die neue Ausdehnung und der sichtbare Übergang aus festen Arenen bleiben zu prüfen.

##### 1.4.1

- [ ] **Höhlengabel im laufenden Run.** Die bestehende Begegnungsprüfung deckt Most und Siegelbelohnung ab. Lesbarkeit, späten und mittigen Einflug sowie die Sperre gegen Spurwechsel im regulären Spielfluss prüfen.

#### 1.5

- [ ] **Verpflichtende Präzisionspassage.** Ein rund 30 Sekunden langer Abschnitt soll ohne Gegner und Beute auskommen. Die freie Spur soll ungefähr drei Pfert-Höhen breit sein und mit der vorhandenen Steuerung durchflogen werden.

### Stage 2 · Pferteranch

Stage 1 bleibt als manueller Pfert-Run spielbar. Stage 2 baut darauf auf: **Eier finden → Pfohlen aufziehen → Anatolien-Missionen → Berufe meistern → Fame sammeln**. Die folgende Reihenfolge ist verbindlich für die Umsetzung. Zahlen außerhalb der Brutzeiten sind Startwerte für Spieltests.

##### 2.1.1

- [ ] **Aktuellen Ranch-Zugang prüfen.** Der ältere Ranch-Test deckt nur Teile des Saves ab. Menü und Speicherübergänge des aktuellen Stands prüfen.

##### 2.2.2

- [ ] **Brut und Varianten im laufenden Spiel.** Aktive Brut über mehrere Runs sowie die heutige Darstellung der Eier und Pfohlen prüfen.

##### 2.3.1

- [ ] **Ausgesandtes Pfert prüfen.** Automatische Ausfahrt ohne Pfohlen, Neuladen und Abholung prüfen. In der bestehenden Prüfsuite fehlt eine direkte Ranch-Missionsprüfung.

##### 2.4.1

- [ ] **Berufe praktisch prüfen.** Training, Berufswahl und Skillpfade im aktuellen Stand prüfen.

#### 2.5

- [ ] **Fame und Stage-3-Schwelle.** Mit mehr Pfohlen und aufgebauter Ranch Fame gewinnen. Ab einer Fame-Schwelle öffnet sich Stage 3; deren Inhalte bleiben geheim. Der konkrete Vorschlag für die Schwelle steht unten bei den Dot-Systementwürfen. Fame, einmalige Gutschriften und die Anzeige der erreichten Schwelle sind implementiert. Ein spielbarer Einstieg in Stage 3 steht aus. Eine passende vorhandene automatisierte Fame-Prüfung fehlt.

##### 2.6.1

- [ ] **Zusammenspiel und Ranch-Balance prüfen.** Regulären Lauf ab Minute 30, Drop-Verteilung, aktive Brut über mehrere Runs, beide Missionswege, Berufswahl und den Weg zur Fame-Schwelle prüfen. Der Fortschritt soll ohne seltenes Pflichtei funktionieren und Handflüge sollen fordernd bleiben. Die neue Kurve wurde noch nicht praktisch abgenommen.

## Vorschläge vom Dot

### Stage 1 · Entwurf zur Präzisionspassage

##### 1.5.1

- [ ] **Bosporus-Hafenschleuse.** Ein Vorschlag für 1.5 ist eine osmanische Hafenschleuse mit früh erkennbaren, wechselnden Kurven und fairen Übergängen. Ufer, Anlegerelemente und Mauern folgen dem verbindlichen 16-Bit-Stil und zeigen den tatsächlichen Flugkorridor. Es bleiben die vorhandenen Tasten.

### Stage 2 · Systementwürfe zur Pferteranch

- **Missionen:** Als erste Ziele einen Weinberg (Wein) und einen Dorfmarkt (Käse) nutzen. Zum Start eine Ausfahrt pro Ranch. Pfert und Pfohlen können ausgesandt werden. Ausgesandte Pfohlen können währenddessen nicht trainieren. Handspiel bietet Kontrolle und einen Leistungsbonus; Aussenden liefert verlässliche Grundbeute.
- **Level und Skills:** Stufen 1–10, steigender EP-Bedarf und ein Skillpunkt pro Stufe; Berufswahl ab Stufe 3. Käse bezahlt Training und gibt EP, Wein schaltet ausgewählte Skillränge frei. Seltenheit gibt Startneigungen, sperrt Berufe aber nicht.
- **Berufe:** Voltigierhengst erleichtert Ausweichen und schnelle Ausfahrten; Bauarbeiterhengst erhöht Tragkraft und öffnet Hindernis-Abkürzungen; Bauerhengst verbessert verlässliche Käse-Ausbeute; Currywurststandhengst macht Vorräte zu Proviant für die nächste Ausfahrt. Je ein Einstiegsskill und ein späterer Spezialeffekt.
- **Fame:** Aktuelle Werte: +3 pro geschlüpftem Pfohlen, +24 je Pfohlen beim Berufsmeilenstein und +10 pro erstmals im Handflug gemeistertem Missionsziel. Keine Gutschrift für wiederholte gleiche Meilensteine. Stage-3-Schwelle als Testwert: 100 Fame, drei ausgebildete Pfohlen, mindestens zwei Berufe. Fortschritt zeigen, Stage 3 selbst geheim lassen.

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

### P2 · Übung und Wiederspielwert

#### 4.1

Großwesir-Training · Auf Wunsch in 1.1.7 entfernt.

#### 4.2

- [ ] **Bestlauf pro Basisskill in der Rundenauswertung.** Neben der bestehenden gemeinsamen Punktetafel anzeigen, wie viel länger der aktuelle Lauf gegenüber der bisherigen Bestzeit desselben Basisskills war. Arcade und Zugabe getrennt vergleichen; ältere Einträge ohne Basisskill nicht falsch zuordnen. Speicherung, Trennung und alte Einträge lokal geprüft.

#### 4.3

Sternenpost-Kurierlauf · Auf Wunsch in 1.1.7 entfernt.
