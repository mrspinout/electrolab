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

Die folgende Einstufung gilt für das Aufgabenangebot aus Generator und Renderer. Die Engine unterstützt unabhängig davon vollständig serien-/parallelreduzierbare Widerstandsnetzwerke ohne künstliche Grenze für Widerstandsanzahl oder Verschachtelungstiefe.

| Topologie | Anforderung an das Aufgabenangebot im MVP |
| --- | --- |
| Einzelwiderstand | Muss |
| Zwei Widerstände in Serie | Muss |
| Zwei Widerstände parallel | Muss |
| Drei bis vier Widerstände in Serie oder parallel | Kann |
| Einfache gemischte Schaltungen, z. B. R1 in Serie mit der Parallelschaltung aus R2 und R3 | Kann |

Kann-Topologien kommen für das Aufgabenangebot nur infrage, wenn Aufgabengenerierung, Darstellung und Prüfung ohne wesentlichen Mehraufwand innerhalb der bestehenden Modulgrenzen möglich sind. Die Muss-Anforderungen dürfen dadurch nicht verzögert oder qualitativ eingeschränkt werden. Bei Aufnahme sind die konkret unterstützten Aufgabenvarianten und ihre Tests hier nachzuführen.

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
| Grundlagen | Die vier Grössen aus Abschnitt 2.2 ihren Bezeichnungen, Formelzeichen und Einheiten zuordnen; grundlegende Beziehungen wie U = R · I, P = U · I sowie gleiche Ströme in Serie und gleiche Spannungen an parallelen Zweigen erkennen. Je Aufgabe eine Auswahlfrage mit genau einer richtigen Antwort. |
| Schaltungsberechnung | Aus gegebenen Werten eine gesuchte Grösse bestimmen; numerische Eingabe mit vorgegebener Einheit. |
| Formelauswahl zum ohmschen Gesetz | Die nach der gesuchten Grösse aufgelöste Form U = R · I, I = U / R oder R = U / I auswählen. |

Die Formelauswahl nutzt dasselbe einfache Antwortformat wie die Grundlagenfragen und ist deshalb als Erweiterung mit geringem Aufwand im MVP vorgesehen. Sie prüft das Erkennen einer passenden Formel, nicht das selbstständige algebraische Umformen. Freie Formeleingaben und ein symbolischer Formelparser sind nicht erforderlich.

Bei Schaltungsberechnungen sind alle Widerstandswerte und die Quellenspannung gegeben; jeweils eine weitere Grösse wird abgefragt. Je nach Schaltung:

| Schaltung | Mögliche gesuchte Grössen |
| --- | --- |
| Einzelwiderstand | I, P |
| Serieschaltung | R_ges, I_ges, U_i, P_i, P_ges |
| Parallelschaltung | R_ges, I_ges, I_i, P_i, P_ges |

Dabei bezeichnet i einen vorhandenen Widerstand. Keine trivialen Abfragen bereits sichtbarer Werte. Für das Einstiegsprofil werden bei Bedarf zusätzliche, von der Engine berechnete Zwischengrössen angegeben: z. B. R_ges für die Berechnung von I_ges oder U und I für eine Leistungsberechnung. Die gesuchte Grösse muss damit durch Anwendung einer Grundbeziehung bestimmbar sein; selbstständige Berechnungsketten werden erst mit einer späteren Schwierigkeitsdimension eingeführt.

Aufgaben mit numerisch unbekannter Quellenspannung oder unbekanntem Widerstand sind eine spätere Erweiterung. Das Aufgabenmodell muss neben Zahlenantworten und Auswahlfragen später auch Verständnis- und Transferaufgaben zulassen; deren Bewertung muss nicht auf einen einzelnen Zahlenwert reduziert werden.

## 3. Aufgabengenerator und Antwortbewertung

Der Generator wählt eine Aufgabenkategorie und dazu passende Inhalte. Für Schaltungsberechnungen wählt er eine unterstützte Topologie, geeignete Parameter und eine gesuchte Grösse. Er verwendet die Engine als einzige Quelle für numerische Referenzlösungen und zusätzlich angegebene Zwischengrössen. Es gibt keine unabhängige zweite Implementierung derselben Berechnung im Generator oder in der UI. Grundlagenfragen und Formelauswahl stammen aus einem fachlich geprüften Katalog mit eindeutigen Antwortschlüsseln; dafür ist kein Schaltungsmodell nötig.

