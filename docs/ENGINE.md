# ElectroLab – Engine-Schnittstelle

Die Engine berechnet stationäre Gleichstromnetzwerke mit genau einer idealen Spannungsquelle und endlichen, positiven ohmschen Widerständen. Sie unterstützt vollständig serien-/parallelreduzierbare Netzwerke ohne feste Begrenzung von Widerstandsanzahl oder Verschachtelung. Der Umfang künftiger Generatoren und Renderer kann kleiner sein. Die fachlichen Anforderungen stehen in der [Spezifikation](SPECIFICATION.md).

## Öffentliche Schnittstelle

Importiere `analyzeCircuit` und die benötigten Typen ausschliesslich aus `src/engine/index.ts`. Der Aufruf ist synchron und deterministisch, verändert seine Eingabe nicht und benötigt weder Browser noch DOM. Erwartbare Modell-, Topologie- und Zahlenbereichsfehler werden zurückgegeben, nicht als Ausnahme geworfen.

```ts
import { analyzeCircuit } from './src/engine';
import type { Circuit } from './src/engine';

const circuit: Circuit = {
  nodes: ['0', 'p', 'm'],
  components: [
    {
      id: 'V1', kind: 'voltageSource',
      positiveNodeId: 'p', negativeNodeId: '0', voltageV: 12,
    },
    {
      id: 'R1', kind: 'resistor',
      fromNodeId: 'p', toNodeId: 'm', resistanceOhm: 2,
    },
    {
      id: 'R2', kind: 'resistor',
      fromNodeId: 'm', toNodeId: '0', resistanceOhm: 4,
    },
  ],
};

const result = analyzeCircuit(circuit);
// Typ: AnalysisResult = Erfolg mit CircuitSolution oder Fehler mit EngineError.
if (result.ok) {
  console.log(result.value.totalCurrentA); // 2
} else {
  console.error(result.error.category, result.error.code, result.error.message);
}
```

Für dieses Beispiel ist die erfolgreiche Rückgabe:

```ts
{
  ok: true,
  value: {
    referenceNodeId: '0',
    nodeVoltagesV: { '0': 0, p: 12, m: 8 },
    equivalentResistanceOhm: 6,
    totalCurrentA: 2,
    totalPowerW: 24,
    components: {
      V1: { voltageV: 12, currentA: -2, powerW: -24 },
      R1: { voltageV: 4, currentA: 2, powerW: 8 },
      R2: { voltageV: 8, currentA: 2, powerW: 16 },
    },
  },
}
```

## Modell und Einheiten

- `Circuit.nodes` deklariert eindeutige, nicht leere Knoten-IDs. `Circuit.components` enthält die diskriminierte Union `Resistor | VoltageSource`; auch die Komponenten-IDs sind untereinander eindeutig. Beide ID-Räume sind unabhängig.
- Anschlüsse referenzieren deklarierte Knoten. Gemeinsame Knoten-IDs stellen ideale elektrische Verbindungen dar. Es gibt keine zusätzlichen Drahtkomponenten, Koordinaten oder Layoutvorgaben im fachlichen Modell.
- Spannung und Widerstand werden als Zahlen in V bzw. Ω angegeben. Ergebniswerte stehen in V, A, Ω und W, ohne Einheitenstrings oder Rundung. Zahlenpools, Anzeigeeinheiten und Aufgabenschwierigkeit gehören ausserhalb der Engine.
- Der Minuspol der Quelle ist stets das Referenzpotential 0 V. Es gibt dafür keinen konfigurierbaren Eingabeparameter. `referenceNodeId` benennt den tatsächlichen Bezugsknoten im Ergebnis; sein Name muss nicht `0` sein.
- Die öffentlichen Eingabe- und Ergebnistypen sind schreibgeschützt. Die Ergebnisobjekte werden nicht zur Laufzeit eingefroren. Die API nimmt einen typisierten `Circuit` entgegen; ein allgemeiner Parser für unbekanntes JSON ist nicht enthalten.
- `components` enthält die Ergebnisse aller deklarierten Komponenten nach ihrer ID; `nodeVoltagesV` enthält alle deklarierten Knoten. Die Reihenfolge von Objekteigenschaften ist kein fachlicher Bestandteil des Vertrags.

## Vorzeichen

