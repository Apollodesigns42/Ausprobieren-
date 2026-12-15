"""
Automatische Terminbuchung: Einschulungsuntersuchung, Gesundheitsamt Strausberg (cleverQ).

Ablauf:
  1. Seite laden, Gesundheitsamt -> Bereich -> Anliegen -> "Weiter zur Terminauswahl".
  2. Keine Termine ("ausgebucht")? -> nach `intervall_sekunden` (+ Zufall) erneut pruefen.
  3. Termine da: Alarm, ersten freien Tag + ersten freien Slot waehlen (= fruehester Termin),
     Formular mit den Daten aus config.json ausfuellen, Datenschutz bestaetigen und
     (wenn `automatisch_absenden`) "Termin jetzt verbindlich reservieren" klicken.
  4. DANACH: Bestaetigungslink in der E-Mail innerhalb von 3 Stunden anklicken!

Die Selektoren stammen aus dem Quellcode der Seite (Stand 01.12.2026). Die Formularfelder
werden zur Laufzeit aus der Seiten-Konfiguration (sites/info) gelesen und per Beschriftung
zugeordnet, d.h. Bereich 1 und 2 funktionieren gleichermassen.

Start:  python buchung.py           dauerhaft pruefen und buchen
        python buchung.py --test    einmal pruefen; bei freien Terminen nur ausfuellen, NICHT absenden
"""
import json
import os
import random
import re
import sys
import time
from datetime import datetime
from pathlib import Path

from playwright.sync_api import TimeoutError as PWTimeout
from playwright.sync_api import sync_playwright

HIER = Path(__file__).resolve().parent
CFG = json.loads((HIER / "config.json").read_text(encoding="utf-8"))
TEST = "--test" in sys.argv

# Beschriftung im Formular (Kleinbuchstaben, Teilstring) -> Schluessel in config.json.
# Reihenfolge wichtig: spezifischere Eintraege zuerst.
FELDER = [
    ("nachname des zweiten kindes", "zweites_kind_nachname"),
    ("vorname des zweiten kindes", "zweites_kind_vorname"),
    ("nachname des kindes", "kind_nachname"),
    ("vorname des kindes", "kind_vorname"),
    ("geburtsdatum", "kind_geburtsdatum"),
    ("geschlecht", "kind_geschlecht"),
    ("telefon", "telefon"),
    ("e-mail", "email"),
    ("straße", "strasse"),
    ("postleitzahl", "plz"),
    ("stadt", "stadt"),
    ("schule", "schule"),
    ("kita", "kita"),
    ("anrede", "anrede"),
    ("vorname", "vorname"),
    ("nachname", "nachname"),
    ("information", "information"),
]


def log(msg):
    print(f"[{datetime.now():%d.%m. %H:%M:%S}] {msg}", flush=True)


def alarm(n=5):
    for _ in range(n):
        print("\a", end="", flush=True)
        time.sleep(0.4)


def config_key(label):
    l = label.lower()
    for teil, key in FELDER:
        if teil in l:
            return key
    return None