- Das Einstiegsprofil muss konsequent ohne Taschenrechner lösbar sein. Verwende einen konfigurierbaren Pool gezielt abgestimmter Zahlenkombinationen statt unabhängig gezogener Spannungen und Widerstände. Gegebene Werte, nötige Zwischenwerte und Ergebnisse sollen ganzzahlig oder einfach im Kopf berechenbar sein, z. B. mit Hälften, Vierteln oder Zehnteln. Vermeide periodische Dezimalzahlen und Aufgaben, die einen Rundungsschritt benötigen.
- Verwende im Einstiegsprofil ausschliesslich V, A, Ω und W, auch in Schaltbildern und Lösungswegen. Keine Massvorsätze und keine Einheitenumrechnung durch die Lernenden.
- Variiere Aufgabeninhalte, gesuchte Grössen und geeignete Zahlenkombinationen. Keine unmittelbar identische Folgeaufgabe, sofern der konfigurierte Pool Alternativen bietet. Auswahlfragen dürfen nicht allein über die Position der richtigen Antwort lösbar sein.
- Aufgaben sollen mit einer reproduzierbaren Zufallsquelle generierbar sein (für Tests und Fehleranalyse).
- Jede Aufgabe enthält mindestens Kategorie und Antwortformat, Aufgabenkennung bzw. reproduzierbare Parameter, Aufgabenstellung, gegebene Informationen, Antwortvorgabe und eine Erklärung bzw. einen Lösungsweg. Numerische Aufgaben ergänzen Schaltungsmodell, gesuchte Grösse und Zielkomponente (oder Gesamtschaltung), SI-Referenzwert, Anzeigeeinheit und Genauigkeitsvorgabe. Auswahlfragen enthalten Antwortoptionen mit stabilen IDs und genau einer korrekten Antwort-ID. Grafische Layoutinformationen können separat mitgeführt werden.

Beispiele geeigneter Kombinationen für Schaltungsberechnungen (idealisierte Rechenmodelle, keine Bauteildimensionierung):

| Schaltung | Vorgaben | Einfach berechenbare Resultate |
| --- | --- | --- |
| Einzelwiderstand | 12 V; 6 Ω | I = 2 A; P = 24 W |
| Serie | 12 V; R1 = 2 Ω; R2 = 4 Ω | R_ges = 6 Ω; I_ges = 2 A; U1 = 4 V; U2 = 8 V; P1 = 8 W; P2 = 16 W; P_ges = 24 W |
| Parallel | 12 V; R1 = 6 Ω; R2 = 12 Ω | R_ges = 4 Ω; I1 = 2 A; I2 = 1 A; I_ges = 3 A; P1 = 24 W; P2 = 12 W; P_ges = 36 W |

Die Wahl einfacher Zahlen ersetzt nicht die Begrenzung der Rechenschritte nach Abschnitt 2.3. Auch bei Kann-Topologien gilt das Einstiegsprofil.

### Spätere Schwierigkeitsdimensionen

Massvorsätze und Einheitenumrechnung, anspruchsvollere Zahlenwerte sowie die Anzahl selbstständig auszuführender Berechnungsschritte sind getrennt konfigurierbare Erweiterungen. Eine zusätzliche Topologie darf nicht automatisch alle anderen Anforderungen erschweren. Diese Einschränkungen und Erweiterungen gehören zum Generator und zur Aufgabenpräsentation, nicht zum Solver. Im MVP genügt das Einstiegsprofil; weitere Profile müssen noch nicht implementiert werden.

### Einheiten und Toleranz

Bei numerischen Aufgaben wird die Anzeigeeinheit gemäss Einstiegsprofil eindeutig vorgegeben; die Lernenden geben nur den Zahlenwert ein. Spätere Umrechnungen aus SI-Einheiten sind zentral an der Anzeige-/Bewertungsschnittstelle vorzusehen. Kein automatisches Erraten der gemeinten Einheit.

Die Einstiegsergebnisse sind exakt mit höchstens zwei Nachkommastellen darstellbar; eine Rundungsaufforderung ist dafür nicht nötig. Für die numerische Bewertung gilt eine absolute Toleranz von 0.005 Anzeigeeinheiten um den ungerundeten Referenzwert zuzüglich minimaler Gleitkommatoleranz. Auch genauere richtige Eingaben sind zulässig. Positive Zielwerte dürfen nicht zu 0.00 gerundet werden. Anzeige- und Toleranzregeln sind getrennt von der physikalischen Berechnung zu testen; die Engine rundet nicht.

Akzeptiere Dezimalpunkt und Dezimalkomma. Leere, mehrdeutige, nicht numerische und nicht endliche Eingaben sind ungültig und werden nicht als fachlich falsche Antwort gewertet. Im MVP sind keine Tausendertrennzeichen, Einheiten im Eingabefeld oder arithmetischen Ausdrücke nötig. Auswahlantworten werden anhand der Antwort-ID ohne numerische Toleranz bewertet; eine fehlende Auswahl ist eine ungültige Eingabe.

## 4. Benutzeroberfläche und Ablauf