Bei einem Widerstand gilt `voltageV = Potential(fromNodeId) − Potential(toNodeId)`; `currentA` bezieht sich auf dieselbe Richtung. Werden nur seine Anschlüsse vertauscht, wechseln beide Vorzeichen, während `powerW = voltageV · currentA` positiv bleibt.

Bei der Quelle wird Spannung vom positiven zum negativen Anschluss gemessen; ihr passiver Bezugsstrom zeigt ebenfalls vom positiven zum negativen Anschluss. Eine liefernde Quelle hat deshalb negative Werte für `currentA` und `powerW`. `totalCurrentA` ist dagegen der positive abgegebene Quellenstrom; `totalPowerW` ist die positive aufgenommene Lastleistung. Innerhalb der Gleitkommagenauigkeit ist sie gleich der Summe der Widerstandsleistungen und dem negativen Wert der Quellenleistung.

## Fehler

`AnalysisResult` unterscheidet über `ok` zwischen `{ ok: true, value }` und `{ ok: false, error }`. `EngineError` enthält eine Kategorie, einen maschinenlesbaren Code, eine verständliche englische Meldung und bei Bedarf `componentId` oder `nodeId`. Eine spätere UI kann Meldungen anhand des Codes übersetzen.

| Kategorie | Bedeutung und Codes |
| --- | --- |
| `invalid-model` | Verletzt das Eingabemodell: `INVALID_NODE_ID`, `DUPLICATE_NODE_ID`, `INVALID_COMPONENT_ID`, `DUPLICATE_COMPONENT_ID`, `MISSING_NODE`, `INVALID_RESISTANCE`, `INVALID_SOURCE_VOLTAGE`, `MISSING_SOURCE`, `SOURCE_SHORT_CIRCUIT`, `DISCONNECTED_CIRCUIT`. Ein idealer Quellenkurzschluss ist physikalisch widersprüchlich. Getrennte Schaltungsteile und unbenutzte deklarierte Knoten sind im vereinbarten Eingabeformat unzulässig, ohne grundsätzlich physikalisch unmöglich zu sein. |
| `unsupported-topology` | `UNSUPPORTED_TOPOLOGY`: Das gesamte Widerstandsnetz ist zwischen den Quellenpolen nicht serien-/parallelreduzierbar. Dazu gehören allgemeine Brücken, offene Lasten, Sackzweige, angehängte Schleifen und überbrückte Widerstände. Diese werden nicht stillschweigend weggelassen. `UNSUPPORTED_SOURCE_COUNT`: Mehr als eine Quelle; ihre gegenseitige Verträglichkeit wird nicht analysiert. |
| `numerical-failure` | `NUMERICAL_RANGE`: Ein elektrischer Wert liegt ausserhalb des zuverlässig unterstützten Gleitkommabereichs, oder die berechneten Werte erfüllen die numerischen Konsistenzprüfungen nicht. Dazu gehören Überlauf, Unterlauf, subnormale Werte und zu starke Auslöschung bei Potentialdifferenzen. Diese Fehler sind keine ungültigen physikalischen Parameter und keine nicht unterstützte Topologie. |

## Interne Berechnung und Grenzen

`validate.ts` prüft das Modell und den Zusammenhang. `reduce.ts` bildet aus dem Widerstandsgraphen einen binären Reduktionsbaum. Gleiche Endknoten kennzeichnen parallele Teilgruppen; innere Knoten mit genau zwei Zweigen erlauben eine Serienreduktion. Die Quellenanschlüsse werden dabei nicht entfernt. Nur eine vollständige Reduktion aller Widerstände zu einer Verbindung der Quellenpole gilt als unterstützt.

`solve.ts` verteilt die Quellenspannung auf dem Baum zurück. Innerhalb einer Seriengruppe wird der gemeinsame Strom unter Berücksichtigung der Anschlussrichtungen direkt an beide Kinder weitergegeben; er wird nicht aus einem bereits gerundeten Spannungsabfall erneut durch Division bestimmt. Bei Parallelgruppen wird der gemeinsame Spannungswert weitergegeben und daraus der jeweilige Zweigstrom berechnet.

