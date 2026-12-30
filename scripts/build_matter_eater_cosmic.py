#!/usr/bin/env python3
"""
Build static/js/matter_eater/cosmic_data.js for Matter Eater's Cosmic stage from:
  1. Real cosmic ladder bridging Black Hole/Galaxy -> Observable Universe:
       Galaxy -> Galaxy Cluster -> Supercluster -> Supercluster Complex
       -> Galactic Filament -> Great Wall -> Observable Universe
  2. The user-provided size-comparison CSV:
       scripts/raw_size_comparison.csv
       (copied from "Raw Project Sheet_ Size comparsion from 0 to ABSOLUTE INFINITY...")
     starting right after "Observable Universe".

Filtering rules:
- EXCLUDE distance/measure/number-only entries (e.g. "107 Folded Paper",
  "The Googol Meters", "Grahams number", Category in Measures/Speed/Distance/Googology Milestone,
  or names/descriptions that are purely a distance or number).
- EXCLUDE blank rows, placeholders ("????", "---"), "[INFO]", "(Planned)" entries.
- EXCLUDE rows with profanity in the name/description so it stays kid-safe.
- Deduplicate repeated names while preserving the exact CSV progression order.
- Clean MediaWiki UNIQ--postMath garbage & trim giant repeated finale walls of text.
- Reuse matching local WebP artwork from static/images/alldimensions/ where available.
- Assign logical Roblox-style growNeed (2..7) and smallerValue (0.20..0.50) to every object.
- Assign clean valid #rrggbb colors to every object.
"""
import colorsys
import csv
import hashlib
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_PATH = os.path.join(ROOT, "scripts", "raw_size_comparison.csv")
IMG_DIR = os.path.join(ROOT, "static", "images", "alldimensions")
OUT_JS = os.path.join(ROOT, "static", "js", "matter_eater", "cosmic_data.js")

TIER_LABELS = {
    "cosmic": "Cosmic Scale",
    "universal": "Universal & Multiversal",
    "omnispace": "Omnispace & Beyond",
    "transcendent": "Transcendent & Finale",
}

BAD_CATEGORIES = {"measures", "measure", "speed", "distance", "googology milestone", "googlogy milestones"}

# Pure distance/number/measurement name patterns (NOT actual objects)
DISTANCE_NAME_RE = re.compile(
    r"^(?:"
    r"the\s+googol\s+meters?|"
    r"graham'?s?\s+number|"
    r"\d+\s+folded\s+paper|"
    r"\d[\d,.\s]*(?:meters?|metres?|km|kilometers?|light.?years?|ly|parsecs?|miles?|feet|foot|yards?|inches?|cm|mm|au)|"
    r"(?:one|a|1)\s+(?:light|parsec|meter|metre|mile|nautical|astronomical|sound)|"
    r"[\d^↑{}(),.\s]+\s*(?:m|meters?|ly|light.?years?)"
    r")$",
    re.I,
)
DISTANCE_DESC_RE = re.compile(
    r"^(?:"
    r"\d[\d,.\s]*zero(?:es|s)\s+in\s+meters?|"
    r"the\s+length\s+of\s+paper|"
    r"\{?\d[\d,\s{}]*\}?\s*meters?|"
    r"(?:is\s+)?(?:just\s+|merely\s+)?a\s+(?:distance|length|measurement|unit\s+of)"
    r")$",
    re.I,
)

# Explicit distance/non-object rows
EXCLUDE_EXACT = {
    "107 folded paper",
    "the googol meters",
    "grahams number",
    "graham's number",
    "heaven and hell",
    "1730 - the mountain",
    "superspacial void - pantherium",
    "superspacial megaverse",
    "----",
    "---",
    "--",
    "-",
    "????",
    "???",
}

PROFANITY_RE = re.compile(
    r"\b(fuck\w*|shit\w*|bitch\w*|asshole\w*|cunt\w*|dick\w*|porn\w*|nigger\w*|fag\w*|retard\w*|bastard\w*)\b",
    re.I,
)