Eine responsive HTML/CSS-Seite, desktoporientiert, auch auf kleineren Bildschirmen nutzbar. Keine Anmeldung und keine Serverkommunikation für die Übungsfunktion.

1. Aufgabenkategorie wählen: Grundlagen, Schaltungsberechnung, Formelauswahl oder «Zufall». Nur für Schaltungsberechnungen zusätzlich eine unterstützte Topologie oder «Zufall» wählen. Biete nur tatsächlich umgesetzte Topologien an. «Zufall» bezeichnet die zufällige Auswahl und ist von einer gemischten Widerstandsschaltung zu unterscheiden.
2. Aufgabe mit klarer Fragestellung und gegebenen Informationen anzeigen; bei Schaltungsberechnungen mit Schaltbild, bei Auswahlfragen mit Antwortoptionen.
3. Zahlenwert mit sichtbarer Einheit eingeben oder genau eine Antwortoption auswählen; Antwort per Button oder Enter prüfen.
4. Sachliche Rückmeldung: korrekt, noch nicht korrekt oder ungültige Eingabe. Erneute Versuche ermöglichen.
5. Auf Abruf einen kurzen, fachlich nachvollziehbaren Lösungsweg mit Formel, eingesetzten Werten und Ergebnis bzw. eine Begründung der korrekten Auswahl anzeigen. Nutze die in der Aufgabe gegebenen Informationen; keine verdeckten Berechnungsschritte und keine Vermutung über den tatsächlichen Lösungsweg des Lernenden.
6. Neue Aufgabe erzeugen und vorherige Eingaben, Lösung und Rückmeldungen zurücksetzen.

Gestaltung: ruhig, reduziert, modern, gut lesbar; klare visuelle Hierarchie und ausreichender Kontrast. Feedback darf nicht allein durch Farbe codiert sein. Eingabefeld, Antwortauswahl und Schaltflächen sind per Tastatur bedienbar. Keine Punkte, Level, Animationen oder Fortschrittsspeicherung im MVP.

## 5. Schaltungsdarstellung

SVG mit europäisch üblichen, IEC-orientierten Schaltzeichen, insbesondere rechteckigen Widerständen, erkennbarer Gleichspannungsquelle mit Polarität, orthogonalen Leitungen und eindeutigen Knotenpunkten.

- Jeder Widerstand trägt seine eindeutige Bezeichnung und den gegebenen Wert, die Quelle ihre Spannung.
- Verbindungen, Knoten und Komponenten müssen mit dem Schaltungsmodell übereinstimmen. Keine versehentlichen Kurzschlüsse durch grafische Leitungsführung oder irreführende Kreuzungen.
- Für die wenigen unterstützten Topologien sind feste Layoutvorlagen zulässig. Eine automatische Layout-Engine ist nicht erforderlich.
- Gesuchte Komponenten können dezent hervorgehoben werden, ohne die Lösung vorwegzunehmen.
- Einheiten, Bezeichnungen und Werte bleiben auch bei kleinerer Darstellung lesbar. Sinnvolle textliche Alternativbeschreibung des Schaltbilds vorsehen.

## 6. Technische Architektur

TypeScript, Vite, HTML/CSS, SVG; Vitest für automatisierte Tests. Kein zusätzliches UI-Framework, Backend oder Game-Engine im MVP.

Vorgeschlagene Struktur (anpassbar, wenn die Modulgrenzen erhalten bleiben):

