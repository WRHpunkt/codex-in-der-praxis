# OpenAI Codex in der Praxis

Begleitmaterial zur **1. Auflage** des Selbstlernbuchs von Wolf Rainer Hann.

[Korrekturen und Aktualisierungen](AKTUALISIERUNGEN.md) · [Fehler melden](https://github.com/WRHpunkt/codex-in-der-praxis/issues)

## Herunterladen

Mit Git erhältst du das Material im Benutzerordner.

```bash
cd ~
git clone https://github.com/WRHpunkt/codex-in-der-praxis.git
```

Für die Beispiele im Buch verwende den [festen ZIP-Download zur Buchausgabe](https://github.com/WRHpunkt/codex-in-der-praxis/archive/refs/tags/buch-2026-12-r5.zip). Entpacke die Datei im Benutzerordner und benenne den entpackten Ordner in `codex-in-der-praxis` um.

## Loslegen

- Öffne die HTML-Dateien in **Uebungen** direkt im Browser. Die 18 Übungen funktionieren offline.
- Kopiere **uebungs-repo** in einen freien Ordner und folge der [Anleitung](uebungs-repo/README.md). Du brauchst Git und Node.js ab Version 20 mit npm. Der Rundungsfehler gehört zur Übung.
- Unter **uebungs-repo-loesung** findest du den [Endstand](uebungs-repo-loesung/README.md). Führe für einen Vergleich in jedem der beiden Ordner separat `npm test` aus. Erwartet werden 11 bzw. 42 bestandene Tests.

Verwende nur Beispieldaten. Lies Konfiguration, Hooks und Workflows, bevor du sie aktivierst. Modellaufrufe und externe Dienste können Kosten verursachen.

Die [MIT-Lizenz](LICENSE) gilt für das Material in diesem Repository. Das Buch ist ein unabhängiges Werk.
