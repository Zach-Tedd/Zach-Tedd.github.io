---
category: Engineering
title: Keyword spotting
summary: A real-time keyword-spotting system that listens to a live microphone and recognises ten spoken commands.
role: Solo
when: Personal project
stack: PyTorch, Librosa, WebRTC VAD
status: Public
cover: ph-audio
links:
  - label: Repo on GitHub
    href: https://github.com/Zach-Tedd/keyword-spotting-system
---

## Features first
16 kHz audio, MFCC against log-Mel features across window and overlap settings.

> 80 | logged feature experiments

## The model
A CNN trained with Adam, cross-entropy and dropout on a ten-command speech dataset.

> 89.8% | best validation accuracy

## Live
Microphone inference with voice-activity detection and CPU/GPU selection.

![Placeholder](ph-audio)
