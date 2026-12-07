# ElectroLab – Aufgaben und Antwortbewertung

Die fachlichen Anforderungen stehen in der [Spezifikation](SPECIFICATION.md). Aufgabenmodell, Generator und Bewertung sind reine TypeScript-Module ohne DOM, Persistenz oder zusätzliche Laufzeitbibliothek. Numerische Referenzen stammen aus der unveränderten [Engine](ENGINE.md).

## Öffentliche Einstiege

```ts
import { generateTask, seededRandom } from './src/generator';
import { getTaskView } from './src/tasks';
import { assessAnswer, getSolution } from './src/assessment';

const random = seededRandom(42);
const generated = generateTask({
  profile: 'entry',
  category: 'basic-calculation',
  quantity: 'resistance',
}, random);

if (!generated.ok) throw new Error(generated.error.message);

const task = generated.task;
const view = getTaskView(task); // An eine spätere Oberfläche weitergeben.
const grade = assessAnswer(task, { format: 'numeric', text: '3,0' });
// Hier: { status: 'correct', code: 'MATCH' }.
const solution = getSolution(task); // Nur bei angeforderter Erklärung verwenden.
```

Die Lernendenansicht dieses Beispiels enthält:

```ts
{
  format: 'numeric',
  id: 'entry-v1/basic/b-c/ohm-r',
  category: 'basic-calculation',
  prompt: 'Berechnen Sie den Widerstand.',
  givens: [
    { quantity: 'voltage', value: 6, unit: 'V' },
    { quantity: 'current', value: 2, unit: 'A' },
  ],
  target: { quantity: 'resistance', unit: 'Ω' },
}
```

## Datenmodell

`Task` ist eine diskriminierte Union mit `format: 'choice' | 'numeric'`. Der Bereich `learner` enthält ausschliesslich Aufgabenstellung, Kennung, Kategorie und sichtbare Fachangaben. `assessment` enthält den passenden Antwortschlüssel bzw. SI-Referenzwert, Toleranz, Erklärung oder Lösungsschritte und bei numerischen Aufgaben die Engine-Provenienz. Der gesamte `Task` wird zur Bewertung aufbewahrt; die Oberfläche verwendet `getTaskView(task)`.

Auswahlaufgaben besitzen Optionen mit stabilen IDs und genau einer richtigen Antwort-ID. Die Reihenfolge der Optionen ist kein Bestandteil des fachlichen Antwortschlüssels. Numerische Ziele und Angaben verwenden eine physikalische Grösse (`voltage`, `current`, `resistance`, `power`), gegebenenfalls eine Komponenten-ID, einen Wert und eine Einheit. Ohne Komponenten-ID ist die Gesamtschaltung bzw. der Kontext der Grundberechnung gemeint.

Bei Grundberechnungen steht das vollständige Einzelwiderstandsmodell nur in `assessment.provenance`. So können U oder R gesucht sein, ohne den entsprechenden Modellparameter versehentlich sichtbar zu machen. Bei Schaltungsberechnungen sind sämtliche Widerstände und die Quellenspannung gegeben; dort enthält `learner.circuit` genau dieses Engine-Modell. Bereits sichtbare Parameter und direkt an der Quelle bekannte Teilspannungen werden nicht als Ziel verwendet.

`assessment.solution` ist eine beliebig lange Folge strukturierter `SolutionStep`-Objekte. Jeder Schritt beschreibt eine Beziehung, ihre Eingangswerte und ihren Ausgangswert. Die Typen verlangen nicht, dass alle Eingänge bereits unter `learner.givens` stehen: Bei späteren mehrstufigen Aufgaben können sie aus vorherigen Lösungsschritten stammen. Nur der aktuelle Generator prüft für das Einstiegsprofil, dass eine Grundbeziehung mit den sichtbaren Angaben genügt. `getSolution` liefert diese Schritte bzw. die Begründung einer Auswahlantwort; die spätere Formatierung gehört nicht zu Etappe 2.

Die Typen sind schreibgeschützt; die Objekte werden nicht zur Laufzeit eingefroren. Eigenständig erstellte Aufgaben müssen fachlich konsistente Angaben und gültige Bewertungsdaten enthalten. Ein Parser für unbekannte Aufgaben-JSON-Daten ist nicht Teil dieser API. Kategorie und Antwortformat sind getrennt: Zusätzliche Kategorien für Verständnis, Prognose, Diagnose und Transfer können später passende Formate verwenden.

## Einstiegsangebot