PLAN_INFO_RE = re.compile(r"\[INFO\]|\(planned\)|extended list \(planned\)", re.I)

# Real cosmic structures bridging Black Hole/Galaxy -> Observable Universe
REAL_COSMIC_LADDER = [
    {
        "id": "cosmic_galaxy",
        "name": "Galaxy",
        "tier": "cosmic",
        "category": "Cosmic Scale",
        "sizeLabel": "~100,000 ly across",
        "isSpine": True,
        "artKind": "galaxy",
        "image": None,
        "accentHex": "#9fb4ff",
        "coreColor": "#fff3d6",
        "rimColor": "#7f9bff",
        "secondaryColor": "#ff8ec7",
        "description": "A gigantic spinning city of hundreds of billions of stars, glowing gas clouds, dark matter, and a supermassive black hole at its heart — like our Milky Way!",
        "funFact": "Our Milky Way has roughly 100 to 400 billion stars and takes about 230 million years to spin once.",
        "growNeed": 6,
        "smallerValue": 0.25,
    },
    {
        "id": "cosmic_galaxy_cluster",
        "name": "Galaxy Cluster",
        "tier": "cosmic",
        "category": "Cosmic Scale",
        "sizeLabel": "~10 million ly across",
        "isSpine": True,
        "artKind": "cluster",
        "image": None,
        "accentHex": "#ffd48a",
        "coreColor": "#fff8e0",
        "rimColor": "#ffaa5c",
        "secondaryColor": "#a8bfff",
        "description": "Hundreds to thousands of galaxies bound together by gravity inside a vast pool of superheated X-ray gas and dark matter, like the Virgo Cluster.",
        "funFact": "The Virgo Cluster holds more than 1,300 galaxies and pulls on our own Local Group!",
        "growNeed": 5,
        "smallerValue": 0.30,
    },
    {
        "id": "cosmic_supercluster",
        "name": "Supercluster",
        "tier": "cosmic",
        "category": "Cosmic Scale",
        "sizeLabel": "~520 million ly across",
        "isSpine": True,
        "artKind": "supercluster",
        "image": None,
        "accentHex": "#b49eff",
        "coreColor": "#f4eeff",
        "rimColor": "#8f6dff",
        "secondaryColor": "#7cdbff",
        "description": "A colossal gathering of galaxy clusters and groups flowing together toward shared gravitational basins, like our home Laniakea Supercluster.",
        "funFact": "'Laniakea' means 'immense heaven' in Hawaiian — it contains about 100,000 galaxies!",
        "growNeed": 3,
        "smallerValue": 0.30,
    },
    {
        "id": "cosmic_supercluster_complex",
        "name": "Supercluster Complex",
        "tier": "cosmic",
        "category": "Cosmic Scale",
        "sizeLabel": "~1 billion ly long",
        "isSpine": True,
        "artKind": "complex",
        "image": None,
        "accentHex": "#7be3ff",
        "coreColor": "#eaffff",
        "rimColor": "#45b8f5",
        "secondaryColor": "#c08cff",
        "description": "A sprawling network of linked superclusters stretching roughly a billion light-years across, such as the Pisces–Cetus Supercluster Complex where we live.",
        "funFact": "It contains about 60 galaxy clusters and a billion trillion Suns of mass!",
        "growNeed": 3,
        "smallerValue": 0.45,
    },
    {
        "id": "cosmic_galactic_filament",
        "name": "Galactic Filament",
        "tier": "cosmic",
        "category": "Cosmic Scale",
        "sizeLabel": "~1.4 billion ly long",
        "isSpine": True,
        "artKind": "filament",
        "image": None,
        "accentHex": "#ff96d1",
        "coreColor": "#ffeaf7",
        "rimColor": "#f05cb3",
        "secondaryColor": "#79c8ff",
        "description": "A glowing thread of the cosmic web made of thousands of galaxies and dark matter stretching between giant empty voids, like the Sloan Great Wall.",
        "funFact": "Cosmic filaments weave together like a giant 3D spiderweb filling the entire universe!",
        "growNeed": 5,
        "smallerValue": 0.45,
    },
    {
        "id": "cosmic_great_wall",
        "name": "Great Wall",
        "tier": "cosmic",
        "category": "Cosmic Scale",
        "sizeLabel": "~10 billion ly long",
        "isSpine": True,
        "artKind": "great_wall",
        "image": None,
        "accentHex": "#ffaa70",
        "coreColor": "#fff3e0",
        "rimColor": "#ff6e42",
        "secondaryColor": "#ffd86b",
        "description": "One of the largest known structures in the entire observable cosmos: an immense sheet of superclusters and filaments like the Hercules–Corona Borealis Great Wall.",
        "funFact": "Even traveling at the speed of light, it would take 10 billion years to cross from one end to the other!",
        "growNeed": 5,
        "smallerValue": 0.35,
    },
    {
        "id": "cosmic_observable_universe",
        "name": "Observable Universe",
        "tier": "cosmic",
        "category": "Cosmic Scale",
        "sizeLabel": "~93 billion ly across",
        "isSpine": True,
        "artKind": "universe",
        "image": None,
        "accentHex": "#8fd4ff",
        "coreColor": "#fff8e8",
        "rimColor": "#4f8eff",
        "secondaryColor": "#d18cff",
        "description": "Everything we can ever see from Earth: roughly 2 trillion galaxies wrapped inside the faint afterglow of the Big Bang (the Cosmic Microwave Background).",
        "funFact": "Because space itself expands, the edge of what we can see is 46.5 billion light-years away in every direction!",
        "growNeed": 3,
        "smallerValue": 0.35,
    },
]


