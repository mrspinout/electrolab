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

`layout.ts` erzeugt Komponentenpositionen mit geordneten Anschlüssen, rechtwinklige Leiterzüge mit Knoten-ID und sichtbare Verbindungspunkte. Diese Daten werden nicht in das elektrische Modell geschrieben. Die Quelle wird mit Kreis und expliziter Polarität dargestellt, Widerstände mit Rechtecken. Leitungen sind ausdrücklich ungefüllt; ein Regressionstest verhindert schwarze SVG-Füllflächen. Es wird IEC-orientierte Symbolik verwendet, ohne eine vollständige Normkonformitätsprüfung zu behaupten.

`rowGap` ist der Reihenabstand (100–300 SVG-Einheiten), `branchSpan` die Zweigspanne (280–700). Standardwerte sind 110 und 300. Die ViewBox passt sich an Topologie und Anzahl an. `idPrefix` erlaubt mehrere zugängliche SVGs im selben Dokument ohne kollidierende Titel-/Beschreibungs-IDs; Aufrufende müssen dafür unterschiedliche Präfixe wählen.

Jedes Bauteil trägt seine ursprüngliche ID und den gegebenen Wert in V oder Ω. Kleine gegebene Werte werden nicht auf null gerundet. SVG-Text und Attribute werden maskiert. `title` und `desc` bieten eine textliche Alternative mit Anschlüssen und Werten. Komponenten- und Knotenkennungen bleiben als `data-*`-Attribute verfügbar; zusammen mit den geordneten Anschlüssen bereitet das spätere Hervorhebungen, Richtungs-/Spannungspfeile und Interaktionen vor. Diese Erweiterungen sind nicht implementiert.

Die Vorlagen sind für kurze Bauteilbezeichnungen und die kompakten Werte des Generatorpools gestaltet. Eine automatische Beschriftungskollisionserkennung für beliebige lange Fremdbezeichnungen gehört nicht zum MVP. Andere Netzwerke oder mehr als vier Widerstände werden als nicht unterstütztes Layout zurückgewiesen; das schränkt die Engine nicht ein.

## Oberfläche und Integration

- `ui/state.ts`: reine Zustandsübergänge für Kategorie-/Schaltungswahl, neue Aufgaben, Antworten, Bewertung und Lösungsabruf. Generator und Bewertung werden über ihre öffentlichen Einstiege verwendet.
- `ui/format.ts`: deutschsprachige Rückmeldungen und Formatierung gespeicherter Lösungsschritte. Formeln, eingesetzte Werte und Ergebnisse werden dargestellt, ohne eine zweite Referenzlösung zu berechnen.
- `ui/app.ts`: DOM-Anbindung, native Formulare, Fokusführung und SVG-Einbettung. Aufgaben-Markup erhält nur die Lernendenansicht; Lösungsdaten werden erst beim ausdrücklichen Abruf angefordert und eingefügt.
- `main.ts`: Zusammensetzen der Anwendung; `style.css`: responsive Gestaltung. Die Vite-Beispielinhalte sind entfernt.

Die drei Kategorien sind über native Buttons erreichbar. Der Schaltungswähler bietet die neun Varianten und «Zufall». Bei «Zufall» wird zunächst gleichverteilt eine Kombination aus Topologie und Anzahl gewählt, danach eine passende Generatoraufgabe. Es gibt keine Punkte, Rangliste oder Speicherung von Antworten. Engine, Generator, Aufgabenmodell und Bewertung bleiben unverändert.

Formularübermittlung prüft Antworten über `assessAnswer`, bei Zahlen auch durch Enter. Feedback unterscheidet korrekt, falsch und ungültig durch Text und Farbe. Nach Bearbeitung der Eingabe wird die vorherige Rückmeldung gelöscht. Weitere Versuche bleiben möglich, ein bereits aufgerufener Lösungsweg bleibt dabei sichtbar. Neue Aufgabe, Kategorien- und Schaltungswechsel löschen Antwort, Rückmeldung und Lösungsanzeige vollständig.

Native Labels, Radiofelder, sichtbare Fokusrahmen und eine Live-Region unterstützen die Tastaturbedienung. Auf schmalen Bildschirmen stehen Diagramm und Antwortbereich untereinander. Die Schaltbildfläche kann horizontal rollen, damit die Beschriftungen lesbar bleiben; sie ist auch mit der Tastatur fokussierbar. Die vorhandenen Browserprüfungen und ihre Grenzen stehen im [Prüfprotokoll](MVP-VERIFICATION.md).

## Lokale Prüfung

`npm run dev` startet die Vorschau. Die nur im Entwicklungsserver verfügbare Seite `/tests/renderer/gallery.html` stellt alle neun Layoutvorlagen nebeneinander für eine manuelle Sichtprüfung dar; sie ist kein Bestandteil des Produktions-Builds.

Automatisierte Tests prüfen alle Zahlenvorlagen, sichtbare Leiterverbindungen, ungewollte Kreuzungen, umgekehrte Anschlüsse, Parameterabstände, maskierte Bezeichnungen und die Beschränkung der SVG-Werte auf Modellparameter. UI-Tests prüfen Bewertung, Wiederholungen, alle Auswahlvarianten, Rücksetzungen und Formatierung sämtlicher Aufgabenlösungen. Sie ersetzen keine vollständige visuelle oder assistive Prüfung.
