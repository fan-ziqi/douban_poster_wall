# Douban Poster Wall Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a dynamic-only static Douban movie poster wall for user `242662295`.

**Architecture:** The page calls the `mouban` API at runtime, normalizes `wish`, `do`, and `collect` movie comments into a local catalog shape, then renders a responsive poster wall with status filters and layout controls.

**Tech Stack:** Vanilla HTML/CSS/JavaScript, Vitest + jsdom for tests.

---

## File Structure

- `index.html`: Static shell.
- `src/app.js`: Rendering, filtering, layout switching, and loading/error states.
- `src/dynamic.js`: Dynamic `mouban` API integration and normalization.
- `src/catalog.js`: Pure catalog helpers.
- `src/styles.css`: Responsive film-gallery UI.
- `tests/*.test.mjs`: Unit and jsdom tests.

## Tasks

- [x] Add dynamic `mouban` API tests and implementation.
- [x] Switch the app default data source from local JSON to dynamic API calls.
- [x] Remove local Douban scraping scripts and parser tests.
- [x] Remove `cheerio` and local generation npm script.
- [x] Keep `data/` ignored so previous local artifacts are not committed.
- [ ] Run the full test suite.
- [ ] Verify the static page in a browser against the live dynamic API.
