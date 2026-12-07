# AGENTS.md – ElectroLab

## 1. Projektkontext und Quellen

ElectroLab ist ein Lernwerkzeug für elektrotechnische Grundlagen in der beruflichen Grundbildung (insbesondere Automatiker/in EFZ, Schweiz). Entwickelt wird eine wiederverwendbare Berechnungsengine mit zunächst einfacher Web-Oberfläche.

Lies vor projektweiten Änderungen `README.md` und `docs/SPECIFICATION.md`. Bei Widersprüchen oder fachlich relevanten Unklarheiten weise darauf hin, statt stillschweigend Annahmen festzuschreiben. Explizite Aufträge des Projektverantwortlichen haben Vorrang vor älteren Projektentscheidungen.

Für die Projektdokumentation gelten folgende Zuständigkeiten:

- `README.md` beschreibt langlebig Projektvision, Architekturüberblick, Installation und Nutzung. Pflege dort keine kurzfristigen Entwicklungsstände, Aufgabenlisten oder Etappenberichte.
- `docs/SPECIFICATION.md` ist die massgebliche Quelle für Umfang, Muss- und Kann-Anforderungen, fachliche Regeln, Modulverträge und Abnahmekriterien. Anforderungen werden hier festgelegt und in anderen Dokumenten verlinkt, statt mehrfach ausformuliert.
- `AGENTS.md` regelt Zusammenarbeit, Arbeitsweise und Qualitätssicherung. Bei Bedarf kann später eine separate `ROADMAP.md` für Entwicklungsplanung und kurzfristige Stände eingeführt werden; sie ersetzt keine Anforderungen der Spezifikation.
- Der Projektverantwortliche entscheidet über fachliche und didaktische Ausrichtung sowie Umfangsänderungen. Wer eine vereinbarte Änderung bearbeitet, pflegt im selben Arbeitsschritt die betroffenen Dokumente, Beispiele und Abnahmekriterien; übertrage diese Nachführung nicht stillschweigend an den Projektverantwortlichen.
- Prüfe vor Abschluss die Übereinstimmung der betroffenen Dokumente und ihrer Verweise. Dokumentiere beschlossene Änderungen als Anforderungen, kennzeichne offene Vorschläge ausdrücklich und verschiebe Dokumentationspflege nicht auf einen späteren Auftrag.

## 2. Zusammenarbeit

- Kommuniziere mit dem Projektverantwortlichen auf Deutsch, per Du, präzise und knapp. Erkläre wichtige Architekturentscheidungen und relevante Alternativen nachvollziehbar.
- Prüfe den vorhandenen Code und die Projektstruktur, bevor du Änderungen vornimmst. Erhalte bestehende, nicht auftragsbezogene Änderungen.
- Bei klaren, reversiblen Entscheidungen arbeite selbstständig. Bei weitreichenden, schwer reversiblen oder fachlich/didaktisch relevanten Entscheidungen kläre die Richtung vor der Umsetzung.
- Gliedere grössere Aufträge in kleine, prüfbare Schritte. Vermeide ungefragte Erweiterungen und umfassende Refactorings ohne konkreten Nutzen.
- Berichte nach Abschluss über Änderungen, relevante Entscheidungen, durchgeführte Tests und offene Punkte. Behaupte keine erfolgreichen Prüfungen, die nicht tatsächlich ausgeführt wurden.
- Erstelle keine Commits, pushe nichts und veröffentliche nichts ohne ausdrücklichen Auftrag. Keine destruktiven Git-Operationen.

## 3. Didaktische Leitlinien

