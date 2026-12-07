# ElectroLab – Veröffentlichung mit GitHub Pages

Der Workflow [deploy-pages.yml](../.github/workflows/deploy-pages.yml) veröffentlicht ausschliesslich den Produktions-Build eines bereits freigegebenen Git-Tags. Er startet nur durch `workflow_dispatch`: Weder ein Push noch das Anlegen eines Tags oder eines GitHub Releases veröffentlicht die Anwendung automatisch.

## Einmalige Einrichtung auf GitHub

1. Die geprüften Deployment-Dateien müssen im Default-Branch des Repositorys liegen, derzeit `main`. Insbesondere müssen Workflow und CI-fähige Playwright-Konfiguration auch im ersten Release-Commit enthalten sein. Erst danach den freigegebenen Stand taggen. Das Actions-Menü zeigt manuell startbare Workflows nur an, wenn sie im Default-Branch vorhanden sind.
2. Unter **Settings → Actions → General** GitHub Actions und die offiziellen Actions aus `actions/*` zulassen. Der Workflow benötigt einen GitHub-gehosteten Ubuntu-Runner. Die üblichen lesenden Standardberechtigungen genügen; die zusätzlich benötigten Pages-Rechte stehen gezielt im Workflow. Keine pauschale Schreibfreigabe und kein persönliches Zugriffstoken sind nötig.
3. Unter **Settings → Pages → Build and deployment → Source** die Quelle **GitHub Actions** auswählen. Keinen zusätzlichen automatischen Starter-Workflow anlegen. GitHub Pages muss für Sichtbarkeit und Tarif des Repositorys verfügbar sein; bei GitHub Free sind öffentliche Repositorys unterstützt.
4. Die Umgebung **github-pages** unter **Settings → Environments** prüfen bzw. anlegen. Werden zulässige Deployment-Branches eingeschränkt, den Default-Branch `main` zulassen. Der Workflow selbst läuft von `main`; erst sein Checkout wählt den Release-Tag. Eine ausschliessliche Umgebungsregel für `v*` würde deshalb nicht zu diesem Ablauf passen.

Diese Schritte ändern GitHub-Einstellungen und werden vom Projektverantwortlichen vorgenommen. Die lokale Vorbereitung führt sie nicht aus. Offizielle Grundlagen: [eigene Pages-Workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) und [manuelles Starten](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/manually-running-a-workflow).

## Versionen und freigegebene Tags

Release-Tags haben das stabile Format `vMAJOR.MINOR.PATCH`, erstmals `v0.1.0`. Die entsprechende Version ohne `v` muss sowohl in `package.json` als auch in den beiden Versionsfeldern von `package-lock.json` stehen. Der Workflow prüft diese Übereinstimmung und verweigert Branch-Namen, Commit-SHAs, fehlende Tags und Vorabversionen als Tag-Eingabe.

Die fachliche Freigabe erfolgt vor dem Taggen. Der Workflow kann die erfolgreiche Prüfung eines Tags bestätigen, aber keine organisatorische oder didaktische Freigabe feststellen. Nur tatsächlich freigegebene Stände auswählen. Veröffentlichte Tags nicht nachträglich verschieben oder ersetzen; Korrekturen erhalten eine neue Versionsnummer.

Für den späteren Release, **erst nach Commit, Push und Freigabe des betreffenden Commits**, beispielsweise:

```sh
git tag -a v0.1.0 -m "ElectroLab v0.1.0"
git push origin v0.1.0
```

Dabei muss `HEAD` genau auf den freigegebenen Release-Commit zeigen. Diese Befehle sind eine Anleitung und wurden bei der Deployment-Vorbereitung nicht ausgeführt. Ein GitHub Release mit Änderungsnotizen ist optional; der Workflow benötigt nur den unveränderten Tag im Repository.

## Manuell veröffentlichen

1. Im Repository **Actions → Publish ElectroLab to GitHub Pages → Run workflow** öffnen.
2. Im Branch-Auswahlfeld den Default-Branch **main** beibehalten. Den Release nicht über dieses Branch-Feld auswählen.
3. Im Eingabefeld **Approved release tag** den freigegebenen Tag eintragen, z. B. `v0.1.0`, und **Run workflow** auslösen. Diese Aktion startet nach erfolgreichen Prüfungen die tatsächliche Veröffentlichung.
4. Den Lauf bis zum Abschluss verfolgen. Falls bereits eingerichtete Umgebungsregeln eine zusätzliche Freigabe verlangen, diese auf GitHub erfüllen. Ein laufender Veröffentlichungsablauf wird durch einen weiteren Start nicht automatisch abgebrochen; Veröffentlichungen laufen nicht parallel.

Der Workflow verwendet Ubuntu 24.04 und **Node.js 26 LTS**. Die Node-Hauptversion ist festgelegt, statt bei jedem neuen LTS-Zweig automatisch zu wechseln; kompatible Patchstände dürfen Sicherheitskorrekturen aufnehmen. Sie passt zu den im Lockfile festgeschriebenen Vite-, Vitest- und Playwright-Versionen. Die offiziellen Actions sind auf überprüfte Commit-SHAs festgelegt, mit Versionskommentaren zur Wartung.

Der Build-Job führt nacheinander aus:

