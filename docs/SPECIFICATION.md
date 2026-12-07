# ElectroLab – Projektspezifikation

Diese Spezifikation beschreibt den vereinbarten Umfang und die Abnahmekriterien. Muss-Anforderungen sind für den MVP verbindlich. Kann-Anforderungen sind nur bei geringem zusätzlichem Aufwand vorgesehen und keine Voraussetzung für dessen Abnahme.

## 1. Ziel und Abgrenzung

Der MVP ist ein eigenständig nutzbarer, einfacher Übungstrainer für elektrische Grundgrössen, grundlegende Gesetzmässigkeiten und Gleichstrom-Widerstandsschaltungen. Er dient zugleich als erster Integrationsnachweis einer wiederverwendbaren Elektrotechnik-Engine.

Zielgruppe: Lernende der beruflichen Grundbildung, insbesondere Automatikerinnen und Automatiker EFZ, beim Einüben der elektrotechnischen Grundlagen nach deren Einführung im Unterricht. Der Trainer ersetzt weder die fachliche Einführung noch praktische Messungen und Transferaufgaben.

Der MVP ist erfolgreich, wenn Lernende im Browser fortlaufend neue, fachlich korrekte Aufgaben lösen, ihre Antworten überprüfen und bei Bedarf einen Lösungsweg einsehen können. Die physikalische Berechnung muss auch unabhängig von dieser Oberfläche ausführbar und testbar sein.

## 2. Fachlicher Umfang

### 2.1 Schaltungsmodell

- Stationärer Gleichstrom; genau eine ideale Spannungsquelle mit positiver Quellenspannung; ideale Leitungen; ausschliesslich lineare ohmsche Widerstände mit endlichen, positiven Widerstandswerten.
- Beschreibe die Schaltung durch eindeutige Komponenten- und Knoten-IDs, Anschlüsse sowie elektrische Parameter. Verbundene ideale Leiter entsprechen demselben elektrischen Knoten. Grafische Positionen gehören nicht in das physikalische Modell.
- Das Referenzpotential liegt im MVP am Minuspol der Spannungsquelle. Für Widerstände gilt die passive Vorzeichenkonvention bezogen auf ihre geordneten Anschlüsse; für die Quelle ist zwischen Bezugsstrom vom Plus- zum Minuspol und abgegebenem Gesamtstrom zu unterscheiden.

Die folgende Einstufung unterscheidet Generator und Renderer. Die Engine unterstützt unabhängig davon vollständig serien-/parallelreduzierbare Widerstandsnetzwerke ohne künstliche Grenze für Widerstandsanzahl oder Verschachtelungstiefe.

| Topologie | Generator | Renderer im MVP |
| --- | --- | --- |
| Einzelwiderstand | Muss | Muss |
| Zwei Widerstände in Serie | Muss | Muss |
| Zwei Widerstände parallel | Muss | Muss |
| Drei bis vier Widerstände in Serie oder parallel | Muss | Muss |
| R1 in Serie mit der Parallelschaltung aus R2 und R3 | Muss | Muss |
| R1 parallel zur Serieschaltung aus R2 und R3 | Muss | Muss |

Alle Generatorvorlagen gehören auch zum vereinbarten Rendererumfang von Etappe 3. Die Oberfläche bietet Einzelwiderstand, Serie und Parallel mit jeweils zwei bis vier Widerständen sowie beide gemischten Formen mit drei Widerständen an. «Zufall» wechselt zwischen diesen neun Kombinationen aus Topologie und Anzahl. Die Engine bleibt davon unabhängig erweiterbar.

Das knotenbasierte Schaltungsmodell ist unabhängig vom Berechnungsverfahren und von Layoutvorlagen. Die Engine verwendet intern eine Serien-/Parallelreduktion mit anschliessender Rückverteilung von Spannungen und Strömen. Der Reduktionsbaum und die ungerundeten Betriebswerte seiner Teilgruppen bleiben intern für spätere Lösungswege zugänglich; eine öffentliche Erklärungsschnittstelle gehört nicht zu Etappe 1. Allgemeine, nicht reduzierbare Netzwerke erfordern später ein weiteres Berechnungsverfahren.

### 2.2 Berechnungsgrössen und Gesetzmässigkeiten

| Grösse | Formelzeichen | SI-Einheit |
| --- | --- | --- |
| Spannung | U | V |
| Stromstärke | I | A |
| Widerstand | R | Ω |
| Leistung | P | W |

Die Engine berechnet bei gegebenen Widerständen und gegebener Quellenspannung:

- Gesamtwiderstand, Gesamtstrom und gesamte aufgenommene Lastleistung.
- Spannung, Stromstärke und Leistung jedes Widerstands.

Es gelten das ohmsche Gesetz U = R · I, die Kirchhoffschen Gesetze und P = U · I. Die Engine soll diese Beziehungen unabhängig von der grafischen Darstellung anwenden. Die Summe der Widerstandsleistungen entspricht der abgegebenen Quellenleistung. Der Gesamtwiderstand ist aus Sicht der Spannungsquelle definiert.