def slugify(name):
    s = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")
    return s[:64] or "entry"


def hsv_hex(h, s, v):
    r, g, b = colorsys.hsv_to_rgb(h % 1.0, max(0.0, min(1.0, s)), max(0.0, min(1.0, v)))
    return f"#{int(r * 255):02x}{int(g * 255):02x}{int(b * 255):02x}"


def palette_for(name, tier, idx):
    digest = int(hashlib.md5(name.encode("utf-8", errors="ignore")).hexdigest()[:8], 16)
    base_h = ((digest % 360) / 360.0 + idx * 0.007) % 1.0
    if tier == "omnispace":
        s = 0.72
    elif tier == "transcendent":
        s = 0.80
    else:
        s = 0.65
    return (
        hsv_hex(base_h, s, 0.96),          # accentHex
        hsv_hex(base_h, 0.18, 1.00),       # coreColor
        hsv_hex(base_h + 0.06, 0.78, 0.78),# rimColor
        hsv_hex(base_h + 0.32, 0.72, 0.95),# secondaryColor
    )


def clean_text(s, max_len=360):
    if not s:
        return ""
    s = str(s)
    # Remove MediaWiki math parser artifacts like `'"`UNIQ--postMath-00000001-QINU`"'`
    s = re.sub(r"['\"]*`?UNIQ--postMath-[^`'\"\s]*`?['\"]*[\x7f]*", "", s)
    s = s.replace("\x7f", "").replace("\r", " ").replace("\n", " ")
    s = re.sub(r"\s+", " ", s).strip()
    if s in {"-", "—", "–", "N/A", "n/a", "?", "??"}:
        return ""
    if len(s) > max_len:
        s = s[:max_len].rsplit(" ", 1)[0].rstrip(",;:") + "…"
    return s


def build_image_index():
    """Map normalized slug -> /static/images/alldimensions/<file> for optional art reuse."""
    idx = {}
    if not os.path.isdir(IMG_DIR):
        return idx
    for fn in os.listdir(IMG_DIR):
        if not fn.lower().endswith((".webp", ".png", ".jpg", ".jpeg")):
            continue
        stem = os.path.splitext(fn)[0]
        if stem.startswith("ad_"):
            stem = stem[3:]
        idx[stem.lower()] = f"/static/images/alldimensions/{fn}"
    return idx


