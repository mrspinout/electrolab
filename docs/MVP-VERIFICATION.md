# ElectroLab – Prüfung des ersten Prototyps

Stand: 7. Dezember 2026. Die letzten Abschnitte dokumentieren die Abschlussoptimierungen und die Vorbereitung der Veröffentlichung. Die vorherigen Abschnitte dokumentieren die ursprüngliche Integration und damalige technische Einschränkungen.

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

## Damals offene Prüfungen der ursprünglichen Integration

Der direkte Browser-Tab-Zugriff war nicht verfügbar. Der Ersatz über die native Windows-Oberfläche war bei Fenstern und Auswahlmenüs instabil. Anschliessend sperrte das Computer-Use-Werkzeug weitere Zugriffe, weil die aktuelle Browser-URL unter Windows nicht zuverlässig bestimmt werden konnte. Danach wurden keine weiteren Browseraktionen oder alternativen Browsersteuerungen ausgeführt.

Daher wurden die korrigierten SVGs nicht abschliessend vollständig visuell nachgeprüft. Die neun Topologie-/Anzahlkombinationen sind automatisiert geprüft, aber nicht sämtlich im Browser visuell abgenommen. Die lokale Prüfübersicht `/tests/renderer/gallery.html` steht dafür bereit. Mobile Ansicht, vollständiger Tastaturdurchlauf aller Controls, Screenreader-Verhalten und weitere Browser sind nicht praktisch geprüft.

Die mathematische Engine und der Generator wurden für die Integration nicht verändert. Eine vollständige IEC-Normprüfung, Hervorhebungen, Pfeile und interaktive Bauteile sind nicht Bestandteil dieser Abnahme.

## Nachprüfung der MVP-Verbesserungen vom 7. Dezember 2026

Nach der praktischen Beurteilung des ersten MVP durch den Projektverantwortlichen wurden die Quellenkonvention, Leitungsführung, Fachsprache/Indizes, Auswahloptionen und das zusätzliche Analyseprofil überarbeitet.

Automatisiert geprüft:

- `npm test`: 1'351 Tests in 13 Testdateien erfolgreich. Separate strikte TypeScript-Prüfung (`tsc --noEmit`) und Produktions-Build (`npm run build`) erfolgreich; keine zusätzlichen Abhängigkeiten.
- Alle 20 Zahlenfälle und neun Topologie-/Anzahlvarianten erhalten korrekte grafische Verbindungen. Die Tests rekonstruieren die Leitergeometrie einschliesslich Bauteilanschlüssen und prüfen Kurzschlüsse/Kreuzungen zwischen unterschiedlichen Knoten. Umgekehrte Anschlüsse, Quellenpolarität, ID-Wechsel und parametrierte Abstände bleiben abgedeckt.
- Die schulische quadratische Quelle mit G/Gleichstromzeichen und sichtbarer Bezeichnung G1 ist mit unveränderter interner ID V1 abgesichert. SVG-Beschriftungen werden maskiert und Bauteilnummern tiefgestellt.
- Alle 180 Schaltungszielvarianten sind in beiden Profilen verfügbar. Jede Analysevariante hat keine zusätzlichen sichtbaren Angaben; alle Lösungsoperanden sind gegeben oder zuvor hergeleitet. Die Rechenbeziehungen, Einheiten, Engine-Resultate und Ganz-/Halbwerte bis 100 werden geprüft, einschliesslich Produkt/Summe bei Parallelreduktion.
- Unabhängig hergeleitete vollständige Referenzwege prüfen die Leistungsaufnahme an R3 in beiden gemischten Grundformen. Reproduzierbarkeit, korrekte/falsche/ungültige Bewertung und Reset beim Profilwechsel sind geprüft.
- Sichere Indexformatierung und alle bisherigen Engine-, Generator-, Bewertungs- und UI-Zustandstests werden gemeinsam ausgeführt. Die Engine und Bewertungslogik bleiben unverändert.

