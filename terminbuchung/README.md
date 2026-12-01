# Terminbuchung Einschulungsuntersuchung (Gesundheitsamt Strausberg)

Prüft regelmäßig die cleverQ-Terminseite. Sobald Termine freigeschaltet sind, wählt es den **frühesten**
Slot, füllt das Formular aus und schickt es auf Wunsch ab.

## Einrichtung (einmalig, am PC)
```bash
pip install playwright
python -m playwright install chromium
cp config.example.json config.json   # danach config.json mit euren Daten ausfüllen
```

## Benutzung
```bash
python buchung.py --test   # einmal durchklicken und prüfen, ob die Navigation klappt
python buchung.py          # dauerhaft prüfen (alle 3–4 Min.), PC + Skript laufen lassen
```

* `automatisch_absenden: false` (Standard): Das Skript füllt alles aus und schlägt Alarm, **du** klickst auf „Buchen“.
  Auf `true` setzen, wenn du dem Skript nach einem Test vertraust.
* Nach dem Buchen kommt eine E-Mail: Den Bestätigungslink **innerhalb von 3 Stunden** anklicken, sonst verfällt der Termin.
* Felder, die das Skript nicht erkennt, werden in der Konsole gemeldet. Die füllst du dann direkt im offenen Browser aus.
* `config.json` enthält eure persönlichen Daten und ist per `.gitignore` vom Commit ausgeschlossen.
