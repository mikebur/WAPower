# East King County PUD archive

Open **EKC-PUD Archive** at the bottom of the WAPower homepage. The archive at `/ekc-pud-archive` covers the Yes to East King County PUD campaign from November 2019 through December 2022. Treat campaign claims, contact information and deadlines as historical material.

## Reading and searching

Search the 24 pages and 12 documents by title or by words in the text. Search runs in the browser using a static index. Words in scanned images may be absent. The **PDFs** filter shows the document library. Each document opens locally in a new tab or downloads directly.

Each article identifies its original URL in plain text, gives the UTC capture time and offers a Wayback Machine verification link. Verification is optional and takes you to an external site. Reading and searching require no external service, account, database or WAPower counter. Text size and contrast preferences can persist in this tab. The archive collects no searches or submissions.

Six links from the December 2022 homepage have no capture in the source collection. See **Archive coverage** for the paths. Unavailable campaign links are marked in the text. Petition, donation and signup instructions survive only as historical content.

## Rebuild from source

Normal builds use the files in Git. To refresh the archive, extract the source package outside the repository. The input directory must contain `manifest.json`, `markdown/`, `html/` and `pdfs/`. Retain the source privately for comparison. Do not serve the raw HTML or original interactive documents.

From the repository root, use a separate Python 3.13 virtual environment with the versions used for this import.

```sh
python -m pip install mistune==3.4.0 pikepdf==10.20.1 pypdfium2==5.16.1 Pillow==13.0.0
python scripts/import-ekc-pud-archive.py /path/to/extracted/archive
```

The importer checks original HTML and PDF byte counts and SHA-256 hashes against the manifest. It converts the Markdown into an allowlist of structures in `data/ekc-pages/`, maps captured URLs to local destinations and drops remote images. The reader imports the selected article by slug. The catalog in `data/ekc-archive.json` records capture details and source hashes. The search index and downloadable PDFs live under `public/ekc-pud-archive/`.

Five PDF files retain their original bytes. Seven are reading copies with interactive content removed to prevent navigation to the former site and script execution. The importer compares rendered pixels before and after on all 119 pages with PDFium and records the served hashes separately as `downloadSha256`. Independent readers may automatically recognize printed web addresses. Avoid following historical addresses printed in documents.

After installing the normal project dependencies, run these checks.

```sh
npm run typecheck
npm run build
node tests/ekc-built.mjs
```

The compiled route check covers the index, articles, allowed link destinations, search entries and bundled PDF sizes and hashes. It also runs as part of `node tests/built-worker.mjs`. Check the resulting data diff before committing. Keep campaign content separate from the project's software license.
