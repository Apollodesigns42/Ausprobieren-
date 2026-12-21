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

# Zuckerzauber

`zuckerzauber/` ist ein Drei-gewinnt-Spiel fürs Handy: 2000 Level in 100 Welten, ohne Werbung, ohne Käufe, ohne Internet.

- **Installieren:** `zuckerzauber/Zuckerzauber.apk` aufs Android-Handy laden und öffnen (Installation aus unbekannten Quellen erlauben).
- **Im Browser:** `zuckerzauber/Zuckerzauber.html` öffnen – eine einzige Datei, alles eingebettet.
- **Regeln:** Streifensteine (4 in einer Reihe), Wickelbonbons (L/T-Form), Zauberkugeln (5 in einer Reihe) und ihre Kombinationen; Ziele sind Punkte, Gelee, Schokoblöcke, Farben sammeln und Haselnüsse nach unten bringen; dazu Karamellgitter. Übrige Züge werden am Ende zu Bonuspunkten.
- **Booster:** Hammer, Kreuz, Mischen, +3 Züge – verdient durch 3 Sterne, jedes fünfte Level, Weltabschluss und ein Tagesgeschenk.
- **Schwierigkeit:** `tools/calibrate.js` spielt jedes Level dutzendfach mit einem Computerspieler und legt Zugzahl und Sternwerte so fest, dass es lösbar, aber knapp ist. Zu schwere Entwürfe werden schrittweise vereinfacht.

Aufbau: `src/engine.js` (Regeln, auch in Node lauffähig), `src/game.js` (Grafik, Ton, Menüs), `tools/levelgen.js` (Levelentwürfe), `src/levels-data.js` (erzeugt). Neu bauen:

```
node tools/calibrate.js 2000 48  # Level einstellen (gut eine Stunde; mit drittem Wert z. B. 1001 nur ab dort)
node tools/bundle.js             # Zuckerzauber.html
./build-apk.sh                   # Zuckerzauber.apk (braucht die Ubuntu-Pakete aus dem Skriptkopf)
```
