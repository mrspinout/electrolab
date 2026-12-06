# ElectroLab

ElectroLab ist ein browserbasiertes Lernwerkzeug für die Grundlagen der Elektrotechnik. Es richtet sich primär an angehende Automatikerinnen und Automatiker EFZ in der beruflichen Grundbildung, soll aber auch in anderen technischen Ausbildungen einsetzbar sein.

## Ziel

Lernende festigen elektrische Grundbegriffe und üben das Interpretieren und Berechnen elektrischer Schaltungen anhand variabler Aufgaben. Sie erhalten direktes, fachlich korrektes Feedback. Das Werkzeug soll sowohl das Automatisieren grundlegender Fertigkeiten als auch das Verständnis elektrotechnischer Zusammenhänge unterstützen.

Langfristig soll aus dem fachlichen Kern eine wiederverwendbare Bibliothek für weitere Lernanwendungen, Simulationen und spielbasierte Lernformate entstehen. Gamification ist eine Erweiterungsmöglichkeit, nicht der Ausgangspunkt der Entwicklung.

## Architektur

- **Engine:** Schaltungsmodell und physikalische Berechnungen, unabhängig von der Oberfläche.
- **Generator:** Auswahl und Parametrierung von Aufgaben aus Schaltungsberechnungen und fachlichen Aufgabenkatalogen.
- **Antwortbewertung:** Prüfung von Eingaben, fachliche Rückmeldung und Lösungswege.
- **Renderer:** Darstellung der Schaltung mit SVG.
- **UI:** Bedienung und Anzeige von Aufgaben, Schaltbildern und Rückmeldungen.

Elektrische Verbindungen und grafische Koordinaten bleiben getrennt. Berechnung und Schaltungsdarstellung verwenden dasselbe fachliche Schaltungsmodell. Der Kern arbeitet mit SI-Einheiten und lässt sich unabhängig von der Web-Oberfläche testen und wiederverwenden.

## Lokale Entwicklung

Technologie: TypeScript, Vite, HTML, CSS und SVG.

Voraussetzungen: Git, npm und eine Node.js-Version, die mit den installierten Vite- und Vitest-Versionen kompatibel ist.

```sh
npm ci
npm run dev
```

Die im Terminal angezeigte URL im Browser öffnen. `npm ci` installiert die Abhängigkeiten gemäss `package-lock.json`.

Automatisierte Tests einmalig ausführen:

```sh
npm test
```

Produktions-Build erstellen und lokal prüfen:

```sh
npm run build
npm run preview
```

## Nutzungskonzept

ElectroLab ist für die Nutzung ohne Installation, Anmeldung und Backend direkt im Browser konzipiert. Lernende wählen einen Aufgabenbereich, bearbeiten eine Aufgabe und prüfen ihre Antwort. Sachliches Feedback ermöglicht weitere Versuche; Erklärungen und Lösungswege sind auf Abruf zugänglich.

Die Web-App kann als statische Website bereitgestellt werden. Eine Veröffentlichung setzt die Freigabe des Projektverantwortlichen voraus.

## Projektdokumentation

- [AGENTS.md](AGENTS.md): Leitlinien für die Zusammenarbeit mit Coding-Agenten.
- [Spezifikation](docs/SPECIFICATION.md): verbindlicher Funktionsumfang, fachliche Anforderungen, Modulgrenzen und Abnahmekriterien.
- [Engine-Schnittstelle](docs/ENGINE.md): Schaltungsmodell, Berechnungsaufruf, Vorzeichen und Fehlerbehandlung.
- [Aufgaben und Bewertung](docs/TASKS.md): Datenmodell, reproduzierbare Generierung, Einstiegsprofil und Antwortbewertung.

Dieses README beschreibt die langfristige Ausrichtung sowie Einrichtung und Nutzung. Kurzfristige Entwicklungsstände und erledigte Arbeitsschritte gehören nicht hierher; bei Bedarf kann dafür eine separate `ROADMAP.md` eingeführt werden.