Die Berechnung arbeitet intern mit ungerundeten SI-Werten. Sie ist weder auf ganzzahlige Werte noch auf die Zahlenpools oder Schwierigkeitsregeln des Generators beschränkt. Ungültige Modelle (z. B. nicht endliche Parameter, Widerstände ≤ 0, Quellenkurzschluss, fehlende Knoten oder getrennte Modellteile), gültige, aber nicht unterstützte Topologien und numerische Bereichsfehler werden mit unterscheidbaren, typisierten Fehlern behandelt. Die Modellvalidierung bewertet die Vorgaben dieses Eingabeformats; getrennte Stromkreise sind damit keine allgemeine Aussage über physikalische Unmöglichkeit.

Brückennetzwerke, offene Lasten, Sackzweige und überbrückte Widerstände werden derzeit als nicht unterstützte Topologien abgelehnt und nicht stillschweigend vereinfacht. Mehrere Spannungsquellen werden als nicht unterstützte Quellenkonfiguration zurückgewiesen; ihre gegenseitige physikalische Verträglichkeit wird nicht analysiert. Ideale Unterbrüche und Kurzschlüsse sind keine eigenständigen Komponenten des Solvers im MVP. Berechnet wird mit JavaScript-Gleitkommazahlen. Subnormale elektrische Werte, Über-/Unterläufe und numerisch inkonsistente Ergebnisse werden als Zahlenbereichsfehler zurückgewiesen; die konkreten numerischen Grenzen und Konsistenzprüfungen sind in der [Engine-Schnittstelle](ENGINE.md) beschrieben.

### 2.3 Aufgabenkategorien

Folgende Kategorien sind Muss-Anforderungen im MVP:

| Kategorie | Inhalt und Antwortformat |
| --- | --- |
| Grundwissen | Physikalische Grösse, Formelzeichen, ausgeschriebene Einheit und Einheitenzeichen sauber unterscheiden. Formelauswahl zu U = R · I und P = U · I; gleiche Ströme in Serie und gleiche Spannungen an parallelen Zweigen erkennen. Genau eine richtige Auswahlantwort. |
| Grundberechnungen | Aus U = R · I jeweils U, R oder I bestimmen; aus P = U · I jeweils P, U oder I bestimmen. Zwei gegebene Grössen, numerische Eingabe mit vorgegebener Einheit; kein Schaltbild nötig. |
| Schaltungsberechnungen | Gesamt- und Teilgrössen einer gegebenen Widerstandsschaltung bestimmen; numerische Eingabe mit vorgegebener Einheit. |

Die Formelauswahl gehört zum Grundwissen. Sie prüft das Erkennen einer passenden Formel, nicht das selbstständige algebraische Umformen. Freie Formeleingaben und ein symbolischer Formelparser sind nicht erforderlich. Numerisch unbekannte Spannungen und Widerstände sind bei Grundberechnungen bereits enthalten: Ein vollständiger Einzelwiderstandsfall wird mit der Engine berechnet, anschliessend werden nur die gewählten Angaben freigegeben. Das vollständige Modell bleibt dabei im Bewertungsbereich.

Bei Schaltungsberechnungen sind alle Widerstandswerte und die Quellenspannung gegeben; jeweils eine weitere Grösse wird abgefragt. Je nach Schaltung:

| Schaltung | Mögliche gesuchte Grössen |
| --- | --- |
| Einzelwiderstand | I, P |
| Serieschaltung | R_ges, I_ges, U_i, I_i, P_i, P_ges |
| Parallelschaltung | R_ges, I_ges, I_i, P_i, P_ges |
| Beide einfachen gemischten Formen | R_ges, I_ges, I_i, P_i, P_ges; U_i nur an Widerständen, die nicht direkt an beiden Quellenpolen liegen |

Dabei bezeichnet i einen vorhandenen Widerstand. Keine trivialen Abfragen bereits sichtbarer Werte. Für «Grundlagen festigen» (`entry`) werden bei Bedarf zusätzliche, von der Engine berechnete Zwischengrössen angegeben: z. B. R_ges für die Berechnung von I_ges oder U und I für eine Leistungsberechnung. Die gesuchte Grösse muss damit durch Anwendung einer Grundbeziehung bestimmbar sein. «Schaltungen analysieren» (`analysis`) verwendet denselben Schaltungs- und Zielgrössenpool ohne vorgegebene Hilfsgrössen. Die benötigten Zwischenwerte werden selbstständig hergeleitet; der auf Abruf verfügbare Lösungsweg enthält alle dafür erforderlichen Beziehungen und Ergebnisse. Einfache Aufgaben können auch dort mit einer Beziehung lösbar sein.

Die Vollständigkeit der Hilfsangaben ist eine Eigenschaft des Einstiegsprofils, keine Vorgabe des allgemeinen Aufgabenmodells. Dieses erlaubt eine beliebige Folge von Lösungsschritten, deren Eingänge auch aus vorherigen Schritten stammen dürfen. Teilgruppen dürfen in Lösungsschritten ausdrücklich referenziert werden. Kategorie und Antwortformat sind getrennt, sodass später Verständnis-, Prognose-, Diagnose- und Transferaufgaben ergänzt werden können. Eine spätere Kategorie muss nicht auf Zahlenantworten beschränkt sein. Schaltungsaufgaben mit unbekannten Modellparametern bleiben eine Erweiterung.