1. Workflow-Branch und Tagformat prüfen; exakt `refs/tags/<tag>` auschecken; Commit und Paketversionen verifizieren. Tag und tatsächlich ausgecheckter Commit erscheinen in der Laufzusammenfassung.
2. Abhängigkeiten reproduzierbar mit `npm ci` installieren.
3. `npm test` und `npm run typecheck` ausführen.
4. Den zur installierten Playwright-Version passenden Chromium Headless Shell samt Linux-Systempaketen mit `npx --no-install playwright install --with-deps --only-shell chromium` installieren und `npm run test:e2e` ausführen. GitHub setzt `CI=true`; dadurch verwendet die Konfiguration diesen Browser. Lokal bleibt ohne `CI` das installierte Google Chrome Standard. Die ergänzte Entwicklungsabhängigkeit `@types/node` erlaubt die strikte Typprüfung des Umgebungszugriffs in der Konfiguration; sie fügt der Anwendung keinen Laufzeitcode hinzu. Siehe [Playwright CI](https://playwright.dev/docs/ci).
5. Pages-Metadaten lesen und `npm run build -- --base "<Pages-Basispfad>/"` ausführen.
6. Ausschliesslich `dist/` als Pages-Artefakt hochladen.

Nur wenn der gesamte Build-Job erfolgreich ist, startet der separate Deployment-Job. Der Build hat lediglich `contents: read` und `pages: read`; erst der Deployment-Job erhält `pages: write` und `id-token: write`. Dort werden keine Projekt-Skripte mehr ausgeführt. Fehler in Tests, Browserinstallation, Typprüfung oder Build verhindern das Deployment. Es gibt kein `continue-on-error` für diese Prüfungen.

## Basispfad und lokale Entwicklung

Für die Projektwebsite ist die erwartete URL **https://mrspinout.github.io/electrolab/**. Der Workflow liest den tatsächlichen Basispfad aus `actions/configure-pages`; im derzeitigen Repository ist das `/electrolab`. Die CLI-Option setzt den Pfad nur für diesen Build. JavaScript, CSS und das bereits über `%BASE_URL%` eingebundene Favicon erhalten damit passende URLs. Eine persistente Vite-Sonderkonfiguration ist nicht erforderlich. Siehe [Vite und GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages).

`npm run dev` und der normale lokale Build bleiben bei `/`. Ein Produktions-Build mit dem Projektpfad lässt sich lokal prüfen:

```sh
npm run build -- --base /electrolab/
npm run preview -- --base /electrolab/
```

Anschliessend die angezeigte lokale URL mit `/electrolab/` öffnen. `npm run build` ohne zusätzliche Optionen stellt wieder den normalen Build für `/` her. Die Entwicklungs-Fixturen, Quellen, Tests, Dokumentation und `node_modules` gehören nicht zum veröffentlichten Artefakt.

## Erfolgreiches Deployment überprüfen

- Im Actions-Lauf müssen **Check release and build** und **Publish checked build** erfolgreich sein. Tag und Commit in der Laufzusammenfassung mit der Freigabe abgleichen; der Workflow-Commit auf `main` ist nicht zwingend der veröffentlichte Anwendungs-Commit.
- Die vom Deployment ausgegebene URL bzw. **Settings → Pages → Visit site** öffnen. Bis die neue Fassung ausgeliefert wird, kann etwas Zeit vergehen; bei Bedarf die Seite ohne Browsercache neu laden.
- Anwendung und Favicon müssen geladen werden, ohne 404-Fehler für CSS/JavaScript. Je eine Auswahl- und Zahlenaufgabe prüfen, zwischen den Schaltungsprofilen wechseln und einen mehrstufigen Lösungsweg abrufen. Auf schmalem Bildschirm zusätzlich Kategorien und horizontalen Schaltbildbereich kontrollieren.
- Bei einem fehlgeschlagenen Lauf zuerst den ersten fehlerhaften Schritt untersuchen. Bis zu einem erfolgreichen neuen Deployment bleibt eine zuvor veröffentlichte Fassung bestehen. Prüfungen nicht überspringen, um ein fehlerhaftes Release trotzdem auszuliefern.

## Weitere Versionen und Rückkehr zu einer früheren Fassung

Für eine neue Version Paket- und Lockfile-Version gemeinsam erhöhen, z. B. mit `npm version 0.1.1 --no-git-tag-version`. Danach Änderungen prüfen, Tests ausführen, den Release-Commit freigeben und einen neuen annotierten Tag setzen und pushen. Anschliessend denselben Workflow von `main` mit diesem Tag manuell starten. Der Workflow erstellt selbst weder Versionen noch Commits, Tags oder GitHub Releases.

Für ein erneutes Deployment einer früheren freigegebenen Version denselben aktuellen Workflow von `main` starten und den früheren Tag eintragen. Den Tag unverändert lassen. Die frühere Anwendung wird mit ihrem eigenen Lockfile neu installiert, erneut geprüft und gebaut; danach ersetzt sie die bisherige Website unter derselben URL. Das stellt die frühere Quellversion wieder her, ist aber keine Zusicherung eines byteidentischen Builds über beliebig veränderte Runner-/Node-Patchstände hinweg.

Das Pages-Artefakt eines Laufs wird standardmässig nur kurz aufbewahrt. Für eine spätere Wiederveröffentlichung deshalb einen neuen vollständigen Lauf mit dem Tag starten, nicht lediglich einen alten Deployment-Job mit bereits abgelaufenem Artefakt wiederholen. Schlagen die aktuellen Prüfungen für einen alten Tag fehl, bleibt auch dessen Deployment gesperrt.

Der erste tatsächliche Linux-Lauf auf GitHub, die Repository-Einstellungen, OIDC-Freigabe und die öffentlich ausgelieferte Seite können erst bei der späteren manuellen Veröffentlichung bestätigt werden. Eine lokale erfolgreiche Prüfung ist noch kein erfolgreiches Pages-Deployment.
