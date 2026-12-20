# Apollo Werkbank

Eine kleine Gestaltungs-Werkbank für den Browser. Fünf Farben wandern durch alle Werkzeuge:

- **Farben** – Paletten nach Harmonie mischen, Farben sperren, Kontraste nach WCAG prüfen, als CSS, Tailwind oder JSON exportieren
- **Verlauf** – Mesh-, lineare und konische Verläufe mit ziehbaren Punkten, CSS zum Kopieren
- **Schrift** – Schriftpaare und Größenskala nach musikalischen Intervallen
- **Generator** – Grafiken aus der Palette (Strömung, Umlaufbahn, Kacheln), reproduzierbar über einen Startwert, Export als SVG
- **Prompt** – Bildprompts aus Motiv, Stil, Licht, Kamera und Palette
- **Sammlung** – alles Gespeicherte, liegt im `localStorage` des Browsers

## Starten

Kein Build, keine Abhängigkeiten. `index.html` im Browser öffnen oder einen beliebigen statischen Server starten:

```
python3 -m http.server 8000
```

`node tools/build-artifact.mjs <Zieldatei>` fasst alles zu einer einzelnen HTML-Datei zusammen.

# Mein Takt

`takt/mein-takt.html` ist eine Handy-App für Gesundheit und Gewohnheiten: Wasser, Bewegung, Schlaf und Stimmung abhaken, dazu fünf Kurz-Workouts von 4 bis 12 Minuten mit Timer, Tönen und Wochenübersicht. Die Datei ist für die Veröffentlichung als Claude-Artifact geschrieben; dort werden die Einträge im Claude-Konto gespeichert, sonst im Browser.

# Versteckspiel

`verstecken/versteckspiel.html` ist ein Versteckspiel für zwei Kinder an einem Gerät. Ein Spieler sucht sich eine von 13 Tierfiguren aus (Katze, Hase, Fuchs, Bär, Maus, Hund, Panda, Pinguin, Frosch, Schwein, Löwe, Eule, Einhorn) und wählt im gezeichneten Haus eine Etage (Dachboden, Obergeschoss, Erdgeschoss, Keller), einen Raum und eines von vier Verstecken – oder geht in den Garten (Spielplatz, Gemüsebeet, Hof). Dann wird das Gerät weitergegeben, und der andere Spieler sucht. Nach jedem Nachschauen zeigt ein Thermometer mit sieben Stufen, wie nah man ist (eiskalt, kühl, lauwarm, warm, sehr warm, heiß, kochend heiß), und ob es wärmer oder kälter als beim letzten Mal ist, dazu gibt es Hinweise (erst zur Etage, dann zum Raum, dann zum Versteck). In den leichteren Stufen wackelt das richtige Versteck ab und zu ein kleines bisschen. Wer findet, bekommt bis zu 3 Sterne; wer nicht gefunden wird, bekommt 2. Vor dem Start stellt man 2, 4, 6 oder 8 Runden ein; danach zeigt ein Siegertreppchen, wer gewonnen hat.
