"""
Automatische Terminsuche/-buchung: Einschulungsuntersuchung Gesundheitsamt Strausberg (cleverQ).

Ablauf:
  1. Klickt Gesundheitsamt -> Bereich -> Anliegen -> "Weiter zur Terminauswahl".
  2. Steht dort "ausgebucht", wird nach `intervall_sekunden` (+ Zufall) erneut geprueft.
  3. Sobald Termine da sind: Alarm, fruehesten Slot anklicken, Formular ausfuellen,
     optional absenden. Das Browserfenster bleibt offen, damit du notfalls selbst
     weitermachen kannst.
  4. Danach: Bestaetigungslink in der E-Mail innerhalb von 3 Stunden anklicken!

Start:  python buchung.py            (sichtbarer Browser)
        python buchung.py --test     (nur einmal pruefen, nichts ausfuellen)
"""
import json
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

ZEIT_RE = re.compile(r"\b([01]?\d|2[0-3]):[0-5]\d\b")
AUSGEBUCHT_RE = re.compile(r"ausgebucht|keine Termine", re.I)


def log(msg):
    print(f"[{datetime.now():%d.%m. %H:%M:%S}] {msg}", flush=True)


def alarm(n=5):
    for _ in range(n):
        print("\a", end="", flush=True)
        time.sleep(0.4)


def klick_text(page, text, timeout=15000):
    """Klickt das erste sichtbare Element, das den Text enthaelt."""
    loc = page.get_by_text(re.compile(re.escape(text), re.I)).first
    loc.wait_for(state="visible", timeout=timeout)
    loc.scroll_into_view_if_needed()
    loc.click()
    page.wait_for_timeout(800)


def zur_terminauswahl(page):
    page.goto(CFG["url"], wait_until="networkidle")
    klick_text(page, "Gesundheitsamt")
    klick_text(page, CFG["bereich"])
    klick_text(page, CFG["anliegen"])
    klick_text(page, "Weiter zur Terminauswahl")
    page.wait_for_timeout(3000)


def termine_vorhanden(page):
    body = page.locator("body").inner_text()
    return not AUSGEBUCHT_RE.search(body)


def zeit_buttons(page):
    """Sichtbare, klickbare Elemente mit einer Uhrzeit (z.B. 08:00) im Text."""
    cands = page.locator("button, a, [role=button], li, td, div[class*=slot], span[class*=slot]")
    treffer = []
    for i in range(min(cands.count(), 400)):
        el = cands.nth(i)
        try:
            if not el.is_visible() or not el.is_enabled():
                continue
            t = el.inner_text().strip()
        except Exception:
            continue
        if t and len(t) < 40 and ZEIT_RE.search(t):
            treffer.append(el)
    return treffer


def fruehesten_slot_waehlen(page):
    slots = zeit_buttons(page)
    if not slots:
        # evtl. muss zuerst ein Tag im Kalender gewaehlt werden
        tage = page.locator(
            "[class*=available]:visible, [class*=free]:visible, "
            "td:not([class*=disabled]) button:not([disabled]):visible"
        )
        if tage.count():
            log("Waehle ersten verfuegbaren Tag im Kalender ...")
            tage.first.click()
            page.wait_for_timeout(2000)
            slots = zeit_buttons(page)
    if not slots:
        return False
    text = slots[0].inner_text().strip()
    log(f"Waehle fruehesten Slot: {text!r}")
    slots[0].scroll_into_view_if_needed()
    slots[0].click()
    page.wait_for_timeout(1500)
    # ggf. "Weiter"-Button nach der Slotwahl
    for t in ("Weiter", "Termin auswählen", "Auswählen"):
        b = page.get_by_role("button", name=re.compile(t, re.I))
        if b.count() and b.first.is_visible():
            b.first.click()
            page.wait_for_timeout(1500)
            break
    return True


def feld_beschreibungen(page):
    return page.locator("input:visible, textarea:visible, select:visible").evaluate_all(
        """els => els.map(e => {
            const t = [e.getAttribute('aria-label'), e.placeholder, e.name, e.id, e.type];
            if (e.labels) for (const l of e.labels) t.push(l.innerText);
            const w = e.closest('.form-group, mat-form-field, div');
            if (w) { const l = w.querySelector('label'); if (l) t.push(l.innerText); }
            return {typ: (e.type || e.tagName).toLowerCase(), text: t.filter(Boolean).join(' ').toLowerCase()};
        })"""
    )


