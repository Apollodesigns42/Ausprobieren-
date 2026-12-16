# cleverQ-Terminportal: Aufbau & Navigation

Stand: 08.12.2026. Ermittelt am Landkreis Märkisch-Oderland, Standort Strausberg
(Einschulungsuntersuchung). Erfolgreich gebucht nach ~2500 Prüfversuchen mit `buchung.py`.

## 1. URLs & Standorte

```
https://cqm3.cleverq.de/public/appointments/<site_url_name>/index.html?lang=de
```

| site_url_name               | Standort         | Dienststellen (Stand 12/2026)                                      |
|-----------------------------|------------------|--------------------------------------------------------------------|
| `LK_MK_OD_strausberg`       | Strausberg (id 50) | Gesundheitsamt → Bereich 1 / Bereich 2 → Einschulungsuntersuchung |
| `LK_MK_OD_seelow`           | Seelow (id 51)     | Gesundheitsamt (Einschulungsuntersuchung), Jagd- und Fischereibehörde |
| `LK_MK_OD_bad_freienwalde`  | Bad Freienwalde (id 67) | aktuell nichts öffentlich gelistet                           |
| `lk_kfz_maerkisch_oderland` | Straßenverkehrsamt Strausberg, Am Biotop 12 (id 41) | Zulassung, **Führerschein** (Umtausch, Ersterteilung, Abholung …) |
| `lk_mk_od_auslaenderangelegenheiten_diedersdorf` | Diedersdorf | Ausländerbehörde, Einbürgerung, Sozialamt … (nicht näher geprüft) |

Übersicht aller Standorte des Landkreises (verlinkt auf die Portale):
https://service.lkmol.de/dienstleistungen/-/egov-bis-detail/dienstleistung/17116/show

Führerschein-Umtausch: Dienststelle `Führerschein` → Kategorie `Umtausch „alter Führerschein“ …
Zimmer 108 o. 110` → Anliegen `Umtausch "alter Führerschein" (Papier- und Kartenführerschein)`.
Vorlage: `config.fuehrerschein.example.json`. Formular: Anrede (Herr/Frau/Divers), Vorname, Nachname,
Telefon (optional), E-Mail. Mitbringen: Ausweis/Pass, biometrisches Foto (≤ 2 Jahre), alter Führerschein;
bei DDR-Fahrerlaubnis 06/1968–05/1982 die VK30-Nachweiskarte. Bestätigung per E-Mail mit Reservierungscode.
Stand 15.12.2026: ausgebucht, laut Landkreis sehr hohe Nachfrage wegen Fristablauf beim Umtausch.
Erfolgreich gebucht am 16.12.2026 nach 223 Versuchen (Intervall 3–4 Min., unter Windows, Python 3.14).

Aktuellen Aufbau jederzeit anzeigen: `python erkunden.py <site_url_name>`.

## 2. Hierarchie (wie die Seite aufgebaut ist)

```
Standort (site)
└─ Dienststelle        = service_group   z.B. "Gesundheitsamt"            (Button, Text klicken)
   └─ Bereich          = service         z.B. "Bereich 2 - ..."           (Button; bestimmt Formularfelder!)
      └─ Unterkategorie= subtask_group   optional, z.B. "Abfallberatung"  (nur wenn vorhanden)
         └─ Anliegen   = subtask         z.B. "Online-Terminbuchung ..."  (Button)
            └─ Anzahl Vorgänge (−/1/+)  → Button "Weiter zur Terminauswahl"
               └─ Wochen-Reiter → Tag → Uhrzeit → Formular → "Termin jetzt verbindlich reservieren"
```

- Ausgewählte Buttons werden **weiß**, nicht gewählte bleiben blau.
- Jede Ebene klappt unterhalb der vorherigen auf (alles auf einer Seite, React-App, keine URL-Wechsel).
- Bereich 1/2 haben **eigene Formularfeld-IDs**, auch wenn die Beschriftungen gleich sind.
- Zuordnung Schule → Bereich steht im Beschreibungstext des Bereichs (z.B. Bereich 2 = Frau Ledwon,
  Eggersdorf, Hönow, Hoppegarten, Rehfelde, Strausberger Grundschulen; Bereich 1 = Frau Deja,
  Altlandsberg, Fredersdorf/Vogelsdorf, Petershagen …).

## 3. Sitzung & Bot-Schutz

- Der Server bettet im HTML einen `booking_session_key` ein
  (`<div data-react-class="WebAppointments" data-react-props="{… booking_session_key …}">`).
- **Leer** beim allerersten Aufruf ohne Session-Cookie `_cqm3_session` → Seite einmal neu laden.
- **Immer leer** für Headless-Browser (`HeadlessChrome` im User-Agent) und Skript-Clients (`curl`, …).
  Folge: Dialog „Ihre Sitzung ist abgelaufen …“ und API-Fehler `1013 No booking session found`.
  → Das Skript läuft deshalb bewusst mit sichtbarem Browser (`headless=False`).
- reCAPTCHA ist pro Standort schaltbar (`recaptcha` in sites/info). Strausberg: **aus**.
  Wird es eingeschaltet, muss der Mensch das Captcha lösen (`automatisch_absenden: false`).

## 4. API (Basis `https://cqm3.cleverq.de/api/external/v4/sites`)