## 3. Aufgabengenerator und Antwortbewertung

Der Generator wählt aus einem endlichen Katalog freigegebener Varianten. Alle numerischen Referenzen und zusätzlich angegebenen berechneten Hilfsgrössen stammen aus der öffentlichen Engine-Schnittstelle, auch bei Grundberechnungen. Widerstandsparameter sind gegebene Werte des validierten Modells. Es gibt keine zweite numerische Lösungsimplementierung im Generator oder in der UI und keinen Zugriff auf private Reduktionsbäume. Grundwissensfragen stammen aus einem fachlich geprüften Katalog mit eindeutigen Antwortschlüsseln; dafür ist kein Schaltungsmodell nötig.

- Beide Profile müssen konsequent ohne Taschenrechner lösbar sein. Verwende einen kuratierten Pool gezielt abgestimmter Zahlenkombinationen statt unabhängig gezogener Spannungen und Widerstände. Die elektrischen Werte sind positiv, höchstens 100 SI-Einheiten gross und ganzzahlig oder halbzahlig. Prüfe auch die nötigen arithmetischen Zwischenwerte: Für zwei Parallelwiderstände wird die Produkt-/Summenformel verwendet; bei drei bis vier Parallelwiderständen nutzt der Pool gleiche Widerstandswerte und R_ges = R / n. Keine periodischen Resultate und kein erforderlicher Rundungsschritt. Diese Grenzen gelten nicht für die Engine oder das allgemeine Aufgabenmodell.
- Verwende in beiden Profilen ausschliesslich V, A, Ω und W, auch in Schaltbildern und Lösungswegen. Keine Massvorsätze und keine Einheitenumrechnung durch die Lernenden.
- Variiere Aufgabeninhalte, gesuchte Grössen und geeignete Zahlenkombinationen. Keine unmittelbar identische Folgeaufgabe, sofern der konfigurierte Pool Alternativen bietet. Auswahlfragen dürfen nicht allein über die Position der richtigen Antwort lösbar sein.
- Aufgaben werden mit einer injizierten Zufallsquelle erzeugt; eine Seed-Hilfsfunktion ermöglicht reproduzierbare Folgen. Gleicher Seed, gleiche Filter, gleicher Poolstand und gleiche Aufrufreihenfolge erzeugen dieselben Aufgaben einschliesslich Antwortreihenfolge. Auswahlantworten werden mit Fisher-Yates gemischt. Es gibt keine versteckte Zufallsquelle und keine unbegrenzten Suchschleifen.
- Aufgaben sind eigenständige typisierte Datenobjekte mit getrennten Lernenden- und Bewertungsbereichen. `getTaskView` gibt ausschliesslich die Lernendenansicht zurück. Referenzwert, Antwortschlüssel, Provenienz und Lösungen bleiben im Bewertungsbereich. Grundberechnungen enthalten dort das vollständige Modell; nur bei Schaltungsberechnungen mit gegebenen Modellparametern ist es auch in der Lernendenansicht vorhanden. Aufgabenstellung und sichtbare Angaben dürfen weder die Zielgrösse noch versehentliche Formel- oder Ergebnishinweise enthalten. Grafische Layoutinformationen gehören nicht zum Aufgabenmodell.

Beispiele geeigneter Kombinationen für Schaltungsberechnungen (idealisierte Rechenmodelle, keine Bauteildimensionierung):

| Schaltung | Vorgaben | Einfach berechenbare Resultate |
| --- | --- | --- |
| Einzelwiderstand | 12 V; 6 Ω | I = 2 A; P = 24 W |
| Serie | 12 V; R1 = 2 Ω; R2 = 4 Ω | R_ges = 6 Ω; I_ges = 2 A; U1 = 4 V; U2 = 8 V; P1 = 8 W; P2 = 16 W; P_ges = 24 W |
| Parallel | 12 V; R1 = 3 Ω; R2 = 6 Ω | R_ges = 2 Ω; I1 = 4 A; I2 = 2 A; I_ges = 6 A; P1 = 48 W; P2 = 24 W; P_ges = 72 W |

Die Wahl einfacher Zahlen ersetzt nicht die Profilregeln nach Abschnitt 2.3: eine selbstständig anzuwendende Grundbeziehung mit Hilfsangaben im Einstieg, bei Bedarf mehrere Beziehungen ohne Hilfsangaben im Analyseprofil.

### Spätere Schwierigkeitsdimensionen

Arithmetischer Anspruch, Massvorsätze/Einheitenumrechnung, Schaltungskomplexität (Topologie und Widerstandsanzahl), Rechenaufwand, Hilfestellungen und kognitiver Anspruch sind grundsätzlich unabhängige Dimensionen. Auch Zielgrösse und Antwortformat sollen unabhängig wählbar bleiben, soweit fachlich sinnvoll. Eine komplexere Schaltung erfordert nicht automatisch schwierigere Zahlen, weniger Hilfe oder einen höheren kognitiven Anspruch. Diese Eigenschaften gehören zu Aufgabengenerierung und Präsentation, nicht zum Solver. Die beiden Schaltungsprofile unterscheiden Hilfestellungen und notwendigen Rechenaufwand bei gleichem Zahlenpool. Ein allgemeines Schwierigkeitsregelwerk wird nicht implementiert.

