---
name: uebergabe-pruefen
description: Bereitet eine nur lesende Übergabe zur Prüfung vor, aus Git-Diff und beobachteten Testausgaben. Verwenden, wenn der Nutzer eine Übergabe, einen Übergabebericht oder einen Stand für die Prüfung verlangt. Nicht für Code-Reviews mit Funden (dafür /review) und nicht zum Ändern von Code.
---

Untersuche den Git-Status sowie die vorgemerkten und nicht
vorgemerkten Änderungen mit nur lesenden Befehlen. Hat der Nutzer
einen Commit oder Branch als Vergleichspunkt genannt, vergleiche
damit, sonst mit HEAD. Nenne den benutzten Vergleichspunkt in der
ersten Zeile.

Bearbeite keine Dateien, merke nichts vor, committe nicht und
führe keine Tests aus, auch nicht, um eine Lücke zu füllen.

Verwende diese Überschriften in dieser Reihenfolge:

### Was sich geändert hat
Fasse die im Diff sichtbaren Verhaltensänderungen zusammen und
nenne die betroffenen Dateien. Liste nicht versionierte Pfade
getrennt auf, wenn du ihren Inhalt nicht untersucht hast.

### Tests und beobachtete Ergebnisse
Kopiere jeden genauen Testbefehl aus der Ausgabe dieser Sitzung
und nenne sein beobachtetes Ergebnis mit der Anzahl der Tests.
Gibt es keine Testausgabe, schreib „Keine Testausgabe gefunden“.
Unterscheide Ergebnisse, die der Nutzer nur meldet, von Ausgaben,
die du selbst gesehen hast. Schließe nie aus einer Testdatei oder
einem Befehl in README oder AGENTS.md darauf, dass Tests bestehen.

### Fehlende Belege
Benenne Verhalten, das die vorhandenen Belege nicht bestätigen.
Unterscheide einen beobachteten Fehler von einem unbekannten
Ergebnis.