| Kategorie | Varianten |
| --- | --- |
| `knowledge` – Grundwissen | 24 Fragen: je vier zu Grössenbezeichnung, Formelzeichen, ausgeschriebener Einheit und Einheitenzeichen; sechs Formelauswahlen; zwei Serien-/Parallelgesetzmässigkeiten |
| `basic-calculation` – Grundberechnungen | Vier Zahlensätze mit je sechs Ziel-/Formelkombinationen: U, I, R aus dem ohmschen Gesetz sowie P, U, I aus der Leistungsbeziehung; insgesamt 24 Varianten |
| `circuit-calculation` – Schaltungsberechnungen | 20 Zahlensätze mit insgesamt 180 Zielvarianten; Einzelwiderstand, Serie und Parallel mit zwei bis vier Widerständen sowie beide gemischten Grundformen mit drei Widerständen |

Die [Zahlenvorlagen](../src/generator/templates.ts) bilden das endliche Angebot. Für drei und vier parallele Widerstände werden zunächst gleiche Werte verwendet. Die gemischten Formen sind R1 + (R2 parallel R3) sowie R1 parallel (R2 + R3). Der Renderer unterstützt sämtliche Generatorvorlagen. Die Engine bleibt in Anzahl und Verschachtelung unbeschränkt durch diesen Pool.

Alle elektrischen Werte des Pools sind positiv, höchstens 100 SI-Einheiten gross und ganz- oder halbzahlig. Die Prüfung umfasst Gesamt- und Komponentenwerte sowie die nötigen arithmetischen Zwischenwerte der vorgesehenen Lösung. Die Zweier-Parallelschaltung verwendet die Produkt-/Summenformel; die gleichwertigen drei oder vier Parallelwiderstände erlauben R_ges = R / n. Ein kuratiertes Zahlenpaar ersetzt keine Prüfung des gesamten erforderlichen Rechenwegs.

Schaltungsaufgaben ergänzen bei Bedarf Engine-Hilfswerte, z. B. den Gesamtwiderstand für den Gesamtstrom oder Spannung und Strom für eine Teilwiderstandsleistung. Gemischte Gesamtwiderstände werden im Einstieg aus gegebener Quellenspannung und vorgegebenem Gesamtstrom bestimmt. Das prüft die einzelne Grundbeziehung, noch keine selbstständige Netzreduktion.

Die Engine liefert sämtliche numerischen Referenzen. Gegebene Widerstandsparameter werden aus dem validierten Modell übernommen. Der Generator prüft die Einhaltung des Zahlenprofils und bereinigt nur für die Darstellung minimale Gleitkommaabweichungen auf den zuvor geprüften Ganz-/Halbwert. `referenceSI` bleibt ungerundet. Erklärungen verwenden Engine-Ergebnisse und führen keine zweite Referenzberechnung aus.

Arithmetischer Anspruch, Massvorsätze, Schaltungskomplexität, Rechenaufwand, Hilfestellungen und kognitiver Anspruch sind unabhängige Erweiterungsrichtungen. Auch Zielgrösse und Antwortformat sind eigenständige Eigenschaften. Es gibt dafür noch kein allgemeines Regelwerk oder weiteres Profil; insbesondere wird das Vorhandensein aller Hilfsgrössen nicht als allgemeine Aufgabenanforderung festgeschrieben.

## Generierung und Reproduzierbarkeit

`generateTask(request, random): GenerationResult` unterstützt folgende Filter:

- `profile: 'entry'` ist verpflichtend.
- `category`, `format`, `quantity`, `topology` und `resistorCount` sind optional.
- Topologien heissen `single`, `series`, `parallel`, `series-parallel` und `parallel-series`.
- `previousTaskId` schliesst den unmittelbar vorherigen fachlichen Inhalt aus, sofern passende Alternativen bestehen. Eine andere Optionsreihenfolge zählt nicht als neuer Inhalt.

Ohne weitere Filter wird gleichverteilt unter passenden Varianten gewählt, nicht gleichverteilt unter Kategorien. Die Oberfläche wählt Kategorien ausdrücklich und filtert Schaltungsaufgaben nach Topologie und Anzahl. Es gibt keine versteckte Generatorhistorie; für eine Folge wird dieselbe Zufallsquelle weiterverwendet und die letzte Kennung übergeben.

