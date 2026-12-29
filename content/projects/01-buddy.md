---
category: Engineering
title: Buddy
summary: A voice-first AI learning companion for Kenyan CBC Junior Secondary classrooms, at a fraction of a smartphone’s cost.
role: Solo designer and engineer
when: 2026 – 27 · final-year project
stack: FastAPI, Supabase, Groq Whisper, Edge TTS
status: Version 1 MVP
cover: buddy-standby
links:
  - label: Backend on GitHub
    href: https://github.com/Zach-Tedd/buddy-backend
  - label: Firmware on GitHub
    href: https://github.com/Zach-Tedd/buddy-firmware
---

## The problem
Learners in marginalised Kenyan schools miss out on technology-assisted learning, and a smartphone for every learner costs too much. The idea came in May 2025, at CEMASTEA’s STEMtastic Adventures, where I saw teachers struggle to set online research without the right tools.

![Buddy, screen off](buddy-off)

## The device
A DFRobot UNIHIKER K10 handheld, about half the size of a phone. Learners ask out loud, in English or Kiswahili.

![Buddy on standby](buddy-standby)

## How it answers
Curriculum files for each subject keep answers on the syllabus, including Kenya’s 2024 Grade 7 maths and science. Replies stay under 100 words and end with a follow-up question.

!figure[A learner asks where the water goes after evaporation. Buddy answers and asks a follow-up question](buddy-answer)

## Hints before answers
Say “quiz me” and Buddy starts a practice session. A wrong answer gets a hint first, and the solution comes only when the hints run out. Practice needs no language model, so it still works when those services are down.

!figure[Buddy asks which is bigger, one sixth or one quarter. The learner picks one sixth and gets a hint about cutting a chapati](buddy-practice)

## It keeps talking
Buddy starts speaking while the rest of the answer is still being written. If one language model fails, the next one takes over.

![Buddy, screen on](buddy-on)

## Consent first
Learners sign in by saying a 6-digit code. A code works only after a guardian signs the consent form, and a child’s words are stored only if the form allows it.

![A drawing of sample learner cards, with made-up names and codes, on top of a consent form](buddy-cards "illustration")

> 6 digits | said out loud to sign in

## What’s next
The classroom device comes first, with a teacher profile, textbook-photo explanations and a CBC career compass. After it comes an Android app for ages 4 to 6 that works without internet.

![A drawing of a learning app on a child’s tablet](buddy-next "illustration")
