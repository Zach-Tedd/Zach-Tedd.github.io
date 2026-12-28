---
category: Research
title: DOUSE
summary: Multimodal fire detection and automated suppression on edge hardware. Published at IEEE PowerAfrica 2025; I’m first author.
role: First author · ML and computer vision
when: 2025
stack: PyTorch, self-supervised learning, TorchScript, quantisation, Raspberry Pi 4
status: Published on IEEE Xplore
cover: douse-live
coverFocus: "62% 50%"
links:
  - label: Read the paper
    href: https://ieeexplore.ieee.org/document/11289100
---

## The problem
Conventional fire detection raises too many false alarms and responds too slowly.

> 92.3% | precision, up from 85.4%

## Watch it work
The detection model running live on our first version. A flame goes up, and the box locks onto it on the screen.

!video[A lighter flame beside the DOUSE rig, with the detection box on the laptop screen](douse-live "whole")

## What I built
I framed the detection problem, trained the CNN with self-supervised learning on optical and thermal data, and wrote the Safe / Warning / Danger decision logic.

> 93.1% | recall, up from 87.2%

## The first rig
A camera on a motorised, 3D-printed mount, wired to a Raspberry Pi. My co-authors built the motor, pump and GSM side.

![The first DOUSE rig: stepper motor, 3D-printed mount, camera cable and Raspberry Pi](douse-rig "whole")

## On the edge
Inference runs on a Raspberry Pi 4. TorchScript and quantisation cut deployment overhead; I evaluated response time on the device.

> −45% | fine-tuning time

## The result
Fewer false alarms and faster, more confident detection.

> −25% | false positives
