# ElectroLab – Prüfung des ersten Prototyps

Stand: 7. Dezember 2026. Dieses Protokoll unterscheidet ausgeführte Prüfungen von noch offener visueller Abnahme.

## Automatisiert

- `npm test`: 1'158 Tests in zwölf Testdateien erfolgreich.
- Separate TypeScript-Prüfung (`tsc --noEmit`) und `npm run build`: erfolgreich. Der Build verwendet unverändert die bestehende Toolchain und benötigt keine neue Abhängigkeit.
- Sämtliche vorhandenen Engine-, Generator- und Bewertungstests werden gemeinsam mit Renderer-/UI-Tests ausgeführt.
- Alle 20 Generator-Zahlenvorlagen und alle 180 Schaltungsaufgaben sind mit dem Renderer geprüft. Sichtbare Leiter und Bauteilanschlüsse werden geometrisch auf Übereinstimmung mit elektrischen Knoten geprüft, einschliesslich ungewollter Kreuzungen zwischen unterschiedlichen Knoten.
- Namenswechsel, Eingabereihenfolgen, umgekehrte Widerstandsanschlüsse und Quellenpolarität sowie geänderte Abstände sind geprüft.
- SVG enthält ausschliesslich gegebene Parameter, maskierte Kennungen und eine textliche Alternative. Ein Regressionstest prüft ungefüllte Leitungspfade; kleine Parameter werden nicht auf null gerundet.
- UI-Zustände prüfen Wiederholung nach falscher/ungültiger Antwort, alle neun Schaltungsvarianten, Zufallsauswahl, Lösungsabruf sowie vollständige Rücksetzung bei Aufgaben-/Kategorien-/Schaltungswechsel.
- Die Formatierung aller 228 Aufgabenlösungen verwendet gespeicherte Beziehungen, Operanden und Ergebnisse. Die Anzeige führt keinen weiteren Solver ein.

## Tatsächlich im Browser bedient

Google Chrome unter Windows, lokale URL `http://127.0.0.1:5173/`:

- Grundwissensansicht und numerische Grundberechnungen wurden als Desktopansicht visuell betrachtet.
- Eine falsche Auswahl wurde geprüft, danach im selben Aufgabenobjekt korrigiert und erneut erfolgreich geprüft.
- Eine Erklärung wurde ausdrücklich eingeblendet. Vor dem Abruf war kein Erklärungstext in der Aufgabenansicht vorhanden.
- Ein Kategorienwechsel entfernte vorherige Rückmeldung und Erklärung.
- Eine Zahlenantwort mit Dezimalkomma (`4,0`) wurde eingegeben und mit Enter erfolgreich geprüft. Eine danach geleerte Eingabe wurde mit Enter als ungültig gemeldet.
- Der numerische Lösungsweg wurde auf Abruf mit Formel, eingesetzten Werten und Ergebnis angezeigt.
- Die Schaltungskategorie und ihr Auswahlmenü mit allen neun Varianten sowie Zufall wurden geöffnet.
- Eine gemischte Schaltung wurde visuell betrachtet. Dabei wurde eine ungewollte schwarze SVG-Füllfläche erkannt. Die Ursache wurde durch explizites `fill="none"` an Leiterpfaden korrigiert und automatisiert abgesichert.

## Noch offen

Der direkte Browser-Tab-Zugriff war nicht verfügbar. Der Ersatz über die native Windows-Oberfläche war bei Fenstern und Auswahlmenüs instabil. Anschliessend sperrte das Computer-Use-Werkzeug weitere Zugriffe, weil die aktuelle Browser-URL unter Windows nicht zuverlässig bestimmt werden konnte. Danach wurden keine weiteren Browseraktionen oder alternativen Browsersteuerungen ausgeführt.

Daher wurden die korrigierten SVGs nicht abschliessend vollständig visuell nachgeprüft. Die neun Topologie-/Anzahlkombinationen sind automatisiert geprüft, aber nicht sämtlich im Browser visuell abgenommen. Die lokale Prüfübersicht `/tests/renderer/gallery.html` steht dafür bereit. Mobile Ansicht, vollständiger Tastaturdurchlauf aller Controls, Screenreader-Verhalten und weitere Browser sind nicht praktisch geprüft.

Die mathematische Engine und der Generator wurden für die Integration nicht verändert. Eine vollständige IEC-Normprüfung, Hervorhebungen, Pfeile und interaktive Bauteile sind nicht Bestandteil dieser Abnahme.