```text
src/
  engine/      # Schaltungsmodell, Validierung, Solver, physikalische Grössen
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
- [ ] Das Aufgabenangebot deckt die Muss-Topologien ab; Kann-Topologien sind keine Abnahmevoraussetzung und erfüllen bei Aufnahme dieselben Qualitätskriterien.
- [ ] Grundlagenkatalog deckt alle vier Grössen, ihre Formelzeichen und Einheiten sowie die Beziehungen aus Abschnitt 2.3 ab. Alle Einträge sind fachlich geprüft und haben genau eine korrekte Antwort; auch nach Umordnung der Optionen bleibt die Bewertung korrekt.
- [ ] Formelauswahl deckt U = R · I, I = U / R und R = U / I ab; passende und unpassende Antwortoptionen sowie fehlende Auswahl sind getestet.
- [ ] Der Generator liefert für einen reproduzierbaren Satz vieler Aufgaben (z. B. 100 pro unterstützter Topologie sowie alle Katalogeinträge) gültige, lösbare Aufgaben; keine schon angegebenen numerischen Zielgrössen, keine Anzeige-/Einheiteninkonsistenzen und keine unmittelbar identischen Folgeaufgaben bei vorhandenen Alternativen.
- [ ] Alle Zahlenkombinationen und Zielgrössen des Einstiegsprofils sind ohne Taschenrechner mit einfachen Ergebnissen und ohne Rundungsschritt lösbar. Nur V, A, Ω und W werden verwendet. Nötige Zwischengrössen sind gegeben, sodass keine selbstständige Berechnungskette erforderlich ist.
- [ ] Generatorregeln beschränken den Solver nicht: Nicht ganzzahlige Eingangsparameter und Ergebnisse ausserhalb des Einstiegsprofils sind durch unabhängige Engine-Tests abgedeckt. Aufgabenmodell und Generatorkonfiguration erlauben spätere getrennte Erweiterungen von Zahlenwerten, Massvorsätzen und Rechenschritten.
- [ ] Numerische Antwortbewertung akzeptiert korrekte und genauere Eingaben, Dezimalpunkt/-komma und prüft Toleranzgrenzen sowie ungültige Eingaben. Auswahlbewertung verwendet Antwort-IDs und unterscheidet fehlende von falschen Antworten.
- [ ] Lösungswege stimmen mit gegebenen Informationen, Schaltung, Einheiten und Engine-Ergebnissen überein; Auswahlfragen bieten eine fachlich richtige Begründung. Lösungen bleiben bis zum Abruf verborgen.
- [ ] Alle Muss-Topologien und aufgenommenen Kann-Topologien sind grafisch korrekt und lesbar. Alle Aufgabenkategorien sind per Tastatur bedienbar; Aufgaben- und Kategorienwechsel setzen Eingaben, Auswahl, Lösung und Rückmeldungen zuverlässig zurück.
- [ ] `npm test` führt die Tests einmalig aus, `npm run build` ist erfolgreich; die Browserprüfung ist dokumentiert.
- [ ] Keine Anmeldung, keine personenbezogenen Daten, keine externen Laufzeitdienste notwendig.

## 8. Umsetzung in Etappen

1. Knotenbasiertes Schaltungsmodell und Engine für vollständig serien-/parallelreduzierbare Netzwerke; Reduktionsbaum und interne Zwischenergebnisse erhalten, Minuspol als Referenz. Vitest und strikte TypeScript-Prüfung einrichten; fachliche Referenz-, Vorzeichen-, Invarianten- und Fehlertests ausführen.
2. Geprüfte Aufgabenkataloge, Generator mit Einstiegsprofil sowie Zahlen- und Auswahlbewertung mit Tests.
3. SVG-Renderer für die Muss-Topologien; Erklärungen, Lösungswege und einfache Web-Oberfläche für alle drei Kategorien. Kann-Topologien nur nach der Aufwandsschranke aus Abschnitt 2.1.
4. Integration, fachliche und visuelle Prüfung, Build und Dokumentation.

Jede Etappe soll einen überprüfbaren Zwischenstand liefern. Insbesondere die Engine soll bereits vor der Entwicklung der Oberfläche isoliert geprüft werden können.

## 9. Perspektiven – ausdrücklich ausserhalb des MVP

- Freies algebraisches Umstellen und numerische Aufgaben mit unbekannten Widerständen/Quellenspannungen; die einfache Formelauswahl gehört bereits zum MVP.
- Weitere Schwierigkeitsprofile nach Abschnitt 3; elektrische Energie und Wirkungsgrad.
- Aufgabenangebote über die Muss- und Kann-Varianten aus Abschnitt 2.1 hinaus; nicht serien-/parallelreduzierbare Netzwerke, weitere Quellen und Bauelemente; Knotenanalyse, sofern sinnvoll.
- Vertiefte Verständnis-, Prognose- und Transferaufgaben über die einfachen Grundlagenfragen hinaus, z. B. begründete Aussagen zu Auswirkungen von Schaltungsänderungen; interaktive Messungen und Fehlerdiagnose.
- Kompetenzbasierte Levels, adaptive Aufgaben, praxisnahe Missionen, Spielstand und gegebenenfalls Phaser oder eine andere Spieloberfläche.
- GitHub-Pages-Deployment, bei Bedarf später Internationalisierung. Keine Veröffentlichung ohne Freigabe.

## 10. Offene Entscheidungen

Vor der breiteren Nutzung sind insbesondere zu klären: konkrete curriculare Zuordnung und Lernziele, erweiterte Aufgabenpools und spätere Schwierigkeitsprofile, Notation und Rundungspraxis dieser späteren Profile, Lizenzierung sowie konkrete Gestaltung und Hosting. Welche Kann-Topologien sich mit geringem Mehraufwand als Aufgaben generieren und darstellen lassen, wird in den entsprechenden Etappen geprüft; die Muss-Abnahme bleibt davon unabhängig. Das Einstiegsprofil und die übrigen Muss-Anforderungen gelten bis zu einer ausdrücklich vereinbarten Änderung.
