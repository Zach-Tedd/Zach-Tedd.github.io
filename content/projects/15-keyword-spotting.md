---
category: Engineering
title: Keyword spotting
summary: A real-time keyword-spotting system that listens to a live microphone and recognises ten spoken commands.
role: Solo
when: Personal project
stack: PyTorch, Librosa, WebRTC VAD
status: Public
cover: keyword-net
links:
  - label: Repo on GitHub
    href: https://github.com/Zach-Tedd/keyword-spotting-system
---

## Features first
16 kHz audio, MFCC against log-Mel features across window and overlap settings: 80 logged experiments.

![Heatmap of 80 experiments: the best is log-Mel, 80 ms windows, 25% overlap, at 89.8%](keyword-experiments "fit")

## The model
A CNN trained with Adam, cross-entropy and dropout on a ten-command speech dataset.

![The network laid out in 3D: a real MFCC picture, 16 filters, 32 filters, 128 units and ten words](keyword-net)

> 89.8% | best validation accuracy

## Live
Microphone inference with voice-activity detection and CPU/GPU selection.

!figure[A recorded waveform, with the ten words lighting up as the model predicts them](keyword-live)

> 10 | spoken commands, live from the microphone
