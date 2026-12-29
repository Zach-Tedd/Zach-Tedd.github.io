---
category: Research
title: Dis-Chem product data
summary: A pipeline that fills in missing product details for an online pharmacy, built for a Zindi challenge with a small open model and free computing.
role: Designer and engineer
when: Dec 2026
stack: Python, Qwen3-VL, RapidOCR, pandas, pytest, Docker, Kaggle
status: Public · final ranking due 29 Jan 2027
cover: catalogue-shelf
links:
  - label: Repo on GitHub
    href: https://github.com/Zach-Tedd/dischem-product-enrichment
---

## Gaps on the shelf
An online pharmacy sells thousands of products, and many records are missing a description, ingredients or storage advice. The challenge: fill in 10 details for each of 1,157 products, with no manual work.

![Shelves of products, some with a question mark where the label should be](catalogue-shelf)

> 1,157 | products, 10 details each

## Evidence or nothing
Rules read what is printed in the record. A small open model reads the pack photos. Record values win, and guesses stay out: with nothing to support it, a field is left blank.

!figure[A sample product fills in field by field, each value with its source. Four fields stay blank](enrich-record)

> 10 | fields, each with a source or left blank

## Only the exact product
For products with no description I searched 18,332 archived shop pages, and used one only when the product code matched exactly. That gave 80 products a real description.

![Rows of product labels, with one barcode picked out by a scanner frame](catalogue-sku)

> 329 | exact matches from 18,332 pages

## Measure, then change
I once removed all the text on purpose, to learn where the points came from. My highest score, 0.635, used a default that the organisers later ruled out, so the result I quote is the one within the rules.

!figure[Fourteen public scores in order, from 0.603 to 0.633, with one planned dip to 0.400](submission-scores)

> 0.633 | public score, within the rules

## Easy to check
The public board closed with me 169th of 531, on that higher file. The final ranking uses hidden data and comes out on 29 January 2027. The code is public and rebuilds my final file byte for byte.

![The project’s test run on a laptop: 30 passed, 89% coverage](catalogue-tests)

> 30 | tests, 89% of the code covered