### Einheiten und Toleranz

Bei numerischen Aufgaben wird die Anzeigeeinheit gemäss Einstiegsprofil eindeutig vorgegeben; die Lernenden geben nur den Zahlenwert ein. Spätere Umrechnungen aus SI-Einheiten sind zentral an der Anzeige-/Bewertungsschnittstelle vorzusehen. Kein automatisches Erraten der gemeinten Einheit.

Die Einstiegsergebnisse sind exakt mit höchstens zwei Nachkommastellen darstellbar; eine Rundungsaufforderung ist dafür nicht nötig. Für die numerische Bewertung gilt eine absolute Toleranz von 0.005 Anzeigeeinheiten um den ungerundeten Referenzwert zuzüglich minimaler Gleitkommatoleranz. Auch genauere richtige Eingaben sind zulässig. Positive Zielwerte dürfen nicht zu 0.00 gerundet werden. Anzeige- und Toleranzregeln sind getrennt von der physikalischen Berechnung zu testen; die Engine rundet nicht.

Akzeptiere Dezimalpunkt und Dezimalkomma sowie ein optionales Vorzeichen. Die gesamte Eingabe wird geprüft: Leere, gemischte Trennzeichen, nicht numerische und nicht endliche Eingaben sind ungültig und werden nicht als fachlich falsch gewertet. Tausendertrennzeichen, Einheiten, Exponentialschreibweise und arithmetische Ausdrücke gehören nicht zum MVP. Punkt und Komma bedeuten ausschliesslich Dezimaltrennzeichen. Auswahlantworten werden anhand der Antwort-ID ohne numerische Toleranz bewertet; eine fehlende oder unbekannte Auswahl-ID ist ungültig. Eine syntaktisch gültige falsche Zahl bleibt fachlich falsch. Rückgaben enthalten sachliche Codes für korrekt, falsch oder ungültig; sie unterstellen keine Fehlvorstellungen und liefern Lösungen nicht automatisch mit.

## 4. Benutzeroberfläche und Ablauf

Eine responsive HTML/CSS-Seite, desktoporientiert, auch auf kleineren Bildschirmen nutzbar. Keine Anmeldung und keine Serverkommunikation für die Übungsfunktion.

1. Eine der drei Aufgabenkategorien wählen: Grundwissen, Grundberechnungen oder Schaltungsberechnungen. Nur für Schaltungsberechnungen zusätzlich eine konkrete Kombination aus Topologie und Anzahl oder «Zufall» sowie «Grundlagen festigen» oder «Schaltungen analysieren» wählen. «Zufall» bezeichnet die zufällige Auswahl und ist von einer gemischten Widerstandsschaltung zu unterscheiden.
2. Aufgabe mit klarer Fragestellung und gegebenen Informationen anzeigen; bei Schaltungsberechnungen mit Schaltbild, bei Auswahlfragen mit Antwortoptionen.
3. Zahlenwert mit sichtbarer Einheit eingeben oder genau eine Antwortoption auswählen; Antwort per Button und bei Zahlenaufgaben auch mit Enter prüfen.
4. Sachliche Rückmeldung: korrekt, noch nicht korrekt oder ungültige Eingabe. Erneute Versuche ermöglichen.
5. Auf Abruf einen vollständigen, fachlich nachvollziehbaren Lösungsweg mit Formeln, eingesetzten Werten und Ergebnissen bzw. eine Begründung der korrekten Auswahl anzeigen. Der Bereich liegt unterhalb des gesamten Arbeitsbereichs und ausserhalb der schmalen Antwortspalte. Die logische Schrittfolge bleibt erhalten; das Öffnen verändert weder Schaltbild noch Antwortspalte und verschiebt den Fokus nicht. Jeder Operand muss gegeben oder zuvor hergeleitet sein. Keine verdeckten Berechnungsschritte und keine Vermutung über den tatsächlichen Lösungsweg des Lernenden.
6. Neue Aufgabe erzeugen und vorherige Eingaben, Lösung und Rückmeldungen zurücksetzen. Dasselbe gilt bei Kategorie-, Topologie- und Profilwechsel.

Gestaltung: ruhig, reduziert, modern, gut lesbar; klare visuelle Hierarchie und ausreichender Kontrast. Feedback darf nicht allein durch Farbe codiert sein. Eingabefeld, Antwortauswahl und Schaltflächen sind per Tastatur bedienbar. Auswahloptionen enthalten nur das Bedienelement und den Antwortinhalt, keine zusätzlichen Buchstaben. Teil- und Gesamtgrössen werden mit typografisch tiefgestellten Indizes dargestellt, konsistent in Frage, Angaben, Antwortfeld und Lösungsweg. Keine Punkte, Level, Animationen oder Fortschrittsspeicherung im MVP.

