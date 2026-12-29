---
category: Engineering
title: MzuriAIR
summary: A watch that senses the air around you and how your body responds. I designed the backend that receives, protects and stores its readings.
role: Backend and data design
when: Oct 2026
stack: Python, FastAPI, PostgreSQL, Docker
status: Design stage
cover: mzuri-watch
links: []
---

## The idea
MzuriAIR is a watch that measures air quality along with signals from the body, such as heart rate and wheezing. It is a prototype and has not been clinically validated.

![A drawing of the watch, showing air quality and heart rate](mzuri-watch "illustration")

> 10 s | between readings

## Every reading counts once
Watches lose signal and send things twice. In the design, every reading is checked before it is stored: a repeat is counted once, and a lost or unknown watch is refused.

!figure[Three readings arrive. A new one is stored, a repeat is counted once, and one from a lost watch is refused](telemetry-flow)

## Names kept apart
Health data needs care. Names are encrypted and kept away from the readings, each role sees only what it needs, and access is written to a log.

![A filing cabinet: the names drawer is locked, the readings drawer holds only numbers](mzuri-drawers)

## Eleven steps
I split the build into 11 steps. Each one ends with a test that has to pass before the next begins.

![Eleven numbered steps leading up to a flag](mzuri-steps)

> 11 | build steps, each ending in a test