def should_exclude(name, desc, cat):
    low = name.strip().lower()
    if not low or len(low) < 2:
        return "blank"
    if low in EXCLUDE_EXACT:
        return "explicit"
    if set(low) <= set("-_=*?.! "):
        return "placeholder"
    if cat.strip().lower() in BAD_CATEGORIES:
        return f"category:{cat}"
    if PLAN_INFO_RE.search(name):
        return "planned_or_info"
    if DISTANCE_NAME_RE.match(name.strip()):
        return "distance_name"
    if desc and DISTANCE_DESC_RE.match(desc.strip()):
        return "distance_desc"
    if PROFANITY_RE.search(name) or PROFANITY_RE.search(desc):
        return "profanity"
    return None


def main():
    img_map = build_image_index()
    with open(CSV_PATH, encoding="utf-8-sig", errors="replace") as f:
        rows = list(csv.reader(f))

    obs_idx = None
    for i, r in enumerate(rows):
        if len(r) > 1 and r[1].strip().lower() == "observable universe":
            obs_idx = i
            break
    if obs_idx is None:
        raise RuntimeError("Could not find 'Observable Universe' row in CSV")

    csv_items = []
    excluded = []
    seen_names = set()
    current_class = ""
    raw_after = rows[obs_idx + 1:]

    for offset, r in enumerate(raw_after):
        name = clean_text(r[1] if len(r) > 1 else "", max_len=140)
        cls_raw = clean_text(r[4] if len(r) > 4 else "", max_len=120)
        if cls_raw:
            current_class = cls_raw
        desc_full = clean_text(r[5] if len(r) > 5 else "", max_len=360)
        desc_simple = clean_text(r[10] if len(r) > 10 else "", max_len=280)
        size_raw = clean_text(r[11] if len(r) > 11 else "", max_len=80)
        cat_raw = clean_text(r[12] if len(r) > 12 else "", max_len=60)
        contains = clean_text(r[9] if len(r) > 9 else "", max_len=160)

        reason = should_exclude(name, desc_full, cat_raw)
        if reason:
            if reason != "blank":
                excluded.append((name[:50], reason))
            continue

        norm = re.sub(r"\s+", " ", name.lower())
        if norm in seen_names:
            excluded.append((name[:50], "duplicate"))
            continue
        seen_names.add(norm)

        # Tier assignment follows the CSV's natural progression
        pos = len(csv_items)
        if pos < 190:
            tier = "universal"
        elif pos < 520:
            tier = "omnispace"
        else:
            tier = "transcendent"

        # Try exact slug match in existing local image folder (nice bonus visuals!)
        img_key = slugify(name)
        img_url = img_map.get(img_key)
        if not img_url and img_key.startswith("the_"):
            img_url = img_map.get(img_key[4:])

        accent, core, rim, sec = palette_for(name, tier, pos)

        # Keep descriptions clean, kid-friendly, and informative
        desc = desc_simple or desc_full
        if not desc:
            if current_class:
                desc = f"From {current_class} in the Size Comparison from 0 to Absolute Infinity."
            else:
                desc = "A cosmic structure beyond the universe from the Size Comparison from 0 to Absolute Infinity."

        fun_fact = ""
        if contains:
            fun_fact = f"Contains: {contains}"
        elif current_class:
            fun_fact = f"Class: {current_class}"

        size_label = size_raw or "Beyond measure"

        # Major milestone check (Cluster, Supercluster, Megacluster, Hyperverse, Barrel, Godspace, Absolute, Bnath, Box, Class change)
        is_milestone = bool(cls_raw) or bool(
            re.search(
                r"\b(omnispace|barrelspace|godspace|absolute space|absoluter space|absolutest space|"
                r"near everything|bnathverse|the box|the barrel|omniverse|multiverse|hyperverse|"
                r"metaverse|xenoverse|ultraverse|archverse|finale|greatest)\b",
                name,
                re.I,
            )
        )

        csv_items.append({
            "id": f"sc_{offset}_{img_key[:28]}",
            "name": name,
            "tier": tier,
            "category": TIER_LABELS[tier],
            "sizeLabel": size_label,
            "isSpine": is_milestone,
            "artKind": tier,
            "image": img_url,
            "accentHex": accent,
            "coreColor": core,
            "rimColor": rim,
            "secondaryColor": sec,
            "description": desc,
            "funFact": fun_fact,
            "classLabel": current_class,
        })

    # Assign snappy Roblox-style growNeed (2..5 for smooth progression across ~1,800+ entries)
    # and proportional smallerValue (0.25..0.50) so everything you eat counts!
    for i, item in enumerate(csv_items):
        nxt = csv_items[i + 1] if i + 1 < len(csv_items) else None
        if nxt and nxt["isSpine"]:
            need = 4
            smaller = 0.35
        elif item["isSpine"]:
            need = 3
            smaller = 0.40
        elif i < 40:
            # First stretch right past Observable Universe: brisk 2-3 merges
            need = 3 if i % 2 == 0 else 2
            smaller = 0.40
        else:
            # Huge catalog: keep most peers at snappy 2 merges so kids can climb far!
            need = 2
            smaller = 0.50
        item["growNeed"] = need
        item["smallerValue"] = smaller

    full_list = REAL_COSMIC_LADDER + csv_items

    # Summary stats
    tier_counts = {}
    need_dist = {}
    with_img = 0
    for item in full_list:
        tier_counts[item["tier"]] = tier_counts.get(item["tier"], 0) + 1
        need_dist[item["growNeed"]] = need_dist.get(item["growNeed"], 0) + 1
        if item.get("image"):
            with_img += 1

    print(f"Total cosmic + CSV size-comparison objects: {len(full_list)}")
    print(f"  With matched local images: {with_img}")
    print(f"  Tier counts: {tier_counts}")
    print(f"  growNeed distribution: {dict(sorted(need_dist.items()))}")
    print(f"  Excluded ({len(excluded)} non-blank):")
    for nm, rsn in excluded[:30]:
        print(f"    - {nm!r} ({rsn})")
    if len(excluded) > 30:
        print(f"    ... and {len(excluded) - 30} more")

    print("\nSample requested items present:")
    for item in full_list:
        if item["name"].lower() in {
            "omnispace megacluster", "omnispace hyperverse", "barrelspace", "barrelplexspace",
            "barrelplexianspace", "barrelplexianianspace", "godspace", "godspace cluster",
            "godspace supercluster", "godspace megacluster", "the absolute space",
            "the absoluter space", "the absolutest space", "near everything",
            "bnathverse", "super bnathverse",
        }:
            print(f"  OK: {item['name']:28s} | need={item['growNeed']} | size={item['sizeLabel'][:28]}")

    header = (
        "// Auto-generated by scripts/build_matter_eater_cosmic.py\n"
        "// Real cosmic ladder (Galaxy -> Great Wall -> Observable Universe) plus all\n"
        "// filtered non-distance objects from the Size Comparison 0 to Absolute Infinity CSV.\n"
        "// Players CANNOT start as any of these; earn them by growing & merging.\n"
        "window.MATTER_EATER_COSMIC = "
    )
    payload = {
        "mergeNeeded": 3,
        "tierLabels": TIER_LABELS,
        "objects": full_list,
    }
    os.makedirs(os.path.dirname(OUT_JS), exist_ok=True)
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write(header)
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print(f"\nWrote {OUT_JS} ({os.path.getsize(OUT_JS):,} bytes)")


if __name__ == "__main__":
    main()