class Buchung:
    def __init__(self, page):
        self.page = page
        self.site_info = None
        page.on("response", self._on_response)

    def _on_response(self, resp):
        if "/api/external/v4/sites/info" in resp.url and resp.ok:
            try:
                self.site_info = resp.json()
            except Exception:
                pass

    # ---------- Navigation ----------
    def session_key(self):
        return self.page.evaluate(
            """() => { const el = document.querySelector('[data-react-props]');
                       return el ? JSON.parse(el.dataset.reactProps).booking_session_key || '' : ''; }"""
        )

    def laden(self):
        # Der Server vergibt den booking_session_key erst, wenn das Session-Cookie existiert.
        for _ in range(3):
            self.page.goto(CFG["url"], wait_until="networkidle")
            if self.session_key():
                return
            self.page.wait_for_timeout(2000)
        raise RuntimeError("Keine Buchungssitzung vom Server erhalten (booking_session_key leer).")

    def klick_text(self, text, timeout=15000, exact=False):
        loc = self.page.get_by_text(text, exact=exact).first
        loc.wait_for(state="visible", timeout=timeout)
        loc.scroll_into_view_if_needed()
        loc.click()
        self.page.wait_for_timeout(800)

    def zur_terminauswahl(self):
        """Gibt 'frei', 'ausgebucht' oder 'sitzung' zurueck."""
        self.laden()
        # Ebenen: Dienststelle -> Bereich -> (Unterkategorie) -> Anliegen. Leere Werte = Ebene ueberspringen.
        if CFG.get("dienststelle", "Gesundheitsamt"):
            self.klick_text(CFG.get("dienststelle", "Gesundheitsamt"), exact=True)
        if CFG.get("bereich"):
            self.klick_text(re.compile("^" + re.escape(CFG["bereich"])))
        if CFG.get("unterkategorie"):
            self.klick_text(re.compile(re.escape(CFG["unterkategorie"])))
        self.klick_text(re.compile(re.escape(CFG["anliegen"])))
        self.klick_text("Weiter zur Terminauswahl")
        tag = self.page.locator('.day_box[aria-disabled="false"]')
        voll = self.page.get_by_text(re.compile(r"ausgebucht", re.I))
        abgelaufen = self.page.get_by_text(re.compile(r"Sitzung ist abgelaufen", re.I))
        for _ in range(30):
            if abgelaufen.count():
                return "sitzung"
            if self.page.locator(".day_box").count() or tag.count():
                return "frei"
            if voll.count():
                return "ausgebucht"
            self.page.wait_for_timeout(500)
        return "ausgebucht" if voll.count() else "unklar"

    # ---------- Termin waehlen ----------
    def ersten_freien_tag(self):
        tage = self.page.locator('.day_box[aria-disabled="false"]')
        if tage.count():
            return tage.first
        # Tage sind nach Wochen in Reitern gruppiert -> Reiter der Reihe nach durchgehen
        reiter = self.page.locator("li.nav-item a.nav-link")
        for i in range(reiter.count()):
            reiter.nth(i).click()
            self.page.wait_for_timeout(1000)
            if tage.count():
                return tage.first
        return None

    def fruehesten_slot_waehlen(self):
        tag = self.ersten_freien_tag()
        if tag is None:
            log("Kein freier Tag gefunden.")
            return False
        log(f"Tag: {tag.get_attribute('aria-label')} {tag.inner_text().strip()}")
        tag.scroll_into_view_if_needed()
        tag.click()
        slots = self.page.locator('div[role="button"][aria-disabled="false"]:has(.time_slot)')
        try:
            slots.first.wait_for(state="visible", timeout=15000)
        except PWTimeout:
            log("Keine freien Uhrzeiten an diesem Tag gefunden.")
            return False
        slot = slots.first
        log(f"Uhrzeit: {slot.inner_text().strip()}")
        slot.scroll_into_view_if_needed()
        slot.click()
        # Nach der Slotwahl erscheint das Datenformular
        try:
            self.page.locator('input[name="email"], #terms, button[type="submit"]').first.wait_for(
                state="visible", timeout=20000
            )
        except PWTimeout:
            weiter = self.page.get_by_role("button", name=re.compile("Weiter", re.I))
            if weiter.count():
                weiter.first.click()
                self.page.wait_for_timeout(2000)
        return True

    # ---------- Formular ----------
    def service(self):
        if not self.site_info:
            return None
        services = self.site_info.get("services", [])
        for s in services:
            if CFG.get("bereich") and s.get("name", "").startswith(CFG["bereich"]):
                return s
        # Ohne Bereich: den Service nehmen, zu dem das Anliegen gehoert
        for s in services:
            if any(CFG["anliegen"] in t.get("name", "") for t in s.get("subtasks", [])):
                return s
        return services[0] if len(services) == 1 else None

    def wert_fuer(self, label):
        """Wert fuer ein Formularfeld: erst config['felder'] (frei, fuer andere Behoerden), dann Standardzuordnung."""
        l = label.lower()
        for teil, wert in (CFG.get("felder") or {}).items():
            if teil.lower() in l and str(wert).strip():
                return str(wert).strip(), teil
        key = config_key(label)
        return (str(CFG.get(key, "") or "").strip() if key else ""), key

    def formular_ausfuellen(self):
        svc = self.service()
        if not svc:
            log("Formulardefinition nicht gefunden - bitte selbst ausfuellen!")
            return False
        ok = True
        email_gesetzt = False
        for f in svc["info_fields"]:
            if f.get("desk_only"):
                continue  # nur fuer Sachbearbeitung, im Online-Formular nicht vorhanden
            wert, key = self.wert_fuer(f["label"])
            if not wert:
                if f.get("mandatory"):
                    log(f"FEHLT in config.json: {f['label']} ({key})")
                    ok = False
                continue
            fid, typ = str(f["id"]), f["type"]
            try:
                if typ == "email":
                    self.page.fill('input[name="email"]', wert)
                    if self.page.locator('input[name="email_confirm"]').count():
                        self.page.fill('input[name="email_confirm"]', wert)
                    email_gesetzt = True
                elif typ == "bday":
                    d, m, y = re.split(r"[.\-/]", wert)
                    self.page.fill(f'input[name="bday_{fid}.day"]', d.zfill(2))
                    self.page.fill(f'input[name="bday_{fid}.month"]', m.zfill(2))
                    self.page.fill(f'input[name="bday_{fid}.year"]', y)
                elif typ == "options":
                    opt = next(
                        (o for o in f.get("options", []) if o["value"].lower() == wert.lower()), None
                    )
                    if not opt:
                        log(f"Option '{wert}' fuer {f['label']} unbekannt "
                            f"(moeglich: {[o['value'] for o in f.get('options', [])]})")
                        ok = False
                        continue
                    self.page.locator(f'label[for="{opt["id"]}"]').click()
                elif typ in ("honorific_prefix", "honorific_prefix_other"):
                    ids = {"herr": "gender-male", "frau": "gender-female", "divers": "gender-other"}
                    if wert.lower() not in ids:
                        log(f"Anrede '{wert}' unbekannt (moeglich: Herr / Frau / Divers)")
                        ok = False
                        continue
                    self.page.locator(f'label[for="{ids[wert.lower()]}"]').click()
                elif typ == "check_box":
                    box = self.page.locator(f'input[name="{fid}"]')
                    if wert.lower() in ("ja", "true", "1", "x") and not box.is_checked():
                        box.evaluate("e => e.click()")
                else:
                    self.page.fill(f'input[name="{fid}"], textarea[name="{fid}"]', wert)
                log(f"  {f['label']}: {wert}")
            except Exception as e:
                log(f"Fehler bei {f['label']}: {e}")
                ok = False
        if not email_gesetzt and self.page.locator('input[name="email"]').count():
            self.page.fill('input[name="email"]', CFG["email"])
            if self.page.locator('input[name="email_confirm"]').count():
                self.page.fill('input[name="email_confirm"]', CFG["email"])
        terms = self.page.locator("#terms")
        if terms.count() and CFG.get("datenschutz_akzeptieren"):
            # Die echte Checkbox ist per CSS versteckt -> Klick direkt am Element ausloesen
            if terms.get_attribute("type") == "checkbox":
                if not terms.is_checked():
                    terms.evaluate("e => e.click()")
                angehakt = terms.is_checked()
            else:
                if terms.get_attribute("aria-checked") != "true":
                    terms.evaluate("e => e.click()")
                angehakt = terms.get_attribute("aria-checked") == "true"
            log(f"  Datenschutzhinweis akzeptiert: {angehakt}")
            ok = ok and angehakt
        return ok

    def absenden(self):
        btn = self.page.locator('button[type="submit"]').filter(
            has_text=re.compile("verbindlich|reservieren|buchen", re.I)
        )
        if not btn.count():
            btn = self.page.locator('button[type="submit"]')
        if not btn.count():
            return False
        log(f"Klicke '{btn.first.inner_text().strip()}' ...")
        btn.first.click()
        self.page.wait_for_timeout(8000)
        return True


