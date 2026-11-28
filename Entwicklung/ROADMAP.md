# Pfert – Roadmap

Die Einträge nennen die Urheberschaft. Vorschläge sind keine Zusage zur Umsetzung.

Jeder Punkt hat eine feste ID direkt über seinem Eintrag. IDs beim Ergänzen, Verschieben oder Erledigen nicht neu vergeben. Unterpunkte nutzen die Eltern-ID mit eigener Endnummer (z. B. `2.2.1`).

## Offene Abnahmen zu umgesetzten Punkten

- **1.2.** Die menschliche Verständlichkeitsprüfung ohne Erklärung ist offen.
- **1.3.** Konsuul bestätigte die bisherige Kamerafahrt. Die neue, kleinere Ausdehnung und der sichtbare Übergang aus den festen Arenen sind noch nicht im Spiel abgenommen.
- **2.1, 2.2, 2.2.1 und 2.4.** Der alte Ranch-Test deckt nur Teile der Speicher-, Brut- und Variantendaten ab. Der heutige Menüzugang, die neue Darstellung und die Berufspfade sind noch nicht direkt abgenommen.
- **3.2.1.** Das stehenbleibende, abgedunkelte Segment des Großwesirs ist im Kampf noch visuell abzunehmen.
- **3.3 und 3.3.1.** Ein direkter Nachweis für die Manöver und die Lesbarkeit der beiden Marker im Kampf fehlt.

- **3.6 und 3.7.** Die gezielten automatisierten Prüfungen sind lokal bestanden. Die Abnahme der neuen HP-Kurve über eine vollständige Runde und der GitHub-Prüflauf stehen aus.

## Vorschläge von Konsuul

### Stage 1 · Gegner und Basar

#### 1.4

- [ ] **Sichtbare Höhlengabel für Sternenrahmen und Traubenboss.** Zwei früh erkennbare Tunnel ersetzen die bisherige Gabelanzeige. Oben wartet der Traubenboss, unten bleiben Sternenrahmen und EP-Belohnung. Vor dem Einflug bleibt die Spurwahl frei. Ab Beginn der mittleren Felswand verhindert die sichtbare, mit der Kollision deckungsgleiche Geometrie jeden Spurwechsel. Späte oder mittige Anflüge bleiben ohne Blockade lösbar. 16-Bit-Stil und Kamera aus 1.3 übernehmen. Die vorhandenen Eingaben bleiben erhalten und das Spielfeld bleibt textfrei.

#### 1.5

- [ ] **Verpflichtende Präzisionspassage.** Ein rund 30 Sekunden langer Abschnitt soll ohne Gegner und Beute auskommen. Die freie Spur soll ungefähr drei Pfert-Höhen breit sein und mit der vorhandenen Steuerung durchflogen werden.

### Stage 2 · Pferteranch

Stage 1 bleibt als manueller Pfert-Run spielbar. Stage 2 baut darauf auf: **Eier finden → Pfohlen aufziehen → Anatolien-Missionen → Berufe meistern → Fame sammeln**. Die folgende Reihenfolge ist verbindlich für die Umsetzung. Zahlen außerhalb der Brutzeiten sind Startwerte für Spieltests.

#### 2.3

- [ ] **Anatolien-Missionen und Vorräte.** Pfert oder einzelne Pfohlen auf Missionen schicken; Pfret kann eine Mission weiterhin selbst manuell spielen. Wein und Käse fließen ins Training und in Skills. Konkrete Startregeln stehen unten bei den Dot-Systementwürfen. Weinberg und Dorfmarkt sind für Handflug mit Pfert oder Pfohlen sowie für ausgesandte Pfohlen eingebaut. Das Aussenden von Pfert selbst ist offen. Eine passende vorhandene automatisierte Missionsprüfung fehlt.

#### 2.5

- [ ] **Fame und Stage-3-Schwelle.** Mit mehr Pfohlen und aufgebauter Ranch Fame gewinnen. Ab einer Fame-Schwelle öffnet sich Stage 3; deren Inhalte bleiben geheim. Der konkrete Vorschlag für die Schwelle steht unten bei den Dot-Systementwürfen. Fame, einmalige Gutschriften und die Anzeige der erreichten Schwelle sind implementiert. Ein spielbarer Einstieg in Stage 3 steht aus. Eine passende vorhandene automatisierte Fame-Prüfung fehlt.

#### 2.6

- [ ] **Zusammenspiel und Balancing.** Regulären Lauf ab Minute 30, Verteilung der Eier, Brut über mehrere Runs, beide Missionswege und den Weg zur Fame-Schwelle testen. Kein Pflichtgrind durch ein einzelnes seltenes Ei. Erfolgsmaßstab: frühe sichtbare Ranch-Fortschritte, später echte Berufswahl und weiterhin fordernde manuelle Missionen. Die vollständige Balanceprüfung bis zur Fame-Schwelle ist offen.

## Vorschläge vom Dot

### Stage 1 · Entwurf zur Präzisionspassage

##### 1.5.1

- [ ] **Bosporus-Hafenschleuse.** Ein Vorschlag für 1.5 ist eine osmanische Hafenschleuse mit früh erkennbaren, wechselnden Kurven und fairen Übergängen. Ufer, Anlegerelemente und Mauern folgen dem verbindlichen 16-Bit-Stil und zeigen den tatsächlichen Flugkorridor. Es bleiben die vorhandenen Tasten.

