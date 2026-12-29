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
2. Copy any file in `content/projects/` to a new name, e.g. `08-ecoguard.md`. The number sets the order; the rest becomes the link (`#ecoguard`). To slot a page between two others, add a digit: `045-` comes after `04-` and before `05-`.
3. Fill the frontmatter (title, summary, role, when, stack, status, cover, links).
4. Write each step as a `## Heading` with text under it, plus either:
   - an image: `![Alt text](eco-node)` (file name without extension), or
   - an image with a focus, if the crop cuts something off: `![Alt text](eco-node "50% 20%")`, or
   - a picture shown in full: `![Alt text](eco-node "whole")` puts it on a soft backdrop (tall or wide photos), and `"fit"` puts it on plain grey (charts and drawings), or
   - a short silent clip: `!video[Alt text](eco-run "whole")`, with `media/eco-run.mp4` and a still at `photos/eco-run.jpg`, or
   - a moving figure: `!figure[Alt text](bench-runs)` shows `content/figures/bench-runs.html`.

   Add `"illustration"` after a picture or figure name for a small tag. Use it for drawn pictures that could be taken for real photos or data.

   Add a number on top of a photo or figure with `> 92.3% | precision, up from 85.4%`. It counts up when it comes into view, starting from the "up from" value if there is one. On its own, the line makes a plain card.
5. Commit and push. The site rebuilds itself.

## Figures

Each file in `content/figures/` is one `<style>` block plus its markup. Sizes use `calc(var(--u) * 5)`, where `--u` is about 1% of the frame, so a figure fits phones and laptops. Use `<img {{photo:name}} alt="">` for a photo from `photos/`. `{{logo:name}}` shows `photos/logo-name.svg` or `.png` if you add that file.

## Pictures in "The Work"

The collage takes photos from `content/gallery.json` and mixes in the project pictures listed under `collage` in `content/site.json`.

## Add a photo to "In the field"

Put the photo in `photos/`, then add an entry to `content/gallery.json` (photo, title, line, place, story, note, focus). For a clip, also put the `.mp4` in `media/` and add `"video": "name"`. Order in the file is the order in the grid.

Two optional settings:

- `"focus": "50% 20%"` says which part of the photo to keep when it is cropped (left-right, then top-bottom). Lower the second number if heads are cut off. The same focus is used on the project pages.
- `"mosaic": false` keeps a photo out of the collage in "The Work". Use it for photos that are hard to read when small.

## Change the rotating words on the home page

Edit `statement.words` in `content/site.json`. Each word has its own photo and focus. The photo is always shown at 3:2, on phones and laptops, so landscape photos at least 1300 px wide work best.

## Change the opening years

Edit `intro` in `content/site.json` (`from`, `to`). The pace is set in milliseconds by `PACE` in `src/app.js`. The intro plays on every fresh visit to the home page; links straight to a project skip it.

## Change text, stats or experience

Edit `content/site.json`.

## Photo look

Thumbnails get a mild dark film fade (the `--film` value in `src/styles.css`; the home-page photos have the same recipe baked in by `FILM` in `scripts/build.mjs`). Opened photos show clean and natural, and the background takes the photo's own colour.

## First deploy

GitHub → repo Settings → Pages → Source: **GitHub Actions**. Every push to `main` then builds and publishes `dist/`.
