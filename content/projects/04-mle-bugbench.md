---
category: Research
title: mle-bugbench
summary: A benchmark of ML data-leakage bugs that tests whether AI coding assistants catch them.
role: Sole designer and engineer
when: 2026
stack: Python, scikit-learn, LightGBM, pytest, GitHub Actions
status: Public
cover: bench-code
links:
  - label: Repo on GitHub
    href: https://github.com/Zach-Tedd/mle-bugbench
---

## The question
Data leakage silently inflates ML results. Do AI coding assistants catch it?

![Task 1 on a laptop: the starter code resamples the data before splitting it](bench-code)

> 6 tasks | covering all 8 leakage types

## The method
Each task has a buggy starter, a reference fix, a weighted rubric and an automatic grader. Graders were frozen before the final runs.

!figure[All 48 graded runs by task, model and prompt: 42 leak-free, 6 leaked](bench-runs)

> 48 | graded runs, ChatGPT and Claude

## What I found
Asked realistically, the models wrote leak-free code 7 times in 12. Asked blind, 11 in 12. Both missed hidden duplicate rows.

![Bar chart: tasks solved without leakage by ChatGPT and Claude, from 4 and 3 of 6 with a data preview up to 6 of 6](bench-results "fit")

## Where they slipped
They fixed every leak they could see in the code, and missed the ones that only show in the data or depend on where the model will be used.

![Table: leak-free runs per task under each condition](bench-tasks "fit")

## Honest grading
Reading answers that failed but were actually correct, I found and fixed 5 flaws in my own graders, each with a regression test.

![The benchmark’s test run on a laptop, every test passed](bench-tests)

> 68 | tests in CI