Browserprüfung dieses Änderungsstands: **nicht ausgeführt**. Der Browserzugriff meldete «The browser access host is unavailable». Bereits beim Auswählen des bestehenden ElectroLab-Chromefensters stoppte die native Computersteuerung mit «could not determine the current browser URL on Windows with enough confidence to enforce policy». Danach erfolgten keine weiteren Browseraktionen oder Umgehungsversuche. Die früheren Bedienprüfungen oben belegen deshalb keine Sichtprüfung dieses neuen Änderungsstands.

Offen bleiben die visuelle Prüfung aller neuen Layouts, beider Profile und der mehrstufigen Lösungsansicht, schmale/mobile Ansicht, vollständige Tastaturbedienung und assistive Ausgabe. Die lokale Layoutgalerie bleibt unter `/tests/renderer/gallery.html` verfügbar; die Funktionsprüfung erfolgt über die normale lokale Vorschau.

## Abschlussoptimierungen und Browserregressionen

Nach dem erfolgreichen unabhängigen Review wurden ausschliesslich Darstellung, mobile Bedienung und die Browser-Testabdeckung optimiert. Fachlicher Pool, Engine, Generator, Bewertung, SVG-Geometrie und Aufgabenprofile wurden für diesen Auftrag nicht verändert.

Aktuell ausgeführte Prüfungen:

- `npm test`: 1'351 Tests in 13 Testdateien erfolgreich.
- `npm run test:e2e`: acht Tests erfolgreich in installiertem Google Chrome **158.0.8127.38**, headless unter Windows, mit Playwright **1.65.2**. Der erfolgreiche Lauf dauerte rund elf Sekunden und beendete den eigenen Testserver anschliessend automatisch.
- `npm run typecheck` und `npm run build`: erfolgreich; die strikte Prüfung umfasst auch Browser-Tests und Playwright-Konfiguration.
- Auswahlantworten: fehlende und falsche Auswahl, Korrektur im selben Aufgabenobjekt, Erklärung auf Abruf und Rücksetzung durch «Neue Aufgabe».
- Zahlenantworten: leere/falsche Eingabe, Dezimalkomma, Prüfung per Enter und Button, erneuter Versuch, Lösungsabruf und neue Aufgabe. Die Referenzfälle sind bewusst aus dem bekannten Zahlenpool gewählt.
- Profil-, Topologie- und Kategorienwechsel löschen Eingabe, Feedback und Lösung. Im Analyseprofil fehlen weiterhin zusätzliche Hilfsangaben; eine gemischte Leistungsaufgabe zeigt neun logisch geordnete Schritte und akzeptiert 4,5 W.
- Die lange Lösung liegt als eigener Bereich unter dem gesamten Arbeitsbereich. Bounding-Box-Prüfungen sichern ausreichende Breite und unveränderte Positionen von Schaltbild und Antwortspalte beim Öffnen. Fokus und Scrollposition bleiben im geprüften Desktopfall erhalten.
- Bei **320 × 844** und **390 × 844** Pixeln bleiben alle Kategorienamen einzeilig und ohne Überlauf. Die Seite hat keinen horizontalen Überlauf; das Schaltbild behält seine Mindestbreite. Tab erreicht den benannten Schaltbildbereich, Rechts-/Linkspfeil verschieben dessen sichtbaren Ausschnitt, Tab führt weiter zu Antwortfeld, Prüfen und Lösungsabruf. Die native Radioauswahl per Leertaste ist ebenfalls geprüft.
- Der reguläre Anwendungseinstieg und die Galerie mit allen neun Schaltungsvarianten wurden im Browser geladen. Die übrigen Abläufe verwenden dieselbe Anwendung mit ihrer vorhandenen injizierbaren Zufallsquelle in einer reinen Entwicklungs-Fixtur. Es gibt keine Testschalter oder zusätzliche Referenzdaten im Produkt.

Tatsächlich visuell betrachtet wurden die von Chrome erzeugten Screenshots aller neun Topologien, beider kleinen Bildschirmbreiten und des neunstufigen Desktop-Lösungswegs. Quellenzeichen, Knoten, Beschriftungen, Kategorienamen und Formeldarstellung zeigten dabei keine erkennbaren Darstellungsfehler. Screenshots liegen lokal im ignorierten `test-results/`; es werden keine pixelgenauen Referenzbilder gepflegt.