| Methode | Pfad | Zweck |
|---|---|---|
| GET | `/info?site_url_name=…&locale=de` | Gesamte Konfiguration: Dienststellen, Bereiche, Anliegen, Formularfelder, Texte. **Öffentlich, ohne Sitzung.** |
| GET | `/<site_id>/appointments/available_days?service_id=…&from_day=…&to_day=…&subtask_items[]={"subtask_id":…,"number":1}&booking_session_key=…` | Freie Tage → `{"available_days":[{"day":"2026-12-09"}], "duration":…}` |
| GET | `/<site_id>/appointments/available_time_slots?service_id=…&day=…&show_all=true&subtask_items[]=…&booking_session_key=…` | Uhrzeiten → `{"available_time_slots":[{"slot":540,"time_of_slot":"09:00","available":1,"outdated":false}]}` |
| POST | `/<site_id>/appointments/reservations` | Slot vorläufig reservieren (beim Klick auf Uhrzeit) → `{"key":…}` |
| PATCH | `/<site_id>/appointments/reservations/<key>` | Reservierung mit Tag/Slot füllen → `{"key":…, "expiration":…}` |
| POST | `/<site_id>/appointments/book_reservations` | Verbindlich buchen (Formulardaten als `info_field_results`) |

Bei „ausgebucht“ liefert `available_days` eine leere Liste; die Seite zeigt dann
„Für Ihre Auswahl sind leider aktuell alle Termine ausgebucht.“

## 5. Selektoren (aus dem Quellcode der Seite)

| Element | Selektor / Erkennung |
|---|---|
| Dienststelle, Bereich, Anliegen | per sichtbarem Text klicken |
| Weiter | Text „Weiter zur Terminauswahl“ |
| Ausgebucht | Text enthält „ausgebucht“ |
| Sitzung abgelaufen | Text „Sitzung ist abgelaufen“ |
| Wochen-Reiter | `li.nav-item a.nav-link` |
| Freier Tag | `.day_box[aria-disabled="false"]` (belegt/leer: `aria-disabled="true"`, grau) |
| Freie Uhrzeit | `div[role="button"][aria-disabled="false"]:has(.time_slot)` |
| Belegte Uhrzeit | `aria-disabled="true"`, grau, Symbol ⊗ (werden angezeigt! `show_outdated_and_booked_slots`) |
| Textfeld | `input[name="<info_field_id>"]` |
| E-Mail (Typ `email`) | `input[name="email"]` + `input[name="email_confirm"]` |
| Geburtsdatum (Typ `bday`) | `input[name="bday_<id>.day"]`, `.month`, `.year` |
| Auswahl (Typ `options`) | Radio `input[name="<id>"]`, klicken über `label[for="<option_id>"]` (z.B. `61-1`) |
| Anrede (Typ `honorific_prefix[_other]`) | `label[for="gender-male"]` Herr, `gender-female` Frau, `gender-other` Divers |
| Vorname/Nachname (`given_name`/`family_name`) | `input[name="<id>"]` |
| Felder mit `desk_only: true` | erscheinen **nicht** im Online-Formular (nur Sachbearbeitung) → überspringen |
| Datenschutz | `#terms` (Checkbox, per CSS versteckt → per JS `click()`) |
| Absenden | `button[type="submit"]` „Termin jetzt verbindlich reservieren“ |

Nach Klick auf eine Uhrzeit erscheint „Ihr reservierter Terminzeitpunkt“ mit Countdown
(„Ihre Sitzung läuft ab in: 01:34:34“) und darunter das Formular.

## 6. Formular Einschulungsuntersuchung (Strausberg)

Pflicht: Nachname/Vorname des Kindes, Geburtsdatum, Geschlecht (männlich/weiblich/divers),
Telefonnummer, E-Mail-Adresse (Textfeld), Straße + Hausnummer, Postleitzahl, Stadt,
zuständige Schule (Regelschule), derzeit besuchte Kita bzw. Tagesmutter, E-Mail Adresse (+ Wiederholung).
Optional: Name eines zweiten Kindes.

## 7. Erfahrungen

- Termine werden in Schüben freigeschaltet und sind schnell weg; Prüfintervall 3–4 Min. hat gereicht
  (~2500 Versuche bis zum Erfolg).
- **Keine E-Mail-Bestätigung nötig** gewesen (anders als der Hinweistext behauptet): Es kam direkt eine
  Mail mit Termininfos und Anhängen (auszudruckende Formulare / Fragebogen).
- Die Seite wechselte im Lauf der Zeit Beschreibungstexte (z.B. Ansprechpartnerin), die Struktur blieb gleich.

## 8. Für eine andere Behörde / einen anderen Standort

```bash
python erkunden.py LK_MK_OD_seelow                         # Aufbau ansehen
python erkunden.py LK_MK_OD_seelow --config config.json    # Vorlage erzeugen
# config.json: dienststelle / bereich / unterkategorie / anliegen prüfen,
# unter "felder" Beschriftung → Wert eintragen
python buchung.py --test
```

`felder` hat Vorrang vor den festen Feldern (kind_vorname usw.); Schlüssel ist ein Teil der
Feldbeschriftung (Groß/Klein egal). Checkbox-Felder: Wert `ja`.