def main():
    pfad = os.environ.get("CHROMIUM_PATH")
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False, executable_path=pfad or None)
        page = browser.new_page(locale="de-DE")
        b = Buchung(page)
        versuch = 0
        while True:
            versuch += 1
            try:
                status = b.zur_terminauswahl()
            except (PWTimeout, RuntimeError) as e:
                status = f"Fehler: {str(e).splitlines()[0]}"
            if status == "frei":
                break
            log(f"Versuch {versuch}: {status}")
            if TEST:
                page.screenshot(path=str(HIER / "test.png"), full_page=True)
                log("Test beendet (Screenshot: test.png).")
                input("Enter zum Schliessen ...")
                return
            pause = max(60, CFG.get("intervall_sekunden", 180)) + random.randint(0, 60)
            time.sleep(pause)

        log("TERMINE VERFUEGBAR!")
        alarm()
        page.screenshot(path=str(HIER / "termine.png"), full_page=True)

        if b.fruehesten_slot_waehlen():
            vollstaendig = b.formular_ausfuellen()
            page.screenshot(path=str(HIER / "formular.png"), full_page=True)
            if TEST:
                log("Test: Formular ausgefuellt, NICHT abgeschickt.")
            elif CFG.get("automatisch_absenden") and vollstaendig:
                if b.absenden():
                    page.screenshot(path=str(HIER / "ergebnis.png"), full_page=True)
                    log("Abgeschickt (Screenshot: ergebnis.png).")
                    log("JETZT E-Mail pruefen und Bestaetigungslink innerhalb von 3 Std. klicken!")
                else:
                    log("Absende-Button nicht gefunden - bitte im Browser selbst abschicken!")
            else:
                log("Bitte Angaben im Browser pruefen und selbst auf "
                    "'Termin jetzt verbindlich reservieren' klicken!")
        else:
            log("Konnte keinen Slot automatisch waehlen - bitte im Browser selbst waehlen!")
        alarm(10)
        input("Browser bleibt offen. Enter zum Schliessen ...")
        browser.close()


if __name__ == "__main__":
    main()