Bei kleinen Bildschirmbreiten, insbesondere 320 und 390 Pixeln, bleiben Kategorienamen ungeteilt und ohne Überlauf lesbar. Die Schaltbildfläche muss per Tab erreichbar und mit Links-/Rechtspfeil horizontal verschiebbar sein; Tab verlässt den Bereich regulär. Die Mindestbreite der Schaltbilder bleibt zugunsten lesbarer Beschriftungen erhalten.

## 5. Schaltungsdarstellung

SVG mit rechteckigen, IEC-orientierten Widerständen und der vereinbarten schulischen Quellenkonvention: Quadrat mit G und darunter dem Gleichstromzeichen (durchgezogene Linie über unterbrochener Linie). Die Quelle trägt sichtbar G1 und eindeutige Polaritätszeichen; ihre interne Komponenten-ID V1 bleibt erhalten. Diese Darstellung ist keine Behauptung vollständiger IEC-Normkonformität. Leitungen sind orthogonal, Verbindungspunkte eindeutig.

- Jeder Widerstand trägt seine eindeutige Bezeichnung und den gegebenen Wert, die Quelle ihre Spannung.
- Verbindungen, Knoten und Komponenten müssen mit dem Schaltungsmodell übereinstimmen. Keine versehentlichen Kurzschlüsse durch grafische Leitungsführung oder irreführende Kreuzungen.
- Parallele Zweige stehen senkrecht zwischen gemeinsamen oberen und unteren Verbindungsleitungen. Vermeide unnötige Versätze, Schleifen und Richtungswechsel; gemischte Formen verwenden dieselbe klare Zweiganordnung.
- Für die wenigen unterstützten Topologien sind feste Layoutvorlagen zulässig. Eine automatische Layout-Engine ist nicht erforderlich.
- Die Vorlagen werden aus tatsächlichen Anschlüssen erkannt, nicht aus Bauteilnamen oder Array-Reihenfolgen. Layoutdaten enthalten geordnete Komponentenanschlüsse, Leiterzüge und Knotenpositionen getrennt vom elektrischen Modell. Reihenabstand und Zweigspanne sind parametrierbar.
- Stabile Komponenten- und Knotenkennungen im SVG bereiten spätere Hervorhebungen, Pfeile und Interaktionen vor. Diese Funktionen gehören noch nicht zum MVP.
- Einheiten, Bezeichnungen und Werte bleiben auch bei kleinerer Darstellung lesbar. Sinnvolle textliche Alternativbeschreibung des Schaltbilds vorsehen.
- Die Oberfläche verwendet nur `getTaskView`; der Renderer erhält ausschliesslich deren vollständig gegebenes `Circuit`, niemals Bewertung oder Engine-Lösung. Auf schmalen Bildschirmen darf allein die Schaltbildfläche horizontal rollen, um Beschriftungen lesbar zu halten.

## 6. Technische Architektur

TypeScript, Vite, HTML/CSS, SVG; Vitest für fachliche Tests, ergänzend Playwright für wenige repräsentative Browser-Regressionen mit lokal installiertem Google Chrome bzw. Playwrights Chromium Headless Shell in CI. Playwright und die Node-Typdefinitionen für die Testkonfiguration sind ausschliesslich Entwicklungsabhängigkeiten. Kein zusätzliches UI-Framework, Backend oder Game-Engine im MVP.

Vorgeschlagene Struktur (anpassbar, wenn die Modulgrenzen erhalten bleiben):

```text
src/
  engine/      # Schaltungsmodell, Validierung, Solver, physikalische Grössen
  tasks/       # gemeinsame Aufgabentypen und explizite Lernendenansicht
  generator/   # Aufgabenvarianten, Kataloge und reproduzierbare Erzeugung
  assessment/  # Zahlen-/Auswahlprüfung, Einheiten, Bewertung und Erklärungen
  renderer/    # SVG-Darstellung und Layout
  ui/          # Oberfläche und Zustand der aktuellen Aufgabe
  main.ts      # Einstieg und Zusammensetzen der Module
  style.css
tests/         # automatisierte Tests (oder bei den jeweiligen Modulen)
```

Die Engine erhält ein Schaltungsmodell und gibt ein strukturiertes, typisiertes Ergebnis zurück, das Gesamtgrössen und komponentenbezogene Grössen über IDs zugänglich macht. Sie ist ohne DOM, Browser oder UI lauffähig. Eine spätere Verwendung als eigenständiges Paket soll möglich sein, ohne bereits ein Monorepo oder ein veröffentlichtes npm-Paket aufzusetzen.

Öffentlicher Einstieg ist `analyzeCircuit(circuit: Circuit): AnalysisResult` aus `src/engine/index.ts`. Ergebnisse unterscheiden Erfolg und Fehler über `ok`. Anschlussmodell, Einheiten, Vorzeichen, Fehlerkategorien und ein vollständiges Aufrufbeispiel sind in der [Engine-Schnittstelle](ENGINE.md) dokumentiert. Die internen Module `validate.ts`, `reduce.ts` und `solve.ts` trennen Validierung, Reduktionsstruktur und Berechnung; `types.ts` enthält die fachlichen Datentypen. Tests laufen mit Vitest in einer Node-Umgebung, die TypeScript-Prüfung umfasst auch Tests und Testkonfiguration.

