"""
Zeigt den Aufbau eines cleverQ-Terminportals und erzeugt eine passende Config-Vorlage.

Aufruf:
    python erkunden.py LK_MK_OD_strausberg
    python erkunden.py "https://cqm3.cleverq.de/public/appointments/LK_MK_OD_strausberg/index.html?lang=de"
    python erkunden.py LK_MK_OD_strausberg --config config.neu.json   # Vorlage schreiben

Nutzt nur den oeffentlichen Endpunkt, den die Seite selbst beim Laden abruft (sites/info).
Braucht keine Zusatzpakete.
"""
import html
import json
import re
import sys
import urllib.parse
import urllib.request

BASIS = "https://cqm3.cleverq.de"


def site_name(arg):
    m = re.search(r"/appointments/([^/?#]+)", arg)
    return m.group(1) if m else arg.strip("/")


def info_laden(name):
    q = urllib.parse.urlencode({"site_url_name": name, "locale": "de"})
    req = urllib.request.Request(f"{BASIS}/api/external/v4/sites/info?{q}",
                                 headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def html_zu_text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    name = site_name(sys.argv[1])
    d = info_laden(name)

    print(f"Standort: {d['name']}  (site_url_name={name}, id={d['id']})")
    print(f"Adresse:  {d.get('address')}, {d.get('zip_code')} {d.get('city')}")
    print(f"reCAPTCHA: {d.get('recaptcha')}   Datenschutz-Checkbox: {d.get('show_policy_checkbox')}   "
          f"belegte Slots sichtbar: {d.get('show_outdated_and_booked_slots')}")
    print()

    gruppen = {g["id"]: g["name"] for g in d.get("service_groups", [])}
    st_gruppen = {g["id"]: g["name"] for g in d.get("subtask_groups", [])}
    services = d.get("services", [])

    for gid, gname in gruppen.items():
        print(f"[Dienststelle] {gname}")
        for s in [s for s in services if gid in (s.get("service_group_ids") or [])]:
            print(f"   [Bereich] {s['name']}   (service_id={s['id']}, Dauer {s.get('duration_minutes')} Min., "
                  f"Warteliste={s.get('waiting_list_active')})")
            for t in s.get("subtasks", []):
                ug = [st_gruppen.get(x, x) for x in t.get("subtask_group_ids") or []]
                print(f"      [Anliegen] {t['name']}   (subtask_id={t['id']}"
                      + (f", Unterkategorie: {', '.join(map(str, ug))}" if ug else "") + ")")
            print("      Formularfelder:")
            for f in s.get("info_fields", []):
                extra = ""
                if f.get("options"):
                    extra = "  Optionen: " + " / ".join(o["value"] for o in f["options"])
                if f.get("desk_only"):
                    extra += "  (nur Sachbearbeitung, nicht im Online-Formular)"
                print(f"         {'*' if f.get('mandatory') else ' '} {f['label']}  [{f['type']}, id={f['id']}]{extra}")
            if s.get("description_html") or s.get("description"):
                print("      Hinweis: " + html_zu_text(s.get("description_html") or s.get("description"))[:300])
        print()

    if "--config" in sys.argv:
        ziel = sys.argv[sys.argv.index("--config") + 1]
        s = services[0] if services else {}
        gname = next((gruppen[g] for g in s.get("service_group_ids") or [] if g in gruppen), "")
        cfg = {
            "url": f"{BASIS}/public/appointments/{name}/index.html?lang=de",
            "dienststelle": gname,
            "bereich": s.get("name", ""),
            "unterkategorie": "",
            "anliegen": (s.get("subtasks") or [{}])[0].get("name", ""),
            "email": "",
            "felder": {f["label"]: ("TT.MM.JJJJ" if f["type"] == "bday" else "")
                       for f in s.get("info_fields", []) if f["type"] != "email"},
            "datenschutz_akzeptieren": True,
            "automatisch_absenden": False,
            "intervall_sekunden": 180,
        }
        with open(ziel, "w", encoding="utf-8") as fh:
            json.dump(cfg, fh, ensure_ascii=False, indent=2)
        print(f"Config-Vorlage geschrieben: {ziel}  (Werte eintragen, Bereich/Anliegen pruefen)")


if __name__ == "__main__":
    main()
