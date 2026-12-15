# Terminbuchung cleverQ (Landkreis Märkisch-Oderland)

Prüft regelmäßig ein cleverQ-Terminportal. Sobald Termine freigeschaltet sind, wählt es den **frühesten freien**
Slot (belegte werden übersprungen), füllt das Formular aus und klickt „Termin jetzt verbindlich reservieren“.
Erfolgreich eingesetzt für die Einschulungsuntersuchung in Strausberg (12/2026).

| Datei | Zweck |
|---|---|
| `CLEVERQ.md` | **Aufbau & Navigation des Portals**: Hierarchie, API, Selektoren, Bot-Schutz, Erfahrungen |
| `erkunden.py` | Zeigt Dienststellen/Bereiche/Anliegen/Formularfelder eines Standorts, erzeugt Config-Vorlage |
| `buchung.py` | Das Buchungsskript |
| `test_simulation.py` | Probelauf mit vorgetäuschten freien Terminen, bucht nichts |
| `config.example.json` | Vorlage Einschulungsuntersuchung Strausberg |
| `config.fuehrerschein.example.json` | Vorlage Führerschein-Umtausch, Straßenverkehrsamt Strausberg |

## Einrichtung (einmalig, am PC)
```bash
pip install playwright
python -m playwright install chromium
```

## Für die Einschulungsuntersuchung Strausberg
```bash
cp config.example.json config.json   # Daten eintragen, Bereich prüfen
python buchung.py --test             # einmal durchklicken; nichts wird abgeschickt
python buchung.py                    # dauerhaft prüfen (alle 3–4 Min.) und buchen
```

## Für eine andere Behörde / einen anderen Standort
```bash
python erkunden.py LK_MK_OD_seelow                        # Aufbau anzeigen
python erkunden.py LK_MK_OD_seelow --config config.json   # Vorlage erzeugen, Werte unter "felder" eintragen
python test_simulation.py                                 # Formular-Ausfüllung prüfen, ohne zu buchen
python buchung.py
```

## Hinweise
* Das Skript öffnet ein sichtbares Chrome-Fenster. Lass PC und Fenster laufen (Energiesparmodus aus).
  Headless-Browser bekommen vom Portal keine Buchungssitzung (siehe `CLEVERQ.md`).
* `automatisch_absenden: false` → Skript füllt alles aus, schlägt Alarm, **du** klickst auf „reservieren“.
  Nötig, falls ein Standort reCAPTCHA einschaltet.
* Je nach Behörde kommt eine Bestätigungs-E-Mail mit Link (dann zügig klicken) oder direkt die Terminbestätigung.
* `config.json` enthält persönliche Daten und ist per `.gitignore` vom Commit ausgeschlossen.
