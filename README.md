# Zachary Odhiambo · Portfolio

Personal site: engineering, training and ventures. Static, fast on phones, hosted on GitHub Pages.

## Run locally (WSL2 Ubuntu)

```bash
npm ci
npm run build          # writes dist/
npx serve dist         # open http://localhost:3000
```

## Add or update a project

1. Put photos in `photos/` (for example `photos/eco-node.jpg`).
2. Copy any file in `content/projects/` to a new name, e.g. `08-ecoguard.md`. The number sets the order; the rest becomes the link (`#ecoguard`).
3. Fill the frontmatter (title, summary, role, when, stack, status, cover, links).
4. Write each step as a `## Heading` with text under it, plus either:
   - an image: `![Alt text](eco-node)` (file name without extension), or
   - a figure: `> 92.3% | precision, up from 85.4%`
5. Commit and push. The site rebuilds itself.

## Add a photo to "In the field"

Put the photo in `photos/`, then add an entry to `content/gallery.json` (photo, title, line, place, story, note, focus). For a clip, also put the `.mp4` in `media/` and add `"video": "name"`. Order in the file is the order in the grid.

## Change text, stats or experience

Edit `content/site.json`.

## Photo look

Thumbnails get a mild dark film fade (the `--film` value in `src/styles.css`). Opened photos show clean and natural, and the background takes the photo's own colour.

## First deploy

GitHub → repo Settings → Pages → Source: **GitHub Actions**. Every push to `main` then builds and publishes `dist/`.
