# Nerve Regrowth Explorers

Static site with two explorers: **PNI case trends** (`pni-trends/`) and **Electrical stimulation** (`pni-estim/`).
No build step and no server needed. Each page loads its data from its own `data/` folder; charts use d3 from cdnjs.

## Publish on GitHub Pages
1. Create a new repository on GitHub (for example `nerve-regrowth-explorers`).
2. Upload everything in this folder (keep the folder structure, including `.nojekyll`).
   Web upload: repo → **Add file → Upload files** → drag the folder contents in → **Commit**.
3. Repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main`, folder `/ (root)` → **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/nerve-regrowth-explorers/`.

To put it inside an existing site (e.g. your portfolio repo), copy this folder in as a subfolder; all links are relative.

## Preview locally
`python3 -m http.server` in this folder, then open http://localhost:8000 (opening the HTML file directly won't load the data).

## Updating data
Replace a file in `pni-trends/data/` or `pni-estim/data/` with a new JSON array of the same shape and commit.
