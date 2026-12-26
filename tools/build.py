"""Validate a frozen research snapshot and create a new, four-file Pages artifact."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import tempfile

ROOT = Path(__file__).resolve().parent.parent
ASSETS = {
    "index.html": "35758ba3d81abe5845359077b7ccf9d6808a7056273b1f8ae2573ab8941ff8ec",
    "styles.css": "a1684a128185ba1ae76aa257c3879e52c4ec12e66221e0f10949a5fc82b8ec79",
    "app.js": "ae10cc4bfe22744a882f91e768f72d7d75a405c6529b643e9c6ff2ed7a9c997f",
    "data.json": "43dd9511540289440b1b8a51be112875aa79358c6da51f5d26aeec96a2f50dd7"
}
INVENTORY = set(ASSETS) | {
    ".gitignore", ".gitattributes", "tools/build.py", "README.md",
    ".github/workflows/pages.yml", ".github/workflows/monthly.yml",
}

def require(test, message):
    if not test:
        raise SystemExit(message)

def inspect_tree():
    files = set()
    for base, dirs, names in os.walk(ROOT):
        place = Path(base)
        if place == ROOT and ".git" in dirs:
            dirs.remove(".git")
        for name in dirs + names:
            item = place / name
            require(not item.is_symlink() and not getattr(item, "is_junction", lambda: False)(),
                    "Linked paths are not allowed.")
            rel = item.relative_to(ROOT).as_posix()
            if name in dirs:
                require(rel in {".github", ".github/workflows", "tools"}, "Unexpected folder.")
            else:
                require(item.is_file() and rel in INVENTORY, "Unexpected file.")
                files.add(rel)
    require(files == INVENTORY, "Snapshot inventory mismatch.")

def validate(d):
    require(set(d) == {"versions","scenarios","cases","edges","refs","pool","packages","risk"},
            "Unrecognized snapshot schema.")
    require(len(d["versions"]) == 7 and len(d["scenarios"]) == 10 and
            set(d["versions"]) | set(d["scenarios"]) == set(d["cases"]) and
            len(d["cases"]) == 16 and len(d["edges"]) == 3, "Unexpected analysis set.")
    refs = {r["report_id"] for r in d["refs"]}
    require(len(refs) == len(d["refs"]) == 127 and sum(bool(r["doi"]) for r in d["refs"]) == 109,
            "Bibliography changed.")
    require(d["edges"] == ["Human-AI vs Human", "AI-only vs Human", "Human-AI vs AI-only"]
            and all(row["edge"] in d["edges"] for row in d["pool"]), "Unexpected comparison.")
    for case in d["cases"].values():
        require(set(case) == {"raw", "all", "three", "fits"} and len(case["fits"]) == 24,
                "Unexpected analysis structure.")
        for scope in ("all","three"):
            z = case[scope]
            rows = [d["pool"][i] for i in case["raw"] if scope == "all" or d["pool"][i]["three"]]
            ids = {x["id"] for x in rows}
            require(ids <= refs and len(ids) == z["reports"] and len(rows) == z["direct_effects"]
                    and sum(x["network"] for x in rows) == z["network_effects"], "Effect counts changed.")
            require({x["comparison"] for x in z["network"]} == set(d["edges"]) and
                    {x["node"] for x in z["nodes"]} == {"Human-AI","Human","AI-only"} and
                    abs(sum(x["rank_score"] for x in z["nodes"])-1.5) < 1e-8, "Network mismatch.")
            for index,edge in enumerate(d["edges"]):
                selected = [x for x in rows if x["edge"] == edge]
                for model in ("three_level","two_level","fixed","unweighted"):
                    fit = case["fits"][f"{scope}|{index}|{model}"]
                    result = d["packages"]["models"][fit["models"]][0]
                    require(result["n"] == len(selected) and result["k"] == len({x["id"] for x in selected})
                            and len(d["packages"]["coverage"][fit["coverage"]]) == 7, "Direct fit mismatch.")
    core = d["cases"]["126"]["all"]
    require((core["reports"],core["direct_effects"],core["network_effects"]) == (126,533,516),
            "Unexpected default snapshot.")

def main():
    arg = argparse.ArgumentParser()
    arg.add_argument("--out", required=True, choices=["_site"])
    target = ROOT / arg.parse_args().out
    require(not target.exists() and not target.is_symlink(), "Choose a fresh checkout.")
    inspect_tree()
    contents = {key: (ROOT/key).read_bytes() for key in ASSETS}
    for key,expected in ASSETS.items():
        require(hashlib.sha256(contents[key]).hexdigest() == expected, "Reviewed asset changed.")
    validate(json.loads(contents["data.json"]))
    require(ASSETS["data.json"].encode() in contents["app.js"], "Page and data disagree.")
    with tempfile.TemporaryDirectory(dir=ROOT) as folder:
        stage = Path(folder)/"artifact"
        stage.mkdir()
        for filename,data in contents.items():
            (stage/filename).write_bytes(data)
        require(not target.exists(), "Output already exists.")
        stage.rename(target)
    print("Verified 16 analysis selections, 384 direct fits and four static assets.")

if __name__ == "__main__":
    main()
