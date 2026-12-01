# Terminbuchung Einschulungsuntersuchung (Gesundheitsamt Strausberg)

Prüft regelmäßig die cleverQ-Terminseite. Sobald Termine freigeschaltet sind, wählt es den **frühesten freien**
Slot (belegte werden übersprungen), füllt das Formular aus und klickt „Termin jetzt verbindlich reservieren“.

## Einrichtung (einmalig, am PC)
```bash
pip install playwright
python -m playwright install chromium
cp config.example.json config.json   # danach config.json mit euren Daten ausfüllen
```

Pflichtangaben in `config.json` (so fragt das Formular sie ab):
Nachname/Vorname des Kindes, Geburtsdatum (`TT.MM.JJJJ`), Geschlecht (`männlich`/`weiblich`/`divers`),
Telefonnummer, E-Mail, Straße + Hausnummer, PLZ, Stadt, zuständige Schule (Regelschule), derzeitige Kita/Tagesmutter.

## Benutzung
```bash
python buchung.py --test   # einmal durchklicken; bei freien Terminen nur ausfüllen, NICHT absenden
python buchung.py          # dauerhaft prüfen (alle 3–4 Min.) und automatisch buchen
```

* Das Skript öffnet ein sichtbares Chrome-Fenster. Lass PC und Fenster laufen (Energiesparmodus aus).
* Die Seite gibt Headless-Browsern bewusst keine Buchungssitzung, deshalb läuft das Skript absichtlich sichtbar.
* `automatisch_absenden: false` → Skript füllt alles aus, schlägt Alarm, **du** klickst auf „reservieren“.
* Nach dem Buchen kommt eine E-Mail: Bestätigungslink **innerhalb von 3 Stunden** anklicken (auch im Spam schauen!),
  sonst verfällt der Termin.
* Zu prüfen: Bei `bereich` muss der Bereich stehen, zu dem eure Grundschule gehört (Liste auf der Seite).
* `config.json` enthält eure persönlichen Daten und ist per `.gitignore` vom Commit ausgeschlossen.
