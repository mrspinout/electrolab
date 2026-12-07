# ElectroLab – SVG-Renderer und Oberfläche

Der Renderer verwendet das knotenbasierte [Engine-Modell](ENGINE.md), die Oberfläche die Datenverträge aus [Aufgaben und Bewertung](TASKS.md). Die fachlichen Anforderungen stehen in der [Spezifikation](SPECIFICATION.md).

## Renderer-Schnittstelle

```ts
import { renderCircuitSvg, layoutCircuit } from './src/renderer';

const drawing = renderCircuitSvg(circuit, {
  idPrefix: 'exercise-circuit',
  rowGap: 110,
  branchSpan: 300,
});
if (drawing.ok) {
  // drawing.svg: vollständiges SVG; drawing.layout: getrennte geometrische Daten.
} else {
  // drawing.error.code und .message beschreiben den Darstellungsfehler.
}
```

`Circuit` enthält ausschliesslich gegebene Modellparameter. Die Funktion erhält keine Engine-Ergebnisse, Aufgabenbewertung oder Referenzwerte und berechnet keine elektrischen Grössen. Die Oberfläche reicht nur `getTaskView(task).circuit` weiter; Grundberechnungen haben bewusst kein sichtbares vollständiges Schaltungsmodell.

Der Renderer liefert `{ ok: true, svg, layout }` oder einen typisierten Fehler: `INVALID_CIRCUIT`, `UNSUPPORTED_LAYOUT` oder `INVALID_LAYOUT_OPTIONS`. Ein eigener Aufruf von `layoutCircuit` liefert ausschliesslich die Layoutdaten. Es gibt keine Browser-/DOM-Abhängigkeit und keine zusätzliche Bibliothek.

## Vorlagen und Konnektivität

Unterstützt werden die neun Generatorvarianten: Einzelwiderstand, Serie und Parallel mit jeweils zwei bis vier Widerständen sowie R1 + (R2 parallel R3) und R1 parallel (R2 + R3). Die Erkennung folgt den tatsächlichen Anschlüssen. Komponenten-IDs und Array-Reihenfolge bestimmen weder Serienreihenfolge noch Parallelanordnung; vertauschte Widerstandsanschlüsse und Quellenpolarität bleiben erhalten. Bei elektrisch gleichwertigen parallelen Zweigen wird nur ihre grafische Reihenfolge deterministisch nach ID gewählt.

`layout.ts` erzeugt Komponentenpositionen mit geordneten Anschlüssen, rechtwinklige Leiterzüge mit Knoten-ID und sichtbare Verbindungspunkte. Diese Daten werden nicht in das elektrische Modell geschrieben. Parallele Zweige stehen senkrecht zwischen gemeinsamen oberen und unteren Leitungen. Die beiden gemischten Formen verwenden ebenfalls diese Anordnung; der Serienwiderstand der Serie-/Parallelform liegt direkt in der oberen Zuleitung. Reine Serieschaltungen bilden einen einfachen Rechteckumlauf mit den Widerständen rechts und der Quelle links. Es gibt keine versetzten seitlichen Rückführungen.

Die Gleichspannungsquelle folgt der schulischen Konvention: Quadrat mit G, darunter eine durchgezogene Linie über einer unterbrochenen Linie. Plus und Minus stehen ausserhalb des Quadrats an den zugehörigen Anschlüssen. Widerstände sind rechteckig, Leitungen ausdrücklich ungefüllt. Das ist eine vereinbarte Unterrichtsdarstellung ohne Behauptung vollständiger IEC-Normkonformität.

`rowGap` ist der vertikale Reihenabstand (100–300 SVG-Einheiten), `branchSpan` die horizontale Basisspanne (280–700). Der Abstand paralleler Zweige beträgt 0.6 · `branchSpan`; die Quelle hat links einen eigenen Platz. Standardwerte sind 110 und 300. Die ViewBox passt sich an Topologie und Anzahl an. `idPrefix` erlaubt mehrere zugängliche SVGs im selben Dokument ohne kollidierende Titel-/Beschreibungs-IDs; Aufrufende müssen dafür unterschiedliche Präfixe wählen.

