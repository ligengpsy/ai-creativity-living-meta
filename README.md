# AI and creativity

[Open the living meta-analysis](https://ligengpsy.github.io/ai-creativity-living-meta/)

The analysis dated 27 December 2026 covers 105 papers, 489 observed effects and 468 network inputs. Three comparisons connect humans, AI and human–AI collaboration. Each network estimate uses the connected evidence. The counts alongside each contrast describe direct evidence.

The research synthesis has not been peer reviewed. The analysis includes 25 planned moderators and one additional model-family classification. Availability varies by comparison and subset. The archive retains seven earlier published snapshots and their sensitivity analyses. The archive and the current analysis have separate data files.

## Verify a clean checkout

```sh
python3 -B tools/build.py --out _site
node --check _site/app.js
node --check _site/archive/app.js
python3 -m http.server --directory _site 8080 --bind 127.0.0.1
```

Open http://127.0.0.1:8080/ in a browser. The build checks the allowed files, asset hashes, report and contrast counts, network estimates, rankings, direct models and moderator coverage. Only the eight static assets under `_site` are served.

Pushes and monthly checks validate the frozen data. They do not run literature searches or publish changes. To publish a reviewed commit, run the Pages workflow manually on main with its full commit SHA in `approved_sha`.
