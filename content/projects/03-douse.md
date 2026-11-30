---
category: Research
title: DOUSE
summary: Multimodal fire detection and automated suppression on edge hardware. Published at IEEE PowerAfrica 2025; I’m first author.
role: First author · ML and computer vision
when: 2025
stack: PyTorch, self-supervised learning, TorchScript, quantisation, Raspberry Pi 4
status: Published on IEEE Xplore
cover: ph-douse
links:
  - label: Read the paper
    href: https://ieeexplore.ieee.org/document/11289100
---

## The problem
Conventional fire detection raises too many false alarms and responds too slowly.

> 92.3% | precision, up from 85.4%

## What I built
I framed the detection problem, trained the CNN with self-supervised learning on optical and thermal data, and wrote the Safe / Warning / Danger decision logic.

> 93.1% | recall, up from 87.2%

## On the edge
Inference runs on a Raspberry Pi 4. TorchScript and quantisation cut deployment overhead; I evaluated response time on the device.

> −45% | fine-tuning time

## The result
Fewer false alarms and faster, more confident detection. My co-authors built the pump, stepper and GSM side.

> −25% | false positives
