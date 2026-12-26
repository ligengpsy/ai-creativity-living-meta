# Creativity & AI

**Exploratory research update, not peer reviewed.** This static snapshot is dated 26 December 2026. New literature searches have not started.

The default network includes 126 reports, 533 observed effect sizes and 516 network inputs. Seven evidence checkpoints and nine additional sensitivity scenarios are available. The separate high-risk table has no effect on the default analysis. The network contrast between people working with AI and AI alone is estimated through a shared human reference.

The report list links to papers and preprints with matched titles and DOIs. Reports without a confirmed citation are represented by codes. Citation availability does not change the estimates. The page loads only the local snapshot. DOI links open when selected.

## Local preview

In a fresh checkout, run the following with Python 3.10+ and Node.js.

```sh
python3 -B tools/build.py --out _site
node --check _site/app.js
python3 -m http.server 8000 --bind 127.0.0.1 --directory _site
```

Open `http://127.0.0.1:8000/`. Use localhost or HTTPS so the browser can check the data checksum. The build requires a new output directory and includes exactly four files.

## Publication

Use GitHub Actions as the Pages source. Review changes to the entire commit, including the workflows, before publication. Protect the main branch and the github-pages deployment environment.

Pushes and pull requests to `main` validate the snapshot. The monthly job runs the same checks on the first day of each month at 04:17 UTC and can also be run manually. It never retrieves literature, changes data or deploys.

To publish a reviewed snapshot, select **Research snapshot Pages**, select `main` and supply the full 40-character lowercase commit SHA in `approved_sha`. A blank input runs validation only. A different commit or branch cannot pass the publication check. The workflow sends only the four validated assets to Pages.