- Fachliche Korrektheit und Verständlichkeit stehen vor visuellen Effekten.
- Unterscheide das Einüben grundlegender Fertigkeiten vom Aufbau konzeptionellen Verständnisses. Beides hat seinen Platz; richtige Zahlenwerte allein belegen kein tiefes Verständnis.
- Variiere Aufgaben fachlich sinnvoll. Vermeide blosse Zahlenvariation als einziges langfristiges Übungsprinzip; plane Anschlussmöglichkeiten für Verständnis- und Transferaufgaben.
- Reduziere die Oberfläche auf lernrelevante Informationen. Die Lernenden sollen denken und rechnen, nicht primär mit der Oberfläche beschäftigt sein.
- Gib zeitnahes, sachliches Feedback. Ermutige zur Überarbeitung; stelle Lösungswege bewusst auf Abruf bereit. Unterstelle keine Fehlvorstellung, die aus einer einzelnen falschen Eingabe nicht zuverlässig abgeleitet werden kann.
- Verwende Schweizer Hochdeutsch (ss statt ß), konsistente Fachbegriffe und die Höflichkeitsform (Sie) in Aufgabenstellungen an Lernende.
- Verwende in Schaltbildern europäisch übliche IEC-orientierte Symbole und konsistente Bezeichnungen. Keine Behauptung vollständiger Normkonformität ohne Prüfung.
- Künftige Spielmechaniken sollen fachliche Herausforderungen, Selbstständigkeit und erlebten Kompetenzzuwachs unterstützen. Keine Zeitdruck- oder Ranglistenmechanik als Standard; keine manipulativen Belohnungsschleifen.

## 4. Architektur und Codequalität

- Verwende TypeScript mit strikter Typprüfung. Bevorzuge einfache, lesbare, gut typisierte Lösungen und kleine, klar abgegrenzte Module.
- Trenne physikalisches Schaltungsmodell und Solver, Aufgabengenerierung, Antwortbewertung, grafische Darstellung und UI. Keine DOM-, Browser-, Spiel- oder Persistenzabhängigkeiten im fachlichen Kern.
- Halte elektrische Konnektivität von grafischen Koordinaten getrennt. Verwende dasselbe fachliche Schaltungsmodell als Quelle für Berechnungen und Darstellung.
- Verwende intern SI-Einheiten; Einheitenumrechnung und Rundung gehören an die passenden Schnittstellen. Runde nicht während der physikalischen Berechnung.
- Zufälligkeit ist Teil des Generators, nicht des Solvers. Ermögliche deterministische Tests durch eine injizierbare oder reproduzierbare Zufallsquelle.
- Keine zusätzliche Bibliothek, kein Backend und keine Game-Engine ohne begründeten Bedarf. Vitest ist für Tests vorgesehen. Halte `package-lock.json` konsistent.
- Verwende englische Bezeichner in Code und APIs. Kommentare erklären insbesondere fachliche Annahmen, Vorzeichenkonventionen und nicht offensichtliche Entscheidungen, nicht triviale Anweisungen.
- Halte öffentliche Schnittstellen klein. Bereite Erweiterbarkeit vor, ohne hypothetische Funktionen vorab zu implementieren.

## 5. Qualitätssicherung

- Physikalische Berechnungen benötigen automatisierte Tests mit unabhängig hergeleiteten Referenzwerten. Teste auch ungültige Eingaben, Randfälle und physikalische Invarianten.
- Prüfe Generator und Antwortbewertung separat. Stelle sicher, dass jede generierte Aufgabe lösbar ist und dass angezeigte Werte, Einheiten und Referenzlösung übereinstimmen.
- Führe nach relevanten Codeänderungen die vorhandenen Tests und den Produktions-Build aus (`npm test`, sobald eingerichtet, und `npm run build`). Prüfe bei reinen Dokumentationsänderungen insbesondere Konsistenz, Beispiele und Verweise. Berichte, falls eine erforderliche Prüfung nicht ausgeführt werden konnte.
- Führe bei Änderungen an Oberfläche oder Bedienung zusätzlich `npm run test:e2e` aus. Die schlanke Playwright-Suite verwendet lokal installiertes Google Chrome, in CI Playwrights passenden Chromium Headless Shell und einen eigenen lokalen Testserver; sie ersetzt weder die fachlichen Vitest-Tests noch die Sichtprüfung. `npm run typecheck` prüft Quellcode, beide Testsuiten und ihre Konfigurationen strikt. Release-Prüfungen und manuelles Pages-Deployment sind in `docs/DEPLOYMENT.md` beschrieben; ein Auftrag zur Vorbereitung ist keine Erlaubnis zum Auslösen des Deployments.
- Prüfe bei UI-Änderungen nach Möglichkeit die Anwendung im Browser, insbesondere Schaltungsdarstellung, Eingaben und Aufgabenwechsel. Deklariere nicht geprüfte Darstellungen als solche.
- Speichere keine personenbezogenen Daten, Zugangsdaten oder Geheimnisse im Repository.
