"""Validate a frozen research snapshot and create a new, current and archive Pages artifact."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import tempfile

ROOT = Path(__file__).resolve().parent.parent
ASSETS = {
    "index.html": "2b2739bf201739e637aef82df61a1cd33326b35f86a66e07b56e30d8e6aa772c",
    "styles.css": "e8612260cd19613374a0423a791f99b277a713d819223b8d555a64ffa294c4e4",
    "app.js": "4226e7d452da8f9974909170f9d95b1f7a54265df62523eda87c329fd96a8a1c",
    "data.json": "adbbec3fc4b0f29a275490136f7d511cf056864dc8fd0715f67d9d9d609902d9",
    "archive/index.html": "64772d58f0f29788365d8fbabada372ad7f7e10070e0b9f1f614896f9dc3ecca",
    "archive/styles.css": "a5ba3b3996104a163ea226c2e69fe89e0a09cfebc48e243440fc27ff9ce7e5c9",
    "archive/app.js": "a7553054234482c39c21cecd430f6285cdd2f21d1c6aa5e23ebc566c8852705a",
    "archive/data.json": "43dd9511540289440b1b8a51be112875aa79358c6da51f5d26aeec96a2f50dd7",
    "previous/index.html": "c8c84978806c70cff89efa5a8df3fbf85bb06c4152a5abca4c8d727122d0ec2a",
    "previous/styles.css": "6670bbe9b485acdc8703848031ba80c1082dd02a25084a6d593b1bb323d3686b",
    "previous/app.js": "f6018f714953f0f85a2ed75522b6b5e46c5c64ce9959027bde78c541298452c3",
    "previous/data.json": "933ea9b06f6e2c82fe7d3eb76a8c0325957d9740b415dc351080fde37d090dd3"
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
                require(rel in {".github", ".github/workflows", "tools", "archive", "previous"}, "Unexpected folder.")
            else:
                require(item.is_file() and rel in INVENTORY, "Unexpected file.")
                files.add(rel)
    require(files == INVENTORY, "Snapshot inventory mismatch.")

def validate_archive(d):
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

def validate_covariance(d):
    import math
    from collections import defaultdict
    fit = d["cases"]["v36"]
    groups = defaultdict(list)
    records = {x["effect"]:x for x in d["pool"]}
    order = {k:i for i,k in enumerate(records)}
    cov = {}
    for a,b,val in d["sampling_covariance"]:
        require(order[a] <= order[b] and (a,b) not in cov and math.isfinite(val), "Covariance entries invalid.")
        cov[a,b] = val
    def value(i,j):
        return cov.get((i,j),cov.get((j,i),0))
    def close(a,b):
        return math.isclose(a,b,rel_tol=1e-9,abs_tol=1e-10)
    for k,x in records.items():
        require(x["network"] and math.isfinite(x["net_g"]) and x["net_v"]>0 and
                close(value(k,k),x["net_v"]), "Network effect mismatch.")
        groups[x["group"]].append(k)
    multi = [g for g in groups.values() if len(g)>1]
    require(len(multi)==21 and all(len(g)==3 for g in multi), "Unexpected three-arm structure.")
    for g in multi:
        by_edge={records[k]["edge"]:k for k in g}
        a,b,c=[by_edge[edge] for edge in d["edges"]]
        require(len({records[k]["common_sd"] for k in g})==1 and records[a]["common_sd"]>0
                and len({records[k]["common_J"] for k in g})==1 and records[a]["common_J"]>0
                and all(records[k]["three"] for k in g)
                and close(records[c]["net_g"],records[a]["net_g"]-records[b]["net_g"]),
                "Three-arm g mismatch.")
        require(all(close(value(c,j),value(a,j)-value(b,j)) for j in records),
                "Covariance is inconsistent with the contrast equations.")
    for s,rank in (("all",468),("three",43)):
        z=fit[s]
        require(z["network_effects"]-len(multi)==rank==z["nonredundant"] and
                z["three_arm_outcomes"]==len(multi) and z["Qdf"]==rank-2, "Rank mismatch.")
    require(d["history"][-1]["id"]=="v36" and d["history"][-1]["network"]==len(records),
            "Current history does not agree with the data.")

def validate_current(d):
    require(set(d) == {"cases","refs","pool","annotations","coding","edges","packages","searchLog",
            "evidence","moderation","versions","history","archive_versions","screening_counts","review","sampling_covariance"},
            "Unexpected current snapshot schema.")
    require(set(d["cases"]) == {"v36"} and d["versions"] == ["v36","v35"]+d["archive_versions"][::-1]
            and len(d["history"]) == len(d["versions"]) == 9, "Release selection mismatch.")
    refs = {r["report_id"] for r in d["refs"]}
    require(len(refs) == len(d["refs"]) == 105 and refs == {r["id"] for r in d["pool"]}
            and all(x["doi"] or x.get("source_url") for x in d["refs"]), "Check citations.")
    for dataset in (d["review"], d["evidence"]["v36"]):
        require(len(dataset) == 105 and refs == {r["report_id"] for r in dataset}, "Report mismatch.")
    require(sum(d["screening_counts"].values()) == 127 and d["screening_counts"]["quantitative"] == 105,
            "Screening totals changed.")
    for item in d["review"]:
        subset = [x for x in d["pool"] if x["id"] == item["report_id"]]
        require((len(subset),sum(x["network"] for x in subset)) == (item["direct"],item["network"]),
                "Per-paper counts disagree with the pooled rows.")
    validate_covariance(d)
    case = d["cases"]["v36"]
    es = {r["effect"] for r in d["pool"]}
    require(len(es) == len(d["pool"]) == 489 and es == set(d["annotations"]) == set(d["coding"])
            and all(len(i) == 26 for i in d["coding"].values()), "Effect metadata mismatch.")
    require(set(case["raw"]) == set(range(489)) and len(case["fits"]) == 24 and
            d["edges"] == ["Human-AI vs Human","AI-only vs Human","Human-AI vs AI-only"],
            "Unexpected comparison structure.")
    for scope,expected in (("all",(105,489,489)), ("three",(6,64,64))):
        z = case[scope]
        rows = [r for r in d["pool"] if scope == "all" or r["three"]]
        require(expected == (z["reports"],z["direct_effects"],z["network_effects"]) ==
                (len({r["id"] for r in rows}),len(rows),sum(r["network"] for r in rows)), "Check counts.")
        require({r["node"] for r in z["nodes"]} == {"Human-AI","Human","AI-only"} and
                abs(sum(r["rank_score"] for r in z["nodes"])-1.5)<1e-8, "Unexpected P-scores.")
        targets = {r["comparison"]: r["estimate"] for r in z["network"]}
        a,b,c = [targets[e] for e in d["edges"]]
        require(abs(a-b-c)<1e-9, "Network contrasts disagree.")
        for i,edge in enumerate(d["edges"]):
            obs = [r for r in rows if r["edge"] == edge]
            for model in ("three_level","two_level","fixed","unweighted"):
                fit = case["fits"][f"{scope}|{i}|{model}"]
                result = d["packages"]["models"][fit["models"]][0]
                require(result["n"] == len(obs) and result["k"] == len({r["id"] for r in obs}),
                        "Direct model sample mismatch.")
        mod = d["moderation"][scope]
        require(len(mod) == 26 and sum(r["p"] is not None for r in mod) == (25 if scope=="all" else 3),
                "Check moderator coverage.")


def main():
    arg = argparse.ArgumentParser()
    arg.add_argument("--out", required=True, choices=["_site"])
    target = ROOT / arg.parse_args().out
    require(not target.exists() and not target.is_symlink(), "Choose a fresh checkout.")
    inspect_tree()
    contents = {key: (ROOT/key).read_bytes() for key in ASSETS}
    for key,expected in ASSETS.items():
        require(hashlib.sha256(contents[key]).hexdigest() == expected, "Reviewed asset changed.")
    validate_archive(json.loads(contents["archive/data.json"]))
    require(ASSETS["archive/data.json"].encode() in contents["archive/app.js"], "Archive mismatch.")
    require(ASSETS["previous/data.json"].encode() in contents["previous/app.js"], "Previous archive mismatch.")
    validate_current(json.loads(contents["data.json"]))
    require(ASSETS["data.json"].encode() in contents["app.js"], "Page and data disagree.")
    with tempfile.TemporaryDirectory(dir=ROOT) as folder:
        stage = Path(folder)/"artifact"
        stage.mkdir()
        (stage/"archive").mkdir()
        (stage/"previous").mkdir()
        for filename,data in contents.items():
            (stage/filename).write_bytes(data)
        require(not target.exists(), "Output already exists.")
        stage.rename(target)
    print("Verified 105 papers, 489 direct and network effects, 468 nonredundant contrasts, moderator tests and the separate public archive.")

if __name__ == "__main__":
    main()