Jedes Bauteil trägt seinen gegebenen Wert in V oder Ω. Die interne Quellen-ID `V1` erscheint sichtbar als `G1`, auch in der textlichen Beschreibung; sonstige IDs bleiben erhalten. Bauteilnummern werden im SVG mit tiefgestelltem `tspan` dargestellt. Die elektrische Identität und `data-component-id="V1"` bleiben unverändert. Kleine gegebene Werte werden nicht auf null gerundet. SVG-Text und Attribute werden maskiert. `title` und `desc` bieten eine textliche Alternative mit Anschlüssen und Werten. Komponenten- und Knotenkennungen bleiben als `data-*`-Attribute verfügbar; zusammen mit den geordneten Anschlüssen bereitet das spätere Hervorhebungen, Richtungs-/Spannungspfeile und Interaktionen vor. Diese Erweiterungen sind nicht implementiert.

Die Vorlagen sind für kurze Bauteilbezeichnungen und die kompakten Werte des Generatorpools gestaltet. Eine automatische Beschriftungskollisionserkennung für beliebige lange Fremdbezeichnungen gehört nicht zum MVP. Andere Netzwerke oder mehr als vier Widerstände werden als nicht unterstütztes Layout zurückgewiesen; das schränkt die Engine nicht ein.

## Oberfläche und Integration

- `ui/state.ts`: reine Zustandsübergänge für Kategorie-/Schaltungswahl, neue Aufgaben, Antworten, Bewertung und Lösungsabruf. Generator und Bewertung werden über ihre öffentlichen Einstiege verwendet.
- `ui/format.ts`: deutschsprachige Rückmeldungen und Formatierung gespeicherter Lösungsschritte. Formeln, eingesetzte Werte und Ergebnisse werden dargestellt, ohne eine zweite Referenzlösung zu berechnen.
- `ui/app.ts`: DOM-Anbindung, native Formulare, Fokusführung und SVG-Einbettung. Aufgaben-Markup erhält nur die Lernendenansicht; Lösungsdaten werden erst beim ausdrücklichen Abruf angefordert und eingefügt.
- `main.ts`: Zusammensetzen der Anwendung; `style.css`: responsive Gestaltung. Die Vite-Beispielinhalte sind entfernt.

Die drei Kategorien sind über native Buttons erreichbar. Der Schaltungswähler bietet die neun Varianten und «Zufall», daneben steht die einfache Profilauswahl «Grundlagen festigen» / «Schaltungen analysieren». Bei «Zufall» wird zunächst gleichverteilt eine Kombination aus Topologie und Anzahl gewählt, danach eine passende Generatoraufgabe im gewählten Profil. Für die anderen Kategorien gilt weiterhin das Einstiegsprofil; die Schaltungsprofilwahl bleibt bei einem Kategorienwechsel erhalten. Es gibt keine Punkte, Rangliste oder Speicherung von Antworten. Die Engine und Antwortbewertung bleiben unverändert; die Profil- und Lösungsdaten kommen über die erweiterte Generator-/Aufgabenschnittstelle.

Formularübermittlung prüft Antworten über `assessAnswer`, bei Zahlen auch durch Enter. Feedback unterscheidet korrekt, falsch und ungültig durch Text und Farbe. Nach Bearbeitung der Eingabe wird die vorherige Rückmeldung gelöscht. Weitere Versuche bleiben möglich, ein bereits aufgerufener Lösungsweg bleibt dabei sichtbar. Neue Aufgabe, Kategorien-, Schaltungs- und Profilwechsel löschen Antwort, Rückmeldung und Lösungsanzeige vollständig.

Erklärungen und Lösungswege stehen in einem eigenen, beschrifteten Bereich unterhalb des gesamten Arbeitsbereichs, ausserhalb der Antwortspalte. Die Schritte bleiben in ihrer fachlichen Reihenfolge untereinander; ihre Textbreite ist für gute Lesbarkeit begrenzt. Beim Öffnen werden weder Schaltbild noch Antwortfeld neu gerendert, und der Fokus bleibt auf dem auslösenden Button. Es gibt keine automatische Scrollbewegung oder Animation. Auf schmalen Bildschirmen passt sich derselbe Lösungsbereich an die verfügbare Breite an.

Auswahloptionen haben keine zusätzlichen A–D-Buchstaben. Aufgaben und Formeln werden als maskierter Text mit gezielt erzeugtem Index-Markup eingebettet, nicht als beliebiges HTML interpretiert. Teilgrössen erscheinen beispielsweise als U mit Index 2, Gesamtgrössen mit Index ges und Gruppenwerte mit Index 2,3. Der Lösungsweg benennt die zugehörige Gruppe ausdrücklich. Antwortfeld, Angaben und Lösung verwenden dieselbe Notation; Aufgabenformulierungen unterscheiden Spannung an, Strom durch und Leistungsaufnahme am Widerstand.

