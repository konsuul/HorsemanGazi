# Pfert prüfen

[Spielanleitung und Entwicklungsdokumentation](../Entwicklung/README.md)

## Pfert 2.0

Mit `node tests/test-pfert2.cjs` die 30 Angriffe, vier Pflichtpassagen, Rückkehr mit unveränderter Weinzeit, Spezialabklingzeit, Zeitablauf und sieben Finalschwellen prüfen. Die Zielpositionen werden für diese isolierte Regelprüfung direkt gesetzt. Der Langlauf in `node tests/test-balance-profile.cjs --long-run` verwendet Bewegungsbefehle. Mit `node tests/test-balance-profile.cjs --boss-team` die neun Einzelkämpfe und ihre Dauer vergleichen.

## Prüfung

GitHub Actions führt die Prüfungen vom Projektstamm aus.

Tests passend zur Änderung auswählen; mehrere Bereiche bei Wechselwirkungen gemeinsam prüfen:

- `node tests/test-encounters.cjs --flight-profiles` prüft Flugphasen, Frost, Kontakt und die Bannerbänder der Formation.
- `node tests/test-encounters.cjs --enemy-spawns` prüft zufällige Standardtypen und Spuren, Freischaltung, Maschinenplätze, gemischte Wellen und das Basar-Manöver mit kontrollierten Zufallswerten.
- `node tests/test-game.cjs --bazaar-waves` prüft die vier Basarwellen, den Trefferschutz beim Wellenstart, den Übergang zum Großwesir und die regulären Spawns danach.
- `node tests/test-encounters.cjs --bazaar-encounters` prüft den Basarbonus bei vollständigem Abschuss und bei entkommenen Gegnern sowie die spätere Rollenwelle.
- `node tests/test-balance-profile.cjs --boss-json` misst Großwesir, Sultan und Pascha mit drei festen Builds und reproduzierbaren Eingaben. Beim Großwesir gibt es einen Vergleich mit derselben Ausrüstung ohne Ausweichbewegung. Das Drei-Ziele-Profil vergleicht zusätzlich den Schaden mehrerer Kartenkombinationen, darunter Schusskopien mit Käsebruch und Splittergelage.
- `node tests/test-balance-profile.cjs --boss-team` prüft alle neun Bosse einzeln mit starkem Build und drei Pfohlen. Jeder Sieg muss beide Panzerphasen durchlaufen.
- `node tests/test-balance-profile.cjs --long-run` fliegt mit zwei festen Zufallsfolgen und je null oder drei Pfohlen vom regulären Start. Geprüft werden Präzisionsflüge, der erste Boss, beide Panzerphasen für alle Siege, Einzelfohlen- und Duokarten sowie mindestens ein vollständiger Lauf bis zur Gezeitenwerft. Laufzeiten und frühere Ausscheiden werden ausgegeben.
- `node tests/test-encounters.cjs --permute` prüft die 13 neuen Regeln und die getrennten Trefferzonen der Kanne. Der reguläre Begegnungstest enthält diese Fälle ebenfalls.
- `node tests/test-scoreboard.cjs`: Punktetafel, Sortierung und Speicherung.
- `node tests/test-game.cjs`: Kampf, Waffen, Rückwärtsschaden, Suchraketenmaße, Unsterblichkeitsschalter, normale und spezielle Feuertimer, Karten, Gegner, Bosssegmente und Geheimlevel sowie Musikrotation (alle MP3-Dateien, neu gemischte Durchläufe und keine direkte Wiederholung am Rundenwechsel). Prüft auch das Anhalten und Fortsetzen der Hauptuhren im 30-sekündigen Präzisionsflug und die Basarwellen bis zum Boss anhand der Hauptspielzeit.
- `node tests/test-game.cjs --boomerang` prüft, dass Bumerangkäse im Kartenpool fehlt und Standardschüsse mit ihren Durchschlägen vorwärts fliegen.
- `node tests/test-game.cjs --rockets` prüft fünf Suchraketen, Größe und Schaden sowie Bosssegment-Zielwahl und Treffer in sechs Orbitphasen. Die Startposition hält die vergrößerte Rakete bis zur Zielprüfung außerhalb der Bosssegmente.
- `node tests/test-encounters.cjs --boss-attacks`: Angriffsfolgen aller neun Bosse inklusive Warnungen und Wellen der 18 Sonderangriffe.
- `node tests/test-encounters.cjs --boss-challenges` prüft alle neuen Bossprofile, wechselnde Anker und Angriffsstapel, feste Warnzonen, Ausweichmöglichkeiten, Schadensarten, Pause und die beiden Panzerphasen.
- `node tests/test-encounters.cjs --telegraphs` prüft beim Teppich und bei Impulsangriffen dass die Geschosse ohne sichtbare Warnlinien abgefeuert werden.
- `node tests/test-encounters.cjs --arcade` prüft fünf Arkadenfeuer, Warnphase, Pause, Treffergrenzen, Schutz, Punkte und Ausschluss anderer Begegnungen. Der reguläre Aufruf von `test-encounters.cjs` enthält diese Fälle ebenfalls.
- `node tests/test-readability.cjs` prüft die Grenzen und Farben der Feuerzonen, Bossbruchstücke bei reduzierter Bewegung, den Sprite-Cache der Beutesymbole und die Wiederverwendung der Leuchthöfe und Elementarpartikel bei 360 Spieler- und 216 Feindgeschossen.
- `node tests/test-encounters.cjs --formation`: Fünf Formationen, Vorwarnung, Einflugspuren, Salven, Pause und Ausschluss bei Bossen und im Ruhrpott.
- `node tests/test-encounters.cjs --caravan`: Munitionskarten, Nachladung, Maschinen und Abschluss der neuen Hauptbosse.
- `node tests/test-encounters.cjs --wind`: Windschatten, Nachladeschub, Pausen und Sternenpost.
- `node tests/test-pause-cards.cjs`: Pause mit direkt sichtbaren Power-ups, Musikregler, Tastatur/Controller und Karten.
- `node tests/test-input.cjs`: Controller, Tastatur, Basisskills, Karten und Laserzielwahl.
- `node tests/test-items.cjs`: Ausrüstungskatalog, Beute, Boss-Rückwege, Rucksack, Bedienung, Werte und Run-Reset.
- `node tests/test-progress.cjs`: Orbs, Stufenaufstieg, Fortschrittsanzeige und Käserausch.
- `node tests/test-sound.cjs`: Soundausgabe, Stummschaltung und Stimmenlimits.
- `node tests/test-assets.cjs`: Asset-Laden, Fallbacks und Bildausschnitte. Mit `--ruhr` nur die Ruhrpott-Kulissen prüfen.
- `node tests/test-balance.cjs`: Waffen-DPS-Vergleich.
- `node tests/test-meta.cjs` und `node tests/test-meta-game.cjs`: Talentbaum, Speicherung und Talentwirkungen.
- `node tests/test-ranch-yard.cjs`: Hof und Bedienung, seltener Eiträger vor Minute 15, Pixelschein, ortsfester Fund, HUD-Piktogramm, zufällige Merkmale, persistenter Brutfortschritt, alte Spielstände, Fortschrittsbalken, Rissanimation und Schlupf nach drei Klicks.
- `node tests/test-pfohlen.cjs`: Solo-Begleiter mit null bis drei Tieren, gemeinsame Talentpunkte und getrennte 100-Rang-Bäume, alte Sicherungen, Hof-Expeditionen, Fame, Run-Karten und Effektisolierung, Feuer- und Lebensbudgets, Höhlen und Pixelposen. Automatisierte Canvas-/Menü-Prüfung, keine visuelle Abnahme.
- `node tests/test-all.cjs`: vollständiger Testlauf in GitHub Actions. Er findet alle `test-*.cjs`-Suiten und führt auch die separaten Prüfungen für Kartenentfernung, Warnspuren, Formationen, Windschatten und Basarkarawane aus.

GitHub Actions prüft zusätzlich den Spielstart, die Pause und das Fortsetzen in Chromium. Die dafür nötigen Browser-Abhängigkeiten installiert der Workflow auf dem Runner.

`node tests/render-preview.cjs` rendert echte Canvas-Vorschaubilder und eine kurze Renderlast. Dafür muss optional `@napi-rs/canvas` installiert oder im vorhandenen Node-Runtime gebündelt sein; das Spiel selbst benötigt es nicht. Ein Browser-Spieltest und eine Audio-Hörprobe werden dadurch nicht ersetzt.