Generator, Antwortbewertung und Renderer verwenden bei Schaltungsaufgaben den fachlichen Kern, nicht umgekehrt. Aufgaben- und Antworttypen unterscheiden numerische Aufgaben und Auswahlfragen ausdrücklich; eine Schaltung ist nicht für jede Kategorie verpflichtend. Kataloginhalte und Auswahlbewertung gehören ausserhalb des Solvers. Der Renderer zeigt nur die gegebenen Werte, solange die Lösung nicht angefordert wurde. Lösungswege werden anhand der tatsächlichen Aufgabe und berechneter Werte erstellt, ohne eine zweite numerische Referenzberechnung einzuführen.

Generator und Bewertung haben getrennte öffentliche Einstiege: `generateTask(request, random)` und `assessAnswer(task, answer)`. `getTaskView(task)` projiziert die Lernendenangaben; `getSolution(task)` liefert auf Abruf eine Erklärung bzw. strukturierte Lösungsschritte. Datenverträge, Filter und Grenzen stehen in [Aufgaben und Bewertung](TASKS.md). Die Module benötigen weder DOM noch Persistenz und verwenden keine zusätzliche Laufzeitbibliothek.

`renderCircuitSvg(circuit, options)` erzeugt SVG als Zeichenfolge und liefert die getrennten Layoutdaten zurück. Das Modul benötigt kein DOM und keinen Solver. `ui/state.ts` enthält die testbaren Zustandsübergänge, `ui/format.ts` die sachlichen Rückmeldungen und Formatierung bereits berechneter Lösungsschritte, `ui/app.ts` die DOM-Anbindung. `main.ts` setzt die Module zusammen. API und Grenzen stehen in [SVG-Renderer und Oberfläche](RENDERER.md).

## 7. Tests und Abnahmekriterien

### Unabhängige fachliche Referenzfälle

| Fall | Vorgaben | Erwartete Ergebnisse |
| --- | --- | --- |
| Einzelwiderstand | 12 V; 120 Ω | I = 0.1 A; P = 1.2 W |
| Serie | 24 V; R1 = 120 Ω; R2 = 240 Ω | R_ges = 360 Ω; I_ges = 1/15 A; U1 = 8 V; U2 = 16 V; P_ges = 1.6 W |
| Parallel | 24 V; R1 = 120 Ω; R2 = 240 Ω | R_ges = 80 Ω; I1 = 0.2 A; I2 = 0.1 A; I_ges = 0.3 A; P_ges = 7.2 W |

Diese Solver-Referenzfälle sind bewusst nicht auf das Einstiegsprofil des Generators beschränkt. Die Tests prüfen zusätzlich sämtliche komponentenbezogenen Ergebnisgrössen, Kirchhoffsche Beziehungen und Leistungsbilanz. Bei Parallelwiderständen ist R_ges kleiner als der kleinste Einzelwiderstand. Bei Serienwiderständen ist R_ges grösser als jeder Einzelwiderstand. Prüfe auch vertauschte Komponenten/IDs, positive nicht ganzzahlige Eingangsparameter und eine nicht triviale Zahlenkombination.

Weitere verbindliche Engine-Referenzfälle:

| Fall | Vorgaben | Erwartete Gesamtgrössen |
| --- | --- | --- |
| Vier in Serie | 12 V; 1 Ω, 2 Ω, 3 Ω, 6 Ω | R_ges = 12 Ω; I_ges = 1 A; P_ges = 12 W |
| Vier parallel | 12 V; 3 Ω, 4 Ω, 6 Ω, 12 Ω | R_ges = 1.2 Ω; I_ges = 10 A; P_ges = 120 W |
| Serie mit Parallelgruppe | 12 V; 2 Ω + (3 Ω parallel 6 Ω) | R_ges = 4 Ω; I_ges = 3 A; P_ges = 36 W |
| Parallel mit Seriengruppe | 12 V; 6 Ω parallel (2 Ω + 4 Ω) | R_ges = 3 Ω; I_ges = 4 A; P_ges = 48 W |
| Mehrfach verschachtelt | 8 V; 1 Ω + (2 Ω parallel (1 Ω + (2 Ω parallel (1 Ω + 1 Ω)))) | R_ges = 2 Ω; I_ges = 4 A; P_ges = 32 W |

Prüfe auch die Knotenpotentiale und Betriebswerte sämtlicher Teilgruppen, umgekehrte Anschlussrichtungen innerhalb gemischter und mehrfach verschachtelter Schaltungen sowie Spannungs- und Widerstandsskalierung. Grössere, tief verschachtelte Netze müssen ohne feste Bauteilgrenze und ohne Abhängigkeit vom JavaScript-Aufrufstapel bearbeitbar sein.

Numerische Regressionen müssen ungenaue subnormale Parallel-Ersatzwiderstände, gerundete Serienabfälle, Zweigunterläufe trotz gültiger Gesamtgrössen und verlorene Potentialdifferenzen abdecken. Der gemeinsame Serienstrom wird direkt weitergegeben. Prüfe sehr kleine Referenzwerte ohne feste absolute Toleranzuntergrenze; skaliere Auslöschungsreste anhand ihrer physikalischen Summanden. ID-Umbenennungen müssen auch die lexikografische Reihenfolge verändern.

