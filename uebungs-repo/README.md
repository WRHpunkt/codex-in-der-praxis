# Übungs-Repository „ausgaben“

Ein kleines Haushaltsbuch für die Kommandozeile. Du brauchst es für alle praktischen Teile des Buchs. Es hat keine Abhängigkeiten außer Node.js.

## Voraussetzungen

- Node.js 20 oder neuer (`node --version`)
- Git (`git --version`)

## Einrichten

Kopiere diesen Ordner an einen eigenen Ort, zum Beispiel nach `~/codex-uebung`, und mach ihn zu einem neuen Git-Repository. Unter Windows nimmst du dafür WSL.

```bash
cp -R ~/codex-in-der-praxis/uebungs-repo ~/codex-uebung
cd ~/codex-uebung
git init -b main
git config --get user.name
git config --get user.email
```

Git speichert Name und E-Mail-Adresse in jedem Commit. Fehlt eine Angabe oder möchtest du für die Übung andere Daten verwenden, ersetze die Beispiele und setze beide Werte nur für dieses Repository. Bei einem späteren Upload werden sie Teil der veröffentlichten Historie.

```bash
git config --local user.name "Erika Beispiel"
git config --local user.email "erika@example.org"
```

Sind beide Angaben richtig, erstelle den ersten Commit. Falls Git zuvor „Author identity unknown“ gemeldet hat, wiederhole nach der Korrektur den Commit. Prüfe mit `git log`, ob „Ausgangszustand“ erscheint, bevor du weiterarbeitest.

```bash
git add -- .gitignore README.md bin data package.json src tests
git commit -m "Ausgangszustand"
git log -1 --oneline
npm test
```

`npm test` sollte 11 bestandene Tests melden.

## Das Programm

```bash
node bin/ausgaben.js list                          # alle Ausgaben, neueste zuerst
node bin/ausgaben.js list --monat 2026-12          # nur Dezember 2026
node bin/ausgaben.js list --kategorie essen --limit 2
node bin/ausgaben.js add 12,50 Bäcker --kategorie essen
node bin/ausgaben.js add 3.20 Kaffee --datum 2026-12-13
node bin/ausgaben.js summe --monat 2026-12
```

Ohne `--datum` trägt `add` das heutige Datum ein. Ohne `--kategorie` erscheint die Ausgabe unter „sonstiges“.

Die Ausgaben stehen in `data/ausgaben.json`. Mit der Umgebungsvariable `AUSGABEN_FILE` liest das Programm eine andere Datei, etwa den Testdatensatz:

```bash
AUSGABEN_FILE=tests/fixtures/four-expenses.json node bin/ausgaben.js list
```

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `bin/ausgaben.js` | Startet das Programm |
| `src/cli.js` | Liest Befehl und Optionen, ruft die passende Funktion auf |
| `src/filter.js` | Wählt Ausgaben nach Monat und Kategorie aus, sortiert, begrenzt und summiert |
| `src/format.js` | Macht aus Ausgaben und Beträgen Textzeilen |
| `src/store.js` | Liest und schreibt die JSON-Datei |
| `tests/` | Tests für `node --test`, Testdatensatz in `tests/fixtures/` |

Im Programm steckt absichtlich ein kleiner Fehler. Du findest ihn in Kapitel 5.
