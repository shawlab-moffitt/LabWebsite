# Shaw Lab website

**Live site:** https://shawlab-moffitt.github.io/LabWebsite/

Website of the Shaw Lab (Computational Immuno-Oncology, Department of Biostatistics and Bioinformatics, Moffitt Cancer Center). It's hosted free on **GitHub Pages** from this repository (`shawlab-moffitt/LabWebsite`), so there's nothing to install or run.

## How it's published

- GitHub Pages builds the site from the **`main`** branch, **/(root)** folder (set under **Settings → Pages**).
- Every commit to `main` updates the live site, usually within 1–2 minutes. Check progress in the **Actions** tab ("pages build and deployment"). A red ❌ means the build failed. Open the run to see which file has the error.
- Pages are written with [Jekyll](https://jekyllrb.com/), which GitHub runs automatically. The site address (`/LabWebsite/`) is filled in by GitHub, so links keep working even if the repository is renamed.

## Editing content

Most content lives in plain-text data files in `_data/`. To change one: open it on GitHub, click the **pencil icon**, edit, then click **Commit changes**.

| What you want to change | File |
|---|---|
| News (the home page shows the newest 8) | `_data/news.yml` |
| Lab members, ODYSSEY students, alumni, grants | `_data/people.yml` |
| Publications (newest first) | `_data/publications.yml` |
| Lab photos on the News page | `_data/photos.yml` |
| Research highlight figures | `_data/highlights.yml` |
| Menu items | `_data/nav.yml` |
| Home page text | `index.html` |
| Software and tools | `software.html` |
| Research, ODYSSEY, Join/Contact pages | `research.html`, `odyssey.html`, `join_contact.html` |
| Learn tab: game menu | `learn.html` |
| Videos (home page, Systems Biology Odyssey, Systems Biology Tech Lab, Cancer Systems Immunology, How CAR T Cells Came to Work), cover pictures and captions | `assets/video/` |
| Introduction to Cancer Systems Immunology | `learn/cancer-systems-immunology.html` (holds its own text, styles and code for all ten levels) |
| How CAR T Cells Came to Work | `learn/car-t-history.html` (holds its own text, styles and code for all ten levels) |
| CAR Target Discovery (hidden: nothing on the site links to it) | `learn/car-target-discovery.html` (holds its own text, styles and code for all eight levels) |
| Old game addresses, which forward to the matching level | `learn/cancer.html`, `learn/immune-patrol.html`, `learn/t-cell-fitness.html`, `learn/sorter.html`, `learn/lab-detective.html` |
| Systems Biology Odyssey and Systems Biology Tech Lab | `learn/systems-biology-odyssey.html`, `learn/systems-biology-tech-lab.html` (each holds its own text, styles and code; the menu comes from `_data/nav.yml`) |
| Large play button on the videos, and YouTube links for phones | `assets/js/video-play.js` |
| Colors, fonts, layout | `assets/css/style.css` (site), `assets/css/learn.css` (games) |

### Common tasks

**Add a news item:** in `_data/news.yml`, copy an existing entry to the top of the list and change it:
```yaml
- date: "01/26"
  text: 'Congratulations to ... <b>bold</b> and <a href="https://...">links</a> are allowed.'
```

**Add a lab member:**
1. Upload a square-ish photo to `images/` (**Add file → Upload files**). Keep it under ~1 MB, and use a name without spaces, e.g. `janedoe.jpg`.
2. In `_data/people.yml`, copy an entry under `current:` and fill in `name`, `role`, `details`, `photo: janedoe.jpg`, `links` and `bio`.

**Move someone to alumni:** delete their block under `current:` and add one line under `alumni:`.

**Add a publication:** copy an entry at the top of `_data/publications.yml`. Wrap lab members in `<b>…</b>` in `authors`. `image:` is optional, e.g. `image: "/images/figure.png"`.

### YAML tips (most common cause of a failed build)
- Keep the indentation exactly as in the entries around it, and use spaces, not tabs.
- If a text has an apostrophe and is wrapped in single quotes, write it twice: `'Dr Rodriguez''s lab'`.
- Images go in `images/`. Refer to them by file name only (e.g. `photo: janedoe.jpg`), except in publications, which use `/images/...`.

## Uploading many files at once

**Add file → Upload files** adds new files and replaces files with the same name, so it's safe. Avoid syncing from a folder with tools that mirror deletions (such as GitHub Desktop pointed at an incomplete copy). An earlier commit removed most of the site this way.

GitHub's web upload allows up to **100 files** and **25 MB per file** at a time. Resize photos to about 1600 px wide before uploading.

## Folder layout

```
_config.yml        site settings (title, email, GitHub and Scholar links)
_data/             content files (news, people, publications, photos, highlights, menu)
_layouts/          page template shared by every page (header, menu, footer)
_includes/         small icons
assets/css/        styles (site + games)
assets/js/         video play button, and code of the older games (no longer used)
assets/video/      videos, cover pictures, captions
images/            all pictures
learn/             the four game pages, one hidden game, plus forwarding pages for old addresses
*.html             one file per page in the menu
```

## Preview changes before publishing (optional)

Only needed for big changes. Requires Ruby on your computer:
```bash
gem install bundler jekyll
jekyll serve --baseurl /LabWebsite
```
Then open http://localhost:4000/LabWebsite/.
