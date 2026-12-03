# Pferteranch · Pfohlen im Solospiel

Grundlage des lokalen 1.3.0-Stands. Funktionsnachweise und noch offene Spielabnahme sind getrennt. Die [Roadmap](ROADMAP.md#stage-2--pferderanch) hält die Arbeitspakete fest. Die bereits bestehenden Ranch-, Flug- und Gestaltungsregeln gelten weiter. Dieses Konzept betrachtet ausschließlich das Solospiel.

## 1. Vom Eifund zur Formation

- **Bestehender Stand bleibt erhalten:** In einem regulären Run kann in den ersten 15 Minuten ein seltener Gegner ein Ei tragen. Die Aufnahme startet 20 Minuten aktive Flugzeit **und** 5.000.000 erspielte Punkte, auch über mehrere Runs. Beim dritten bestätigten Öffnungsschritt schlüpft genau ein Pfohlen. Pleb, Otto, Wallach und Hengst behalten ihre vorhandenen Gewichte; unabhängig gewürfelte Farbe und eines der vier Muster (Kreis, Rechteck, Raute, Kreuz) gehen aufs Fell über. Weder Farbe noch Muster bestimmen ein Kampfelement. Eier, Berufe, Vorräte und bisherige Spielstände nicht zurücksetzen.
- **Ranch-Auswahl:** Vor dem Abenteuer null bis drei geschlüpfte Tiere derselben Ranch auswählen. Bereits ein frisch geschlüpftes Pfohlen ist ohne Talentkäufe einsatzfähig. Bestätigung friert Aufstellung und Talentwahl für diesen Run ein. Die Tieransicht zeigt vor dem Start Eigenheit, gewählte Rolle und Schwierigkeitsaufschlag. Zwischen Runs wieder änderbar, keine neue Pflicht-Taste. Ein ausgesandtes Pfohlen steht erst nach Rückkehr wieder zur Auswahl. Ein zugeteilter Begleiter kann erst nach Entfernen aus der Flugformation ausgesandt werden.
- **Im Flug:** Versetzte Positionen mit gedämpftem Nachlauf, sanftem Aufholen und eigener Flugphase. In engen Passagen rücken die Tiere in den sichtbaren freien Korridor; in Höhlen folgen sie derselben gewählten Route. Kein Durchschneiden einer Trennwand, kein Blockieren, Schadennehmen, Sterben oder Abschirmen von Projektilen. Die Physik des Pferts bleibt unverändert. Fellmuster, eigenständige Silhouetten und kleine Schüsse im Fellton mit klarer Form und hellerem Kern; Feindgeschosse und ihre Warnzeichen bleiben optisch vorn. Keine Spielfeldbeschriftung. Die [Artwork-Vorgaben](ARTWORK.md#verbindlicher-16-bit-retrostil) und die [vorhandene Steuerung](ARCHITEKTUR.md#verbindliche-eingabesteuerung) gelten unverändert.
- Der automatische Schuss verwendet rund 10 % des aktuellen normalen Pfert-Haupttreffers als Referenz einschließlich Flugbonus. Krits, Weinspezialangriffe, Käserausch und Schusskopien bleiben eigenständige Pfert-Effekte. Zielgebundene Boni werden je Besitzer einmal am Treffer ausgewertet. Das Spiel leitet vier Schusstypen aus den gespeicherten Fellmustern ab. Jeder Typ verwendet die individuelle Fellfarbe als Rand und eine helle Farbe derselben Palette für den Kern.

| Fellmuster | Schusstyp | Grundtempo | Flugcharakter |
| --- | --- | ---: | --- |
| Kreis | Perlschuss | 470 px/s | Runde Perle mit ausgewogener Schussrate |
| Rechteck | Präzisionsbolzen | 620 px/s | Flacher, schneller Schuss mit engerem Zielwinkel und etwas längerem Intervall |
| Raute | Rautenspitze | 510 px/s | Spitze Raute mit breiterem Zielwinkel |
| Kreuz | Kreuzimpuls | 450 px/s | Breiterer Schuss mit flacher Wellenbahn und etwas kürzerem Intervall |

Der Grundschaden pro Sekunde bleibt vor Zielwechseln und Trefferraten vergleichbar. Die gespeicherten Varianten bestimmen das Flugprofil direkt, auch bei Tieren aus älteren Spielständen.

## 2. Expedition, Aufzucht und Fame

- **Expeditionen (2.3.1):** Am jeweiligen Tier Ziel, erwartete Rückkehr und erwartete Beute ansehen; Auftrag am Hof starten, Rückkehr erkennen und Beute einmalig abholen. Als erster Umsetzungsentwurf zwei verständlich unterschiedliche Anatolien-Ziele vorsehen: eine kurze, verlässliche Käseroute und eine längere Weinroute. Lokale Startwerte: Käseplateau gibt vier Käse nach 120 Sekunden, Rebterrassen zwei Wein nach 240 Sekunden aktiver Ranch-Flugzeit, jeweils vor Berufsboni und ohne Startgebühr. Die alten entfernten Ausfahrten nicht stillschweigend wieder einschalten. Ein manueller Pfert-Run bleibt unabhängig davon möglich. Vorschlag für den Einstieg: Mindestens eine Vorratsquelle funktioniert ohne seltenes Ei und ohne bereits erlernten Beruf; ein Beruf verbessert den Ertrag, schaltet aber das Grundangebot nicht erst frei.
- **Aufzucht (2.4.1):** Ranch-EP, Stufen 1 bis 10, Beruf ab Stufe 3 und vorhandene Wein-/Käse-Skills bleiben eine eigene Schiene. Käse trainiert, Wein schaltet berufliche Skillränge frei. Voltigierhengst (Ausweichen/kurze Route), Bauarbeiterhengst (Tragkraft/Abkürzung), Bauerhengst (Käsevorräte/Marktkenntnis), Currywurststandhengst (Proviant/Festmahl). Seltenheit sperrt keinen Beruf. Kein Zwang, erst einen Beruf oder hohe Ranch-Stufe zu erreichen, um den ersten Kampfbuild zu spielen.
- **Fame (2.5/2.6.1):** Weiter +3 pro geschlüpftem Pfohlen und +24 am vorhandenen Berufsmeilenstein, historische Gutschriften bleiben. Zugang bei 100 Fame, drei ausgebildeten Pfohlen und zwei Berufen; etwa vier ausgebildete gewöhnliche Tiere mit zwei Berufen kommen ohne historischen Missionsbonus auf 108 Fame. Mit drei sind es zunächst 81; die Bedingungen dürfen nicht suggerieren, dass drei allein immer reichen. Kein Fame durch Talentkäufe, Wiederverkauf oder Run-Karten. Stage 3 bleibt inhaltlich unangetastet. Offen: erreichbare Brutdauer über typische Runs und ausgewogene Vorratsschleife.

## 3. Dauerhafter Pfohlen-Talentbaum

**Umfang:** Vier Äste mit je fünf Knoten zu je fünf Rängen ergeben **100 kaufbare Ränge und maximal 100 ausgegebene Talentpunkte pro Pfohlen**. Jeder Rang kostet einen bestehenden, freien Talentpunkt aus demselben Guthaben wie der Pfert-Baum. Beispiel: Bei sieben freien Punkten bleiben nach drei Käufen für ein Pfohlen vier, auch im Pfert-Menü. Andere Pfohlen bekommen die drei Ränge nicht. Es gibt keinen neuen Punktetopf und keine neuen Einnahmen: weiterhin ein Punkt pro 600 Sekunden aktiver Spielzeit und pro anrechenbarem Boss-Sieg nach bestehender Regel. Ranch-EP, berufliche Skillränge und Run-Karten können keine Talentpunkte erzeugen.

**Wege und Einstieg:** Jedes geschlüpfte Pfohlen hat dieselbe Baumvorlage, aber seinen eigenen Ausbau. Vier Einstiegsknoten sind von einer kostenlosen Mitte aus erreichbar; der erste Rang eines Knotens öffnet den Nachfolger, der letzte Knoten jedes Asts verlangt zusätzlich acht bereits vergebene Punkte in diesem Ast. Eine erste Spezialisierung soll mit wenigen Punkten funktionieren, nicht erst am Ende. Gegen den Grind: keine Pflichtkäufe, keine Seltenheits- oder Berufsschranke, Basisschuss ab Schlupf. Als Entwurf für Experimente am Hof zwischen Runs Rückerstattung in dasselbe freie Guthaben erlauben; nie während des Runs. Vollausbau kostet rechnerisch ohne Bossboni 16 Stunden und 40 Minuten reine Flugzeit pro Tier, drei Vollausbauten 50 Stunden. Das ist keine erwartete Spielzeit und kein Progressionsziel.

Die Werte unten sind Startentwürfe **pro Rang**, keine gemessenen Balancewerte. Laufzeit-, Ziel- und Auslösergrenzen gelten auch im Vollausbau. Talente beeinflussen nur das jeweilige Tier, außer wo ausdrücklich eine gemeinsame Bedingung für einen eigenen Effekt genannt ist.

| Ast | Knoten in Reihenfolge | Wirkung pro Rang |
| --- | --- | --- |
| Salve | Reifung → Galopptakt → Drucksalve → Breitspur → Bresche | +2 % eigener Standardschaden; +1,5 % eigene Schussrate; jeder fünfte Standardschuss +3 % eigener Trefferschaden; +4 % Schaden vorhandener Seitenschüsse; +3 % Standardschaden an bereits beschädigten, angreifbaren Bosssegmenten. |
| Präzision | Weitflug → Pfeilschweif → Zielruhe → Zielwechsel → Seitenwache | +4 % Lebensdauer der eigenen Schüsse; +3 % Fluggeschwindigkeit der eigenen Schüsse; −3 % Streuung des eigenen Standardschusses; bis zu −4 % Zielwechselintervall für bereits sichtbare Ziele in der Flugspur; +3 % gegen seitlich in die eigene Spur einfliegende normale Gegner. |
| Elemente | Reifglanz → Glutleser → Kaltschmied → Funkenbogen → Reaktionsschmiede | Jeder sechste Standardtreffer verlangsamt normale Gegner kurz um 3 Prozentpunkte je Rang, nicht stapelnd; +2 % eigener Schaden gegen brennende Ziele; +2 % gegen verlangsamte Ziele; +3 % Reichweite eines per Karte aktivierten begrenzten Kettensprungs; +3 % auf erlaubte eigene Reaktionstreffer, gemeinsame Abklingzeit am Ziel bleibt. |
| Verbund | Nachziehen → Flankenabstand → Mitflug → Kontertakt → Duettmeister | Bis zu −4 % Aufholzeit der eigenen Formation; bis zu +4 % seitlicher Versatz innerhalb des freien Korridors; nach aktivem Ausweichen des Pferts kurz +2 % eigener Standardschaden; nach dem vorhandenen manuellen Angriff des Pferts +3 % auf den nächsten eigenen Treffer mit Abklingzeit; +1 % relativ auf den eigenen Anteil einer aktiven Duo-Karte, kein Verstärken des Pferts. |

**Speicher und Sicherung:** Freies Guthaben, gekaufte Pfert-Knoten und Pfohlen-Ränge unter der stabilen Tier-ID logisch in einem Fortschrittsstand führen. Kauf und Rückerstattung in einem gemeinsamen Speichervorgang, der den jüngsten Stand verwendet, verbucht oder verwirft jeweils beide Seiten zusammen. Der heutige Talent-Validator kennt nur Punkte, Zeitrest und Pfert-Knoten; an die alte Datenform angehängte Felder würden nicht erhalten bleiben. Deshalb einen ausdrücklich versionierten Ausbaupfad vorsehen, der bestehende Talent- und Ranch-Stände sowie alte Sicherungen weiter liest. Alte Stände starten ohne erfundene Pfohlen-Käufe. Bei fehlender eindeutiger Tierzuordnung nichts auf ein anderes Pfohlen übertragen oder doppelt erstatten. In einem Verlauf mit mehreren Tabs und beim Import darf kein Kauf überschrieben oder doppelt abgebucht werden. Im lokalen Stand sichert ein versionierter erweiterter Browser-Eintrag den gemeinsamen Fortschritt; aktuelle Tabs verwenden Web Locks. Alte Sicherungen sind lesbar, überschreiben aber keine vorhandenen Pfohlen-Käufe. Erweiterte Sicherungen mit Rängen benötigen die zugehörige Ranch und die vorhandenen Tier-IDs.

## 4. Karten im laufenden Run

Pfert sammelt XP-Orbs ein. Pro Level gibt es eine Karte aus bis zu drei Angeboten. Solange der Pfert-Pool eine gültige Karte liefert, bleibt ein Platz dafür reserviert. Die Begleiterplätze wechseln zwischen Einzelkarte und Duokarte. Bei jedem dritten Aufstieg können beide gemeinsam erscheinen. Begleiter rotieren bei der Zielauswahl. Ein für das Tier bisher seltener gezeigtes Angebot hat Vorrang unter den gültigen Karten derselben Gruppe. Signalduett wird ab zwei aktiven Minuten mit passendem Element angeboten. Einzelkarten erscheinen in 88 % der Größe. Die beiden Kartenarten zeigen Fellfarbe, Schussform und den genauen Partner. Die erste Begleiterkarte kann ohne Talentkäufe gewählt werden. Run-Karten enden mit dem aktuellen Lauf.

Gleichartige Einzelkarten geben +23 %. Vergleichbare Duokarten geben beiden Partnern +20 % in einem begrenzten Zeitfenster. Das entspricht einem um 15 % stärkeren Einzelbonus. Karten mit anderen Auslösern werden über ihre Dauer, Trefferzahl und Abklingzeit abgestimmt.

| Karte | Ziel | Wirkung und Grenze |
| --- | --- | --- |
| Scharfe Kruste | 1 Pfohlen | +23 % Standardschaden für dieses Tier. |
| Käse-Duett | Pfert + 1 Pfohlen | Treffen beide innerhalb von 0,42 s dasselbe Ziel mit Autofeuer, erhalten ihre folgenden Haupttreffer dort 1,2 s lang je +20 %. 3,4 s Abklingzeit pro Ziel und Paar. Pferts Bonus überlappt bei mehreren Paaren ohne Addition. Gilt auch je Bosssegment. |
| Flinkes Hufeisen | 1 Pfohlen | +23 % Schussrate, gemessen als Frequenz statt verkürzte Zeit in Prozent. Teilt sich mit Tempokarten einen Deckel. |
| Taktflug | Pfert + 1 Pfohlen | Ein erfolgreicher manueller Wein-Sonderangriff gibt beiden je +20 % Autofeuerrate für 2 s. 6 s Abklingzeit. Die Feuerrate des Pfohlens behält ihren gemeinsamen Deckel. |
| Feiner Fächer | 1 Pfohlen | Bei ausgewählten Standardsalven zwei schwächere Seitenprojektile, aus einem festen Zusatzschadensbudget. Seitenschüsse kopieren sich nicht und lösen keine zweite Salve aus. |
| Harte Minikruste | 1 Pfohlen | In Anlehnung an Harte Kruste darf ein Standardprojektil einmal durchschlagen. Zweiter Treffer schwächer; kein Mehrfachtreffer auf dasselbe Ziel. |
| Farbkette | 1 Pfohlen | Ein begrenzter Sprung zu einem nahe gelegenen zweiten Ziel, mit reduziertem Schaden. Kein Kettenstart aus dem Kettentreffer. |
| Kühlkette | 1 Pfohlen | Kurzer Frosttreffer mit zielbezogenem Limit. Mit einem vorhandenen Feuer-Build kann Thermischer Schock vorbereitet werden; die auslösende Karte und deren Abklingzeit bleiben Voraussetzung. |
| Glutspur | 1 Pfohlen | Periodischer Gluttreffer mit begrenzter Dauer. Mehrere Spuren verlängern nur bis zur Grenze, statt Schaden beliebig aufzustapeln. Ergänzt einen Frost-Build des Pferts. |
| Siegelbrecher | 1 Pfohlen | Enger verstärkter Schuss gegen ein vom Pfert getroffenes freigegebenes Segment einer gepanzerten Einheit. Kein Schaden an unverwundbaren Teilen und kein Überspringen einer Phase. |
| Staffelmarke | Pfert + 1 Pfohlen | Der erste automatische Haupttreffer markiert einen regulären Gegner 0,8 s lang. Der passende Haupttreffer des Partners löst die Marke aus. Pfert erhält +18 %, das Pfohlen +35 %. Eine gemeinsame Abklingzeit von 1,5 s gilt pro Ziel. |
| Doppelte Deckung | Pfert + 1 Pfohlen | Trifft das Pfohlen binnen 0,55 s nach Pferts Autofeuer einen anderen Gegner, folgen zwei Seitenschüsse zu je 24 %. Pferts nächster Haupttreffer am ersten Ziel erhält binnen 0,8 s +20 %. Gemeinsame Abklingzeit 1,8 s. |
| Spurwechsel | 1 Pfohlen | Während das Pfert einen angekündigten Angriff aktiv ausweicht, darf der Begleiter eine vorbereitete Salve abgeben. Keine automatische Bewegung, keine Korrektur des Pfert-Flugs. Nur bei eindeutigem bestehendem Ausweichereignis, einmal je Gefahr. |
| Signalduett | Pfert + 1 Pfohlen | Pferts Element-Haupttreffer und der Pfohlen-Standardschuss lösen sich in beiden Reihenfolgen innerhalb von 0,65 s ab. Der abschließende Treffer erhält +25 % bei Pfert oder +55 % beim Pfohlen. 1,8 s Abklingzeit je regulärem Ziel. |

Seitenschüsse, Durchschläge und Kettentreffer bleiben auf ihr eigenes Schadensbudget begrenzt. Die Zuordnung pro Schuss und gemeinsame Abklingzeiten am Ziel begrenzen die Effekte mehrerer Begleiter. Bei Thermischem Schock stammt mindestens eins der beiden Elemente vom Pfert. Pferts Karte löst die Reaktion aus.

## 5. Schwierigkeit und Abfolge

| Pfohlen | Gegnerleben | Feindprojektile |
| ---: | ---: | ---: |
| 0 | unverändert | unverändert |
| 1 | +4 % | +3 % |
| 2 | +8 % | +6 % |
| 3 | +12 % | +9 % |

Die Zuschläge werden bei Start festgelegt und auf die Gegnerwerte der aktuellen [Zeitkurve](ARCHITEKTUR.md#zeitkurven-für-schaden-und-leben) angewendet. Zusatznadeln verteilen sich über geeignete Salven. Gesperrte Spuren und Boss-Sonderangriffe verwenden ihre vorgesehenen Muster. Ein zweites und drittes Pfohlen bringen weitere Schusswinkel und mehr Auswahl für Duokarten. Das zusätzliche Gegnerleben hält diese Aufstellung gegenüber einem fokussierten Pfert-Build vergleichbar.

Die Abnahme prüft Nutzen ohne Talentausgaben, Warnsignale in engen Passagen, Unterschiede zwischen möglichen Builds und Bossphasen mit drei Begleitern. Freie Punkte, Käufe und Zeitreste müssen nach Neuladen und Import vollständig erhalten sein. Die Roadmap führt Sichtprüfung und offene Fragen zur Ranch-Balance weiter.

Die gezielten automatisierten Prüfungen stehen in [tests/test-pfohlen.cjs](../tests/test-pfohlen.cjs). Das Erscheinungsbild im Browser, die Wirkung über ausgewachsene Runs und die GitHub-Abnahme bleiben getrennte Nachweise.
