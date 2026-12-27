# AI and creativity

[Open the living meta-analysis](https://ligengpsy.github.io/ai-creativity-living-meta/)

The analysis dated 27 December 2026 covers 105 papers, 489 direct effects and all 489 network comparisons. Three comparisons connect humans, AI and human–AI collaboration. Each network estimate uses the connected evidence. The counts alongside each contrast describe direct evidence.

The research synthesis has not been peer reviewed. The analysis includes 25 planned moderators and one additional model-family classification. Availability varies by comparison and subset. The archive retains the earlier 105-paper v35 analysis and seven earlier published snapshots and their sensitivity analyses. The archive and the current analysis have separate data files.

## Network analysis in v36

Each of 21 complete three-arm outcomes contributes three comparisons with a common pooled SD and Hedges correction. Their covariance leaves two nonredundant contrasts per outcome. The network therefore has 489 comparisons and 468 nonredundant contrasts. The direct analyses retain the pairwise effect sizes. REML and cluster-robust CR2 inference use the nonredundant representation of the full model. We verified the estimates by generalized least squares using the full covariance and the corresponding random effects.

## Using the website

The evidence overview shows publication years and AI tools. Point to a segment or tap it to see its share of papers. Select a segment to open the corresponding paper list. The legend pages list named tools and versions. The ring includes all papers in the selected comparison.

The forest and funnel plots have separate comparison selectors. In Papers, search by author, title, DOI, model or paper ID. The button next to each citation opens the paper’s effect estimates.

The current [data file](data.json) includes network estimates and sampling covariance. The `sampling_covariance` rows give two effect IDs and a value. They contain the nonzero upper triangle, including the diagonal. Mirror off-diagonal entries and set omitted entries to zero.

## Verify a clean checkout

```sh
python3 -B tools/build.py --out _site
node --check _site/app.js
node --check _site/previous/app.js
node --check _site/archive/app.js
python3 -m http.server --directory _site 8080 --bind 127.0.0.1
```

Open http://127.0.0.1:8080/ in a browser. The build checks the allowed files, asset hashes, report and contrast counts, network estimates, rankings, direct models and moderator coverage. Only the twelve static assets under `_site` are served.

Pushes and monthly checks validate the frozen data. They do not run literature searches or publish changes. To publish a reviewed commit, run the Pages workflow manually on main with its full commit SHA in `approved_sha`.