def wert_fuer(text, typ):
    kind = "kind" in text
    if typ == "email" or "mail" in text:
        return CFG["email"]
    if typ == "tel" or any(k in text for k in ("telefon", "phone", "mobil", "handy")):
        return CFG["telefon"]
    if "geburt" in text or "birth" in text:
        return CFG["kind_geburtsdatum"]
    if "vorname" in text or "first" in text:
        return CFG["kind_vorname"] if kind else CFG["elternteil_vorname"]
    if any(k in text for k in ("nachname", "familienname", "last", "name")):
        return CFG["kind_nachname"] if kind else CFG["elternteil_nachname"]
    if typ == "textarea" or any(k in text for k in ("bemerk", "kommentar", "nachricht", "hinweis")):
        return CFG["bemerkung"]
    return None


def formular_ausfuellen(page):
    felder = page.locator("input:visible, textarea:visible, select:visible")
    for i, info in enumerate(feld_beschreibungen(page)):
        el = felder.nth(i)
        typ, text = info["typ"], info["text"]
        try:
            if typ == "checkbox":
                if CFG.get("datenschutz_akzeptieren") and not el.is_checked():
                    el.check()
                    log(f"Checkbox angehakt: {text[:60]}")
                continue
            if typ in ("hidden", "submit", "button", "radio", "search"):
                continue
            wert = wert_fuer(text, typ)
            if not wert:
                log(f"Feld nicht erkannt (bitte selbst ausfuellen): {text[:60]}")
                continue
            if typ == "date" and re.fullmatch(r"\d{2}\.\d{2}\.\d{4}", wert):
                d, m, y = wert.split(".")
                wert = f"{y}-{m}-{d}"
            el.fill(wert)
            log(f"Ausgefuellt: {text[:40]!r} -> {wert}")
        except Exception as e:
            log(f"Fehler bei Feld {text[:40]!r}: {e}")


def absenden(page):
    for t in ("Termin buchen", "Verbindlich buchen", "Buchen", "Absenden", "Bestätigen", "Termin reservieren"):
        b = page.get_by_role("button", name=re.compile(t, re.I))
        if b.count() and b.first.is_visible() and b.first.is_enabled():
            log(f"Klicke '{t}' ...")
            b.first.click()
            page.wait_for_timeout(4000)
            return True
    return False


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False)
        page = browser.new_page(locale="de-DE")
        versuch = 0
        while True:
            versuch += 1
            try:
                zur_terminauswahl(page)
                if termine_vorhanden(page):
                    break
                log(f"Versuch {versuch}: ausgebucht.")
            except PWTimeout as e:
                log(f"Versuch {versuch}: Seite hat nicht wie erwartet reagiert ({e.message.splitlines()[0]})")
            if TEST:
                input("Test beendet. Enter zum Schliessen ...")
                return
            pause = max(60, CFG.get("intervall_sekunden", 180)) + random.randint(0, 60)
            time.sleep(pause)

        log("TERMINE VERFUEGBAR!")
        alarm()
        page.screenshot(path=str(HIER / "termine.png"), full_page=True)
        if TEST:
            input("Test: Termine sichtbar, nichts ausgewaehlt. Enter zum Schliessen ...")
            return

        if fruehesten_slot_waehlen(page):
            formular_ausfuellen(page)
            page.screenshot(path=str(HIER / "formular.png"), full_page=True)
            if CFG.get("automatisch_absenden"):
                if absenden(page):
                    page.screenshot(path=str(HIER / "ergebnis.png"), full_page=True)
                    log("Abgeschickt. JETZT E-Mail pruefen und Bestaetigungslink klicken (3 Std.)!")
                else:
                    log("Absende-Button nicht gefunden - bitte im Browser selbst abschicken!")
            else:
                log("Formular ausgefuellt. Bitte im Browser pruefen und selbst abschicken!")
        else:
            log("Konnte keinen Slot automatisch waehlen - bitte im Browser selbst waehlen!")
        alarm(10)
        input("Browser bleibt offen. Enter zum Schliessen ...")
        browser.close()


if __name__ == "__main__":
    main()
