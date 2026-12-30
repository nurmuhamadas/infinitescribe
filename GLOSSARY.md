# InfiniteScribe

InfiniteScribe turns audio and video recordings into text. This glossary fixes the
language for that domain across the frontend and backend.

## Language

**Project**:
A named container for a body of transcription work, with an optional
description.
_Avoid_: Workspace (as a synonym for Project), collection

**Folder**:
A named container inside a **Project** that organizes **Files** and can hold
nested **Folders**.
_Avoid_: Subfolder, directory, group

**File**:
An audio or video recording placed inside a **Project**, either at the root or
inside a **Folder**.
_Avoid_: Item, asset

**Transcript**:
The text output generated from a **File**, composed of an ordered list of
**Segments**.
_Avoid_: Caption, subtitle (as the stored artifact)

**Segment**:
A timestamped passage of text within a **Transcript**, corresponding to a time
range in its **File**.
_Avoid_: Chunk, line, cue

**Transcription Model**:
A speech-to-text model used to produce a **Transcript** from a **File**.
_Avoid_: Engine, preset

**Display Language**:
The language used for the application interface and documentation.
_Avoid_: App language, UI language, locale (in user-facing copy)

**Transcription Language**:
The spoken language of a **File** that the **Transcription Model** transcribes.
_Avoid_: Audio language, source language, language (unqualified when **Display Language** is nearby)
