# Shaw Lab website

Runs entirely on GitHub (GitHub Pages). Nothing to install.

## Put it online
1. On GitHub, create a new repository. Name it `<your-username>.github.io` for the address `https://<your-username>.github.io`, or use any name for `https://<your-username>.github.io/<name>`.
2. Click **Add file → Upload files**, drag in everything from this folder, and click **Commit changes**.
3. Go to **Settings → Pages**, set Source to **Deploy from a branch**, choose **main** and **/(root)**, and click Save.

After a few minutes the site is live. Images are copied from the old Moffitt site automatically the first time (see the **Actions** tab).

## Editing
Click a file on GitHub, click the pencil icon, edit it, then commit. The site updates in about a minute.

| What | File |
|---|---|
| News (home page shows the newest 8) | `_data/news.yml` |
| People, students, alumni, grants | `_data/people.yml` |
| Publications | `_data/publications.yml` |
| Lab photos | `_data/photos.yml` |
| Research figures | `_data/highlights.yml` |
| Software | `software.html` |
| Menu | `_data/nav.yml` |

To add a photo, upload it to the matching folder in `assets/img/` and put its file name in the data file.
