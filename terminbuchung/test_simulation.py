"""
Probelauf OHNE echte Buchung: freie Tage/Uhrzeiten und die Reservierung werden lokal vorgetaeuscht,
alle anderen schreibenden Anfragen an den Server werden blockiert. Prueft Navigation, Slotwahl und
Formular-Ausfuellung mit den Daten aus config.json.

    python test_simulation.py
"""
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone

sys.argv.append("--test")
import buchung  # noqa: E402  (liest config.json)
from playwright.sync_api import sync_playwright  # noqa: E402


def antwort(route, data):
    route.fulfill(status=200, content_type="application/json", body=json.dumps(data))


def handler(route):
    u, m = route.request.url, route.request.method
    heute = datetime.now().date()
    if "available_days" in u:
        tage = [{"day": str(heute + timedelta(days=d))} for d in (2, 3)]
        return antwort(route, {"available_days": tage, "duration": 60, "duration_minutes": 60})
    if "available_time_slots" in u:
        return antwort(route, {"appointment_slots_per_hour": 1, "duration": 60, "available_time_slots": [
            {"slot": 480, "time_of_slot": "08:00", "available": 0, "outdated": False},  # belegt
            {"slot": 540, "time_of_slot": "09:00", "available": 1, "outdated": False},
            {"slot": 600, "time_of_slot": "10:00", "available": 1, "outdated": False}]})
    if "/appointments/reservations" in u:
        ablauf = (datetime.now(timezone.utc) + timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M:%SZ")
        return antwort(route, {"key": "SIMULATION", "expiration": ablauf})
    if m != "GET":
        print("BLOCKIERT:", m, u)
        return route.abort()
    route.continue_()


with sync_playwright() as p:
    br = p.chromium.launch(headless=False, executable_path=os.environ.get("CHROMIUM_PATH") or None)
    page = br.new_page(locale="de-DE")
    page.route(re.compile(r".*/api/external/.*"), handler)
    b = buchung.Buchung(page)
    print("Status:", b.zur_terminauswahl())
    print("Slot gewaehlt (erwartet 09:00):", b.fruehesten_slot_waehlen())
    print("Formular vollstaendig:", b.formular_ausfuellen())
    print("Absende-Button:", page.locator('button[type="submit"]').all_inner_texts())
    page.screenshot(path=str(buchung.HIER / "simulation.png"), full_page=True)
    input("Screenshot: simulation.png - Enter zum Schliessen (es wird NICHT abgeschickt) ...")
    br.close()
