# Übungs-Repository „ausgaben“

Ein kleines Haushaltsbuch für die Kommandozeile. Du brauchst es für alle praktischen Teile des Buchs. Es hat keine Abhängigkeiten außer Node.js.

## Voraussetzungen

- Node.js 20 oder neuer (`node --version`)
- Git (`git --version`)

## Musterlösung prüfen

Kopiere den gesamten Ordner einschließlich der versteckten Projektdateien an einen freien Ort. Öffne das Terminal in deiner Kopie. Lies die Konfiguration, bevor du dem Projekt vertraust.

```bash
npm test
node bin/ausgaben.js budget --monat 2026-12
```

Erwartet sind 42 bestandene Tests und eine Warnung für „freizeit“ mit 3,75 € über dem Budget. Die Tests laufen ohne Modellaufruf. Für die Git-Beispiele und Hooks brauchst du zusätzlich ein eigenes lokales Repository mit Ausgangscommit. Prüfe in deiner Kopie mit `git rev-parse --show-toplevel` die Projektwurzel. Sie muss der kopierte Ordner sein. Direkt im übergeordneten Begleit-Repository stimmen die Pfade der Schutzregeln nicht.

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
| `src/budget.js` | Vergleicht Ausgaben und Monatsbudgets |
| `data/` | Enthält Ausgaben und Budgets |
| `scripts/` | Erstellt und prüft Monatsberichte samt JSON-Schema |
| `AGENTS.md`, `.codex/`, `.agents/` | Projektanweisungen, Konfiguration, Rules, Hooks und Skills |
| `plugins/` | Ausgaben-Toolkit |
| `.github/workflows/` | Automatisierte Abläufe für GitHub |
| `tests/` | Tests für `node --test`, Testdatensatz in `tests/fixtures/` |

Die Cent-Korrektur aus Kapitel 5 ist hier bereits enthalten. Für die Fehlersuche verwendest du den Ordner `uebungs-repo`.