### Stage 2 · Systementwürfe zur Pferteranch

- **Missionen:** Als erste Ziele einen Weinberg (Wein) und einen Dorfmarkt (Käse) nutzen. Zum Start eine Ausfahrt pro Ranch. Ausgesandte Pfohlen können währenddessen nicht trainieren. Handspiel bietet Kontrolle und einen Leistungsbonus; Aussenden liefert verlässliche Grundbeute.
- **Level und Skills:** Stufen 1–10, steigender EP-Bedarf und ein Skillpunkt pro Stufe; Berufswahl ab Stufe 3. Käse bezahlt Training und gibt EP, Wein schaltet ausgewählte Skillränge frei. Seltenheit gibt Startneigungen, sperrt Berufe aber nicht.
- **Berufe:** Voltigierhengst erleichtert Ausweichen und schnelle Ausfahrten; Bauarbeiterhengst erhöht Tragkraft und öffnet Hindernis-Abkürzungen; Bauerhengst verbessert verlässliche Käse-Ausbeute; Currywurststandhengst macht Vorräte zu Proviant für die nächste Ausfahrt. Je ein Einstiegsskill und ein späterer Spezialeffekt.
- **Fame:** Testwerte: +3 pro geschlüpftem Pfohlen, +10 je Pfohlen beim ersten Berufsmeilenstein, +8 pro erstmals gemeistertem Missionsziel. Keine Gutschrift für wiederholte gleiche Meilensteine. Stage-3-Schwelle als Testwert: 100 Fame, drei ausgebildete Pfohlen, mindestens zwei Berufe. Fortschritt zeigen, Stage 3 selbst geheim lassen.

### P1 · Schwierigkeit und Lesbarkeit

#### 3.1

- [ ] **Boss-Balancing mit drei Builds prüfen.** Sultan und Pascha jeweils mit frischem, typischem und starkem Build unter vergleichbaren Bedingungen testen. Zeit bis zum Sieg, verlorene Herzen und ausgespielte Angriffsmuster erfassen. In 1.1.4 ergeben fünf Ränge Käsereifung allein rund 2,93× statt 1,76× Schaden; ob dadurch ganze Bossphasen entfallen, ist noch nicht im Spiel belegt. Falls das regelmäßig passiert, zuerst Ausreißer oder gezielte Angriffsmuster anpassen. Wertvolle Power-ups erhalten; Gegnerleben nicht pauschal erhöhen. Reproduzierbarer Vergleich und gezielte Sultan-Anpassung sind in der Architektur dokumentiert.

#### 3.2

- [ ] **Basar und Großwesir lesbarer inszenieren.** Einen 20-Sekunden-Vergleich mit Einflug, sichtbarem Ausholen und Armbruch bauen. Die Flugbahn bleibt kontrastarm, der gebrochene Arm am Boss sichtbar. Beim Laser einen schmalen hellen Kern mit transparenter Außenkante erproben. Ziel: Gefahr und Trefferfortschritt bleiben ohne Ton und bei halber Fenstergröße erkennbar. Einflug, Ausholen und Armbruch in drei stummen Chromium-Szenen bei halber Größe geprüft.

#### 3.4

- [ ] **Basar-Eskorte mit EP statt nur Punkten belohnen.** Vorschlag: Wer erst beide Bannerverbindungen löst und danach den Anführer besiegt, erhält zusätzlich drei normale EP-Orbs direkt am Anführer. Die sichtbare Reihenfolge zahlt sich so in derselben Runde aus. Der Anführer bleibt jederzeit treffbar, und ein gleichzeitiger Käserausch-Abschuss zählt nicht als vollständige Reihenfolge. Kleine Änderung am bestehenden Eskortenbonus; keine Eingabe oder Spielfeldbeschriftung ergänzen. [Aktueller Bonus](https://github.com/konsuul/HorsemanGazi/blob/11c353a4a74c15a5143f00403828953a91e38b31/Pfert/game.js#L1381-L1397).

#### 3.5

- [ ] **Pfert bei reduzierter Bewegung sichtbar halten.** Vorschlag: Ist die Systemeinstellung für reduzierte Bewegung aktiv, die Figur nach einem Treffer nicht mehr ausblenden. Stattdessen zeigt eine ruhige Kontur an, wie lange der Schutz aktiv ist. Trefferpfeil, Kollisionsregeln und normale Animation bleiben unverändert. Kleine Darstellungsänderung ohne zusätzliche Eingabe oder Spielfeldtext. [Aktueller Blinkeffekt](https://github.com/konsuul/HorsemanGazi/blob/11c353a4a74c15a5143f00403828953a91e38b31/Pfert/art.js#L1230-L1257).

### P2 · Übung und Wiederspielwert

#### 4.1

Großwesir-Training · Auf Wunsch in 1.1.7 entfernt.

#### 4.2

- [ ] **Bestlauf pro Basisskill in der Rundenauswertung.** Neben der bestehenden gemeinsamen Punktetafel anzeigen, wie viel länger der aktuelle Lauf gegenüber der bisherigen Bestzeit desselben Basisskills war. Arcade und Zugabe getrennt vergleichen; ältere Einträge ohne Basisskill nicht falsch zuordnen. Speicherung, Trennung und alte Einträge lokal geprüft.

#### 4.3

Sternenpost-Kurierlauf · Auf Wunsch in 1.1.7 entfernt.