Native Labels, Radiofelder, sichtbare Fokusrahmen und eine Live-Region unterstützen die Tastaturbedienung. Ein Profilwechsel setzt den Fokus wieder auf die Profilauswahl. Bis 600 Pixel stehen die Kategorien untereinander und ihre Namen bleiben ungeteilt. Auf schmalen Bildschirmen stehen Diagramm und Antwortbereich untereinander. Die UI setzt abhängig von der Layoutbreite eine unveränderte Mindestbreite für das SVG, damit breite Vierer-Parallelschaltungen lesbar bleiben. Nur die Schaltbildfläche kann horizontal rollen; sie ist mit Tab fokussierbar, als benannter Bereich ausgezeichnet und durch einen Pfeiltastenhinweis beschrieben. Das Scrollen mit Links-/Rechtspfeil verwendet die native Browserfunktion, ohne eigene Tastenbehandlung oder Fokusfalle. Der Renderer selbst enthält keine bildschirmabhängigen Layoutregeln. Die vorhandenen Browserprüfungen und ihre Grenzen stehen im [Prüfprotokoll](MVP-VERIFICATION.md).

## Lokale Prüfung

`npm run dev` startet die Vorschau. Die nur im Entwicklungsserver verfügbare Seite `/tests/renderer/gallery.html` stellt alle neun Layoutvorlagen nebeneinander für eine manuelle Sichtprüfung dar; sie ist kein Bestandteil des Produktions-Builds.

Automatisierte Tests prüfen alle Zahlenvorlagen, sichtbare Leiterverbindungen, ungewollte Kreuzungen, umgekehrte Anschlüsse, Parameterabstände, maskierte Bezeichnungen und die Beschränkung der SVG-Werte auf Modellparameter. UI-Tests prüfen Bewertung, Wiederholungen, alle Auswahlvarianten, Rücksetzungen und Formatierung sämtlicher Aufgabenlösungen. Sie ersetzen keine vollständige visuelle oder assistive Prüfung.

`npm run test:e2e` ergänzt acht repräsentative Playwright-Tests in `tests/e2e/practice.spec.ts`. Eine kleine Entwicklungs-Fixtur verwendet das echte `mountApp` mit dessen vorhandener injizierbarer Zufallsquelle und festem Rückgabewert 0.99. So sind die ausgewählten Aufgaben reproduzierbar, ohne Testschalter im Produkt oder Referenzlösungen im DOM. Ein zusätzlicher Test öffnet den regulären Anwendungseinstieg. Bei Änderungen am Pool müssen die bewusst gewählten Referenzfälle nachgeführt werden.

`playwright.config.ts` startet Vite ausschliesslich auf `127.0.0.1:4174`, getrennt von der Live-Vorschau. `--bypass-lock` erlaubt die zweite Vite-Instanz desselben Projekts; `--strictPort` und `reuseExistingServer: false` verhindern die Verwendung eines fremden Servers auf diesem Testport. Der Server wird nach dem Lauf beendet. Lokal wird Google Chrome headless mit einem isolierten temporären Profil verwendet; kein Zugriff auf persönliche Browserfenster oder Browserprofile. Bei gesetztem `CI` verwendet dieselbe Suite den zur Playwright-Version passenden Chromium Headless Shell. Der [Pages-Workflow](DEPLOYMENT.md) installiert ihn mit den benötigten Linux-Systempaketen und verlangt erfolgreiche Browser-Prüfungen vor dem Deployment. Die Entwicklungs-Fixtur und Galerie sind nicht Teil des Produktions-Builds.

Die Browser-Testabhängigkeit ist `@playwright/test` (mit `playwright` und `playwright-core` als Abhängigkeiten). Sie bringt Browsersteuerung, wartende Assertions und Serververwaltung mit, sodass kein DOM-Mock oder weiterer Test-Runner-Aufbau nötig ist. Lokal ist kein Browserdownload erforderlich, CI installiert ausschliesslich den passenden Headless-Browser. `@types/node` stellt die Typen für die Node-basierte Konfiguration bereit. Vitest bleibt für den fachlichen Kern zuständig. Es gibt keine zusätzliche Laufzeitabhängigkeit, Container-Infrastruktur oder Screenshot-Golden-Dateien. Screenshots für die Sichtprüfung und Fehlerdiagnose liegen im ignorierten `test-results/`.