Die frühere Einschränkung des nativen Computer-Use-Zugangs verhinderte diese ausdrücklich beauftragten, separaten Playwright-Tests nicht. Beim ersten Lauf in der Sandbox blockierte deren Prozessbeschränkung das Beenden des eigenen Testservers. Nach gezielter Bereinigung dieses Testprozesses lief die korrigierte Suite ausserhalb der Sandbox vollständig und mit erfolgreichem automatischem Aufräumen. Die bestehende Live-Vorschau auf Port 5173 blieb erhalten; der Testserver verwendete ausschliesslich Port 4174.

Verbleibende Grenzen: Die kleinen Ansichten wurden als Chrome-Viewports mit Tastatureingaben geprüft, nicht auf physischen Mobilgeräten oder mit Touch-Gesten. Firefox, Safari/WebKit, Screenreader und ein vollständiger manueller Tastaturdurchlauf aller Controls wurden nicht geprüft. Die acht Regressionen ergänzen die fachlichen Tests und die abgeschlossene unabhängige Beurteilung, ersetzen aber keine vollständige Browser-/Gerätematrix. Für den Browser-Testbefehl wird installiertes Google Chrome benötigt.

## Vorbereitung der Veröffentlichung v0.1.0

Der manuelle [Pages-Workflow](../.github/workflows/deploy-pages.yml) und der [Veröffentlichungsprozess](DEPLOYMENT.md) wurden vorbereitet. Es wurde kein Workflow auf GitHub ausgelöst, keine GitHub-Einstellung geändert und kein Commit, Push oder Git-Tag erstellt.

Lokal geprüft unter Windows mit Node.js 26.14.0:

- Reproduzierbare Installation mit `npm ci` aus der abschliessenden Lockdatei erfolgreich. Eine für die Testkonfiguration nötige reine Entwicklungsabhängigkeit `@types/node` ist ergänzt; Anwendungscode und Gestaltung blieben unverändert.
- Alle 1'351 Modultests in 13 Dateien, die strikte TypeScript-Prüfung und der normale Produktions-Build erfolgreich.
- Je acht Browser-Regressionen mit installiertem Chrome 158.0.8127.38 und mit `CI=true`/Playwright Chromium Headless Shell 159.0.8154.6 erfolgreich. Der zweite Lauf prüft die CI-Browserauswahl auf Windows, nicht die Linux-Systempakete des GitHub-Runners.
- Der endgültige Workflow besteht `actionlint` 1.7.12. Der Prüfer wurde ausserhalb der Projektabhängigkeiten aus dem offiziellen Release geladen und vor Ausführung anhand seiner SHA-256-Prüfsumme geprüft.
- Die tatsächlich im Workflow stehenden Branch-/Tag-Prüfungen wurden lokal mit acht zulässigen bzw. abzulehnenden Kombinationen ausgeführt. Der Versionsabgleich akzeptiert v0.1.0 mit den bestehenden Paket-/Lockfile-Versionen und verweigert eine abweichende Tagversion. Die Checkout-/Tag-Commit-Zuordnung kann erst mit einem vorhandenen Release-Tag auf GitHub vollständig geprüft werden; lokal wurde dafür kein Tag erzeugt.
- `npm run build -- --base /electrolab/` erfolgreich. Der gebaute Stand wurde über `vite preview` unter `/electrolab/` in Headless-Chrome geladen: JavaScript, CSS und Favicon jeweils HTTP 200, keine JavaScript-Seitenfehler, Aufgabenwechsel und Lösungsabruf erfolgreich. `dist/` enthält keine `src/`- oder `tests/`-Verzeichnisse.
- Anschliessend wurde der normale Build für `/` wiederhergestellt. Der lokale Entwicklungsserver läuft weiterhin unter `http://127.0.0.1:5173/`.

Noch nicht ausgeführt: ein tatsächlicher Ubuntu-24.04-Workflowlauf auf GitHub, Pages-Artefaktübertragung, OIDC-/Umgebungsfreigabe und öffentliche Seitenauslieferung. Diese Prüfungen gehören zur späteren manuellen Veröffentlichung und wurden nicht durch lokale Erfolge als erledigt markiert.
