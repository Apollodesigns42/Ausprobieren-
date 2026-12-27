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

`verstecken/versteckspiel.html` ist ein Versteckspiel für zwei Kinder an einem Gerät. Jeder sucht sich eine von 30 Tierfiguren aus. Wer sich versteckt, wählt im gezeichneten Haus eine von sieben Etagen (Dachboden, 3. Stock, 2. Stock, 1. Stock, Erdgeschoss, Keller, Tiefkeller) oder geht nach draußen in den Garten, auf den Spielplatz oder in den Park. Dann wählt man einen von 34 Räumen oder Bereichen und eines von fünf Verstecken – oft Spielzeug wie Ritterburg, Kasperletheater, Pappkarton-Rakete, Kaufladen oder Bobbycar. Dann wird das Gerät weitergegeben, und der andere sucht.

Nach jedem Nachschauen zeigt ein Thermometer mit sieben Stufen, wie nah man ist (eiskalt, kühl, lauwarm, warm, sehr warm, heiß, kochend heiß), und ob es wärmer oder kälter als beim letzten Mal ist. Die Entfernung wird als Weg gerechnet: im Haus über die Treppen, nach draußen durch die Haustür, dann Garten, Spielplatz, Park. In den Stufen Leicht und Mittel gibt es dazu einen Richtungs-Tipp (weiter oben, weiter unten, raus an die frische Luft, zurück ins Haus, näher zum Haus, weiter weg). Dazu gibt es Hinweise (erst zur Etage, dann zum Raum, dann zum Versteck). In den leichteren Stufen wackelt das richtige Versteck ab und zu ein kleines bisschen. Wer findet, bekommt bis zu 3 Sterne; wer nicht gefunden wird, bekommt 2. Im Modus „Allein gegen den Computer“ versteckt sich in jeder Runde ein Computer-Tier (zum Beispiel Fuchs Fridolin) an einem zufälligen Ort, und das Kind sucht. In der Variante „Abwechselnd“ versteckt sich das Kind selbst und sieht Schritt für Schritt zu, wie der Computer sucht: welche Etage, welcher Raum, welches Versteck, mit Lupe und Liste der bisherigen Versuche. Der Computer nutzt dabei dieselben Heiß-kalt-Rückmeldungen und Tipps; bei „Leicht“ sucht er schusseliger (findet in etwa einem Drittel der Runden), bei „Schwer“ ziemlich schlau (etwa 70 %). Auf Wunsch wird nach jedem Nachschauen der kurze Richtungs-Tipp vorgelesen, zum Beispiel „Weiter oben suchen!“ (in der Android-App mit der Sprachausgabe des Handys). Tippt man eine Etage an, zeigt das Spiel ihre Räume groß als Karten mit einem kleinen Bild der Verstecke. Vor dem Start stellt man 2, 4, 6 oder 8 Runden ein; danach zeigt ein Siegertreppchen, wer gewonnen hat.

## Versteckspiel als Android-App

Die fertige App liegt in `verstecken/apk/Versteckspiel.apk` (Android 7 oder neuer, läuft ohne Internet). Zum Installieren die Datei aufs Handy laden, antippen und „Installation aus unbekannten Quellen“ für den Browser oder Dateimanager erlauben.

Das Android-Projekt steht in `verstecken/android/`. Es packt `verstecken/versteckspiel.html` in eine WebView und ersetzt dabei die Google-Schrift durch die mitgelieferte Datei `fredoka.woff2` (SIL Open Font License). Bauen mit installiertem Android SDK (Plattform 34, Build-Tools 34.0.0):

```
cd verstecken/android
echo "sdk.dir=/pfad/zum/android-sdk" > local.properties
gradle assembleRelease
```

Signiert wird mit einem eigenen App-Schlüssel: `verstecken/android/keystore.properties` nennt die Schlüsseldatei und das Passwort. Beide liegen nicht im Repository; ohne sie wird mit dem Debug-Schlüssel gebaut, und eine solche APK lässt sich nicht über die installierte App aktualisieren. Die Zurück-Taste geht im Haus eine Ebene zurück (Raum → Etage → Haus) und schließt erst dann die App.