Generatorprüfungen verwenden zusätzlich die ganzzahligen Beispiele aus Abschnitt 3. Reproduzierbare Stichproben allein belegen die Kopfrechentauglichkeit nicht: Prüfe den gesamten konfigurierten Zahlenpool bzw. seine Kombinationsregeln und alle zugelassenen Zielgrössen auf die Vorgaben des Einstiegsprofils.

### Abnahmecheckliste

- [x] Solver ist unabhängig von der UI ausführbar und liefert alle definierten Resultate für Einzelwiderstand sowie vollständig serien-/parallelreduzierbare Netzwerke.
- [x] Vier Widerstände in Serie und parallel, beide grundlegenden gemischten Topologien und mehrfach verschachtelte Netze sind mit unabhängigen Referenzen getestet; Anschlussrichtungen, Vorzeichen und Leistungsbilanz sind geprüft. Der interne Reduktionsbaum samt Teilgruppenwerten bleibt erhalten.
- [x] Fachliche Referenzfälle und Fehlerfälle sind automatisiert getestet (u. a. R = 0, negative oder nicht endliche Werte, fehlende Knoten, Quellenkurzschluss, nicht unterstützte Topologie und numerische Bereichsfehler).
- [x] Der Generator unterstützt Einzelwiderstände, Serie und Parallel mit zwei bis vier Widerständen sowie beide einfachen gemischten Grundformen. Der Rendererumfang wird getrennt geprüft.
- [x] Grundwissenskatalog unterscheidet alle vier Grössen, ihre Formelzeichen, Einheiten und Einheitenzeichen. Formelauswahl und grundlegende Serien-/Parallelbeziehungen sind abgedeckt. Genau eine richtige Antwort je Frage; Umordnung erhält den Schlüssel und ermöglicht jede richtige Antwortposition.
- [x] Grundberechnungen decken die sechs beschriebenen Formelumstellungen ab. Die numerischen Referenzen und Hilfswerte stimmen mit der Engine überein.
- [x] Alle Generatorvarianten sind vollständig geprüft; zusätzlich 100 reproduzierbare Aufgaben je unterstützter Topologie/Anzahl. Keine sichtbaren Zielgrössen, keine Anzeige-/Einheiteninkonsistenzen und keine unmittelbar identischen Folgeaufgaben bei vorhandenen Alternativen.
- [x] Alle Zahlenkombinationen, Zielgrössen und erforderlichen arithmetischen Zwischenwerte des Einstiegsprofils sind kopfrechentauglich und benötigen keine Rundung. Nur V, A, Ω und W; die erforderlichen Hilfsgrössen sind gegeben.
- [x] Generatorregeln beschränken den Solver nicht. Das allgemeine Aufgabenmodell erlaubt mehrstufige Lösungswege ohne vorgegebene Hilfsgrössen; unabhängige Schwierigkeitsdimensionen sind dokumentiert, ohne ein allgemeines Regelwerk zu implementieren.
- [x] Numerische Antwortbewertung akzeptiert korrekte gerundete und genauere Eingaben sowie Dezimalpunkt/-komma; Toleranzgrenzen und ungültige Eingaben sind getestet. Auswahlbewertung unterscheidet richtige, falsche, fehlende und unbekannte Antwort-IDs.
- [x] Erklärungen und strukturierte Lösungsschritte stimmen mit Angaben, Einheiten und Engine-Ergebnissen überein und sind von der Lernendenansicht getrennt.
- [x] Beide Schaltungsprofile decken sämtliche 180 Zielvarianten ab. Im Analyseprofil sind nur Modellparameter sichtbar; vollständige Lösungsabhängigkeiten, Kopfrechentauglichkeit aller Schritte und mehrstufige Referenzwege beider gemischter Formen sind automatisiert geprüft.
- [x] G1-Schulkonvention, tiefe Indizes, Auswahlantworten ohne zusätzliche Buchstaben und vollständige Rücksetzung beim Profilwechsel sind umgesetzt. Die interne Quellen-ID und Engine bleiben unverändert.
- [x] Lösungen werden nur auf Abruf eingebettet. Die Formatierung aller gespeicherten Schritte beider Profile ist automatisiert geprüft; die aktuelle visuelle Nachprüfung ist separat ausgewiesen.
- [x] Geometrische Konnektivität sämtlicher Generatorvorlagen, umgekehrte Anschlüsse/Quellenpolarität und Namenswechsel sind automatisiert geprüft. Keine Leiterkreuzung verbindet versehentlich unterschiedliche Knoten. Nur gegebene Modellparameter werden beschriftet.
- [x] Zustandswechsel und Rücksetzungen sind automatisiert geprüft; Kategorienwechsel, erneute Versuche und numerische Eingabe mit Enter wurden zusätzlich im Browser bedient.
- [x] Acht Browser-Regressionstests prüfen Auswahl-/Zahlenantworten, Enter, Lösungsabruf, Profil-/Topologie-/Kategorienwechsel und Rücksetzung. Ein neunstufiger Lösungsweg steht unter dem gesamten Arbeitsbereich, ohne Schaltbild oder Antwortfeld beim Öffnen zu verschieben.
- [x] Ansichten bei 320 und 390 Pixeln haben ungeteilte Kategorienamen und keinen horizontalen Seitenüberlauf. Der fokussierbare Schaltbildbereich scrollt per Pfeiltasten, Tab führt zum Antwortfeld weiter. Schaltbild-Mindestbreiten bleiben erhalten.
- [x] Browser-Screenshots aller neun Vorlagen, der mobilen Ansichten und des langen Desktop-Lösungswegs wurden visuell geprüft; Umfang und Umgebung stehen im [Prüfprotokoll](MVP-VERIFICATION.md).
- [ ] Ergänzende Prüfung auf echten Mobilgeräten, weiteren Browsern und mit Screenreader; vollständiger manueller Tastaturdurchlauf aller Bedienelemente.
- [x] `npm test`, strikte TypeScript-Prüfung und Produktions-Build sind erfolgreich; vorhandene und ergänzte Tests werden gemeinsam ausgeführt.
- [x] Keine Anmeldung, keine personenbezogenen Daten, keine externen Laufzeitdienste notwendig.
- [x] Ein ausschliesslich manuell startbarer GitHub-Actions-Workflow für ausgewählte stabile Release-Tags ist vorbereitet. Er verlangt reproduzierbare Installation, Modul-/Browsertests, strikte Typprüfung und Build, veröffentlicht ausschliesslich `dist/` und setzt den Pages-Basispfad nur für den Release-Build. Ablauf und Einrichtung stehen in [Veröffentlichung](DEPLOYMENT.md).
- [ ] Erster tatsächlicher Linux-Workflowlauf, GitHub-Pages-Deployment und Prüfung der öffentlichen Projekt-URL. Die lokale Vorbereitung löst keine Veröffentlichung aus.

