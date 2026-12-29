---
category: Engineering
title: ML project template
summary: The starting point for each new machine-learning project I build, with the checks in place before the first line of model code.
role: Designer and engineer
when: Nov 2026
stack: uv, Ruff, mypy, pytest, gitleaks, Docker, GitHub Actions
status: Public
cover: template-blocks
links:
  - label: Repo on GitHub
    href: https://github.com/Zach-Tedd/ml-project-template
---

## Solid ground first
Locked versions, fixed seeds, Docker, a data card and a model card come ready. I start from here so results can be repeated, and so I never rebuild the basics.

![Wooden blocks reading Lint, Types, Tests, Secrets and CI, with Your idea on top](template-blocks)

## One command checks it all
Style, types and tests run together, and again on every push. A scanner stops passwords and keys from being committed.

!figure[Style, types, tests and coverage each get a tick](make-check)

> make check | one command, every check

## Splits that don’t leak
Duplicates come out before the data is split, and rows from the same source stay on the same side. My benchmark tests AI assistants on these same mistakes.

![Two jars of marbles, Train and Test, with no colour in both](template-split)