Das interne Ergebnis von `analyzeCircuitInternal` enthält neben der öffentlichen Lösung den Reduktionsbaum sowie eine Zuordnung aller Baumknoten zu ihren Spannungen, Strömen und Leistungen. Jeder Baumknoten hält seinen Ersatzwiderstand; Original-IDs und Anschlussrichtungen bleiben erhalten. Dieser interne Einstieg wird nicht über `index.ts` exportiert und ist noch kein stabiler Vertrag für Erklärungstexte. `numerics.ts` bündelt die internen Regeln für Zahlenbereich und relative Konsistenzprüfungen.

Die Traversierung verwendet einen expliziten Stapel und keine rekursiven JavaScript-Funktionsaufrufe. Die einfache Graphreduktion benötigt im ungünstigen Fall quadratische Laufzeit in der Widerstandsanzahl und linearen Speicher; es gibt keine künstliche Grössenbegrenzung. Für sehr grosse Netze kann später eine effizientere Verwaltung der reduzierbaren Gruppen nötig werden.

Gerechnet wird mit JavaScript-`number` (IEEE-754), ohne fachliche Zwischenrundung; die unvermeidliche Gleitkommarundung bleibt bestehen. Die Parallelformel vermeidet unnötige Überläufe durch Widerstandsprodukte und Kehrwerte. Für die numerische Unterstützung gelten folgende Grenzen:

- Quellenspannung, Eingangs- und Ersatzwiderstände sowie die Beträge aller Gruppen- und Komponentenwerte für Spannung, Strom und Leistung müssen endlich und mindestens `2 ** -1022` (etwa `2.225e-308`) sein. Subnormale Werte werden konservativ abgelehnt, auch wenn ein Einzelfall noch genau berechenbar wäre. So werden insbesondere stark gerundete Ersatzwiderstände nicht zur Grundlage inkonsistenter Gesamtgrössen.
- Dasselbe gilt für positive Knotenpotentiale; allein der Bezugsknoten hat exakt 0 V. Ein erforderlicher positiver Wert darf nicht zu null unterlaufen.
- Vor einer erfolgreichen Rückgabe werden das ohmsche Gesetz, die Übereinstimmung von Komponentenspannungen und Knotenpotentialdifferenzen, die Strombilanz an jedem Knoten einschliesslich der Quelle sowie die gesamte Leistungsbilanz geprüft. Die relative Toleranz beträgt `1e-10`, ohne feste absolute Toleranz. Ein Vergleich mit einem tatsächlich verlorenen Spannungsabfall wird deshalb nicht durch eine absolute Toleranz verdeckt.
- Auch bei normalen Eingangsgrössen kann die Engine eine Schaltung numerisch zurückweisen, etwa wenn ein winziger Spannungsabfall zwischen zwei grossen, fast gleichen Potentialen nicht zuverlässig dargestellt werden kann. Es gibt weder eine Zusage für sämtliche endlichen Zahlenkombinationen noch eine mathematische Fehlergarantie aus diesen Konsistenzprüfungen.

Die numerischen Grenzen hängen von den SI-Zahlenwerten ab, nicht vom späteren Zahlenpool des Generators. Allgemeine Knotenanalyse, weitere Quellen, zusätzliche Bauelemente und ein Schaltungseditor sind nicht implementiert.

## Prüfung

`npm test` führt Vitest einmalig in einer Node-Umgebung aus. `npm run build` prüft TypeScript einschliesslich der Tests und erzeugt den Vite-Produktions-Build. Die Engine-Tests verwenden unabhängige Referenzen, Kirchhoffsche Beziehungen und Leistungsbilanz, Skalierungs- und Orientierungsprüfungen, nicht reihenfolgeerhaltende ID-Umbenennungen, Modell- und Topologiefehler sowie Zahlenbereichsfälle. Numerische Regressionen decken subnormale Ersatzwiderstände, gerundete Serienabfälle, Zweigunterläufe bei noch normalen Gesamtgrössen und verlorene Potentialdifferenzen ab.

Referenzwerte werden mit relativer Toleranz `1e-11` ohne feste absolute Untergrenze verglichen. Für Auslöschungsreste wie Kirchhoff-Summen wird ausdrücklich die physikalische Grössenskala ihrer Summanden angegeben. Ein Ergebnis null kann dadurch nicht als korrekter, sehr kleiner Referenzwert bestehen. Die grosse verschachtelte Referenz enthält 1'001 Widerstände in 500 alternierenden Ebenen.
