# Pfert

Ein schlankes, direkt im Browser spielbares Canvas-Spiel. `Pfert/index.html` öffnen; keine Installation nötig. Änderungen einfach halten.

Multiplayer bleibt für künftige Aufträge pausiert, einschließlich Koop, Online-Spiel, ChatGPT Sites und der Transport- und Hosting-Entwürfe. Die Punkte stehen gesammelt unter [Multiplayer · pausiert](Entwicklung/ROADMAP.md#multiplayer--pausiert). Nur eine ausdrückliche Freigabe des Nutzers hebt die Pause auf.

Wenn der Nutzer einen Commit anfordert, den Commit anschließend auch auf GitHub pushen.

Pfert verwendet semantische Versionierung (`MAJOR.MINOR.PATCH`). Die sichtbare Version steht in `Pfert/index.html` und wird gemeinsam mit der Änderung committet. Bei mehreren Änderungen in einer Veröffentlichung entscheidet die höchste erforderliche Stufe.

- **MAJOR** bei rückwärtsinkompatiblen Änderungen an unterstützten Schnittstellen, etwa wenn bestehende Spielstände oder Talent-Backups nicht mehr geladen oder verlustfrei migriert werden können. Minor und Patch auf 0 setzen.
- **MINOR** bei neuen, rückwärtskompatiblen Funktionen oder größeren funktionalen Erweiterungen, etwa einem neuen Spielsystem mit Migration bestehender Spielstände. Patch auf 0 setzen.
- **PATCH** bei rückwärtskompatiblen Fehlerkorrekturen und kleinen Korrekturen ohne neue Funktion. Reine Änderungen an Tests, Dokumentation oder CI erhalten keine eigene Spielversionsnummer.

Stabile Veröffentlichungstags verwenden `vMAJOR.MINOR.PATCH+build.N`. Die Buildnummer kennzeichnet den Workflow-Lauf und hat keinen Einfluss auf die semantische Versionsreihenfolge. Bestehende Veröffentlichungstags bleiben erhalten.

Bei jeder Änderung die betroffenen Tests prüfen und an das geänderte Verhalten anpassen, bei Bedarf ergänzen. Lokal ausschließlich den geänderten Umfang und seine konkreten Regressionsrisiken gezielt und inkrementell testen. Angepasste und ergänzte Tests gemeinsam mit der Implementierung committen und pushen; die `tests/README.md` dient zur Auswahl. Vor jedem Push grundsätzlich die betroffenen Abläufe lokal gezielt und inkrementell testen, nicht erst nach einem Fehler in GitHub. Erforderliche Tests mitpushen, damit sie Teil der GitHub-Pipeline sind. Keine lokalen Gesamttests ausführen; der Gesamttest läuft über GitHub. Pushes erfolgen als Fire-and-forget: Pipeline-Läufe danach weder verfolgen noch Ergebnisse abwarten oder abrufen. Die GitHub-Pipeline und visuelle Browser-Spieltests überprüft der Nutzer. Lokal getestete Abläufe und etwaige Einschränkungen im Ergebnis nennen; ein Push allein gilt nicht als bestandener Pipeline-Test.

Vor Änderungen am Spielablauf die [Spielarchitektur](Entwicklung/ARCHITEKTUR.md) und bei relevanten Änderungen die [Roadmap](Entwicklung/ROADMAP.md) lesen. Bei neuen Spielregeln oder geänderten Berechnungen die Architektur mit der Implementierung aktualisieren. Einen Roadmap-Punkt erst abhaken, wenn er vollständig umgesetzt ist und ein gezielter Test in der GitHub-Pipeline das gewünschte Verhalten bestätigt hat. Den Test und sein bestandenes Ergebnis beim Punkt dokumentieren und den abgehakten Eintrag nach [ROADMAP_done.md](Entwicklung/ROADMAP_done.md) verschieben. Teilweise erledigte Punkte und Punkte ohne bestandenen Test in der Roadmap offen lassen und ihren Stand kurz dokumentieren. Neue Anforderungen passend ergänzen.