## 8. Umsetzung in Etappen

1. Knotenbasiertes Schaltungsmodell und Engine für vollständig serien-/parallelreduzierbare Netzwerke; Reduktionsbaum und interne Zwischenergebnisse erhalten, Minuspol als Referenz. Vitest und strikte TypeScript-Prüfung einrichten; fachliche Referenz-, Vorzeichen-, Invarianten- und Fehlertests ausführen.
2. Geprüfte Aufgabenkataloge, Generator mit Einstiegsprofil sowie Zahlen- und Auswahlbewertung mit Tests.
3. SVG-Renderer für alle Generatorvorlagen; Erklärungen, Lösungswege und einfache responsive Web-Oberfläche für alle drei Kategorien, einschliesslich Integration und Zustandswechsel.
4. Integration, fachliche und visuelle Prüfung, Build und Dokumentation.

Jede Etappe soll einen überprüfbaren Zwischenstand liefern. Insbesondere die Engine soll bereits vor der Entwicklung der Oberfläche isoliert geprüft werden können.

## 9. Perspektiven – ausdrücklich ausserhalb des MVP

- Freies algebraisches Umstellen und Schaltungsaufgaben mit unbekannten Modellparametern; Grundberechnungen mit unbekanntem U, R, I oder P sowie Formelauswahl gehören bereits zum MVP.
- Weitere Schwierigkeitsprofile nach Abschnitt 3; elektrische Energie und Wirkungsgrad.
- Aufgabenangebote über die Varianten aus Abschnitt 2.1 hinaus; nicht serien-/parallelreduzierbare Netzwerke, weitere Quellen und Bauelemente; Knotenanalyse, sofern sinnvoll.
- Vertiefte Verständnis-, Prognose-, Diagnose- und Transferaufgaben über die einfachen Grundwissensfragen hinaus, z. B. begründete Aussagen zu Auswirkungen von Schaltungsänderungen; interaktive Messungen und Fehlerdiagnose.
- Kompetenzbasierte Levels, adaptive Aufgaben, praxisnahe Missionen, Spielstand und gegebenenfalls Phaser oder eine andere Spieloberfläche.
- Weitere Hostingoptionen und bei Bedarf Internationalisierung. GitHub Pages ist als manuell ausgelöstes Release-Ziel vereinbart; keine Veröffentlichung ohne ausdrücklichen Auftrag.

## 10. Offene Entscheidungen

Für spätere Erweiterungen bleiben insbesondere konkrete curriculare Zuordnung und Lernziele, erweiterte Aufgabenpools und Schwierigkeitsprofile, deren Notation und Rundungspraxis sowie Lizenzierung zu klären. Der geprüfte MVP ist als v0.1.0 freigegeben; GitHub Pages ist als Veröffentlichungsweg vereinbart. Der erste tatsächliche Deployment-Lauf und die Prüfung der öffentlichen Seite stehen noch aus. Weitere Grenzen der Browserprüfung sind im Prüfprotokoll ausgewiesen. Die beiden Profile und die übrigen Muss-Anforderungen gelten bis zu einer ausdrücklich vereinbarten Änderung.