`seededRandom(seed)` liefert eine Mulberry32-Zufallsquelle. Der Seed muss eine sichere Ganzzahl sein und wird auf 32 Bit normalisiert. Gleicher Seed, gleiche Aufrufreihenfolge und Filter einschliesslich vorheriger Kennung erzeugen beim gleichen Poolstand dieselben Aufgaben und Optionsreihenfolgen. Die Kennungen beginnen mit `entry-v1`; inhaltliche Änderungen bestehender Fälle erfordern eine bewusste Nachführung der Kennungen bzw. Poolversion. Metadatenkennungen sind keine darzustellenden Aufgabentexte.

`GenerationResult` enthält entweder `{ ok: true, task }` oder `{ ok: false, error }`. Fehlercodes sind `NO_MATCHING_TASK`, `INVALID_RANDOM_SOURCE`, `ENGINE_REJECTED_CASE` und `UNSUITABLE_ENTRY_VALUES`. Eine injizierte Zufallsquelle muss endliche Werte aus `[0, 1)` liefern. Es gibt keine unbegrenzte Wiederholungssuche oder stillschweigende Ersatzaufgabe; Konfigurations- und Enginefehler sind keine falschen Lernendenantworten.

## Antwortbewertung

`assessAnswer(task, answer): AssessmentResult` erwartet entweder `{ format: 'choice', optionId }` oder `{ format: 'numeric', text }`.

| Status | Codes und Bedeutung |
| --- | --- |
| `correct` | `MATCH` |
| `incorrect` | `VALUE_MISMATCH` oder `OPTION_MISMATCH`: syntaktisch gültige, fachlich falsche Antwort |
| `invalid` | `FORMAT_MISMATCH`, `EMPTY_INPUT`, `INVALID_NUMBER`, `NON_FINITE_NUMBER` oder `UNKNOWN_OPTION` |

Die Rückgabe enthält keine Referenzlösung und keine Vermutung über eine Fehlvorstellung. Eine spätere Oberfläche kann die Codes in sachliche Hinweise übersetzen und weitere Versuche ermöglichen. Erklärungen werden separat über `getSolution(task)` abgerufen.

`parseNumericInput(text)` prüft die ganze Zeichenfolge. Erlaubt sind Dezimalzahlen mit optionalem Vorzeichen, führende/nachfolgende Leerzeichen und entweder Dezimalkomma oder Dezimalpunkt. Beispiele: `2`, `2,5`, `2.5`, `.5`, `-2`. Eine negative Zahl ist syntaktisch gültig und bei positivem Sollwert falsch. Nicht erlaubt sind Einheiten, Gruppentrennzeichen, Ausdrücke, Exponenten, gemischte Trennzeichen oder ein unvollständiger Dezimalteil wie `2,`. `1,000` bedeutet ausdrücklich die Dezimalzahl 1; `1'000` ist kein zulässiges Zahlenformat.

Die numerische Bewertung verwendet die ungerundete Referenz mit absoluter Toleranz 0.005 Anzeigeeinheiten, einschliesslich der Grenzen und zuzüglich minimaler Gleitkommatoleranz. Auch genauere richtige Antworten werden akzeptiert, die Eingabe wird nicht vorgerundet. Alle implementierten Anzeigeeinheiten haben SI-Faktor 1. Eine spätere Massvorsatzumrechnung gehört an diese Schnittstelle. Die Engine-Toleranzen zur physikalischen Konsistenz werden nicht für die Antwortbewertung wiederverwendet.

## Tests und Grenzen

Die Tests prüfen jede freigegebene Variante vollständig, alle Zahlenvorlagen gegen unabhängige Gesamtreferenzen und die öffentliche Engine, Zielabdeckung, sichtbare Angaben und die benötigten Zwischenergebnisse. Ergänzend werden 100 Aufgaben je Topologie/Anzahl, Reproduzierbarkeit, Wiederholungsvermeidung und alle möglichen richtigen Auswahlpositionen geprüft. Eingabeformate, falsche/ungültige Antworten, Toleranzgrenzen sowie getrennte Lösungen sind separat getestet. `npm test` führt auch alle bisherigen Engine-Tests aus; `npm run build` prüft die Typen einschliesslich Tests.

Freie Formeleingaben, Einheiten im Antwortfeld, Massvorsätze, allgemeine Schwierigkeitsregeln, adaptive Auswahl und selbstständige mehrstufige Einstiegsaufgaben sind nicht enthalten. Die [Oberfläche und der SVG-Renderer](RENDERER.md) verwenden die Aufgabenansicht und die strukturierten Lösungen über die beschriebenen Schnittstellen; sie sind keine Bestandteile des Generators oder der Antwortbewertung.
