# My bookshelf

A personal 3D bookshelf: your books stand as coloured spines on wooden shelves,
grouped into **Reading now**, **Read** and **Want to read**.

![Bookshelf preview](thumb.png)

## Features

- Books are 3D blocks with a page edge and covers; the shelf turns as you move the mouse.
  A **Flat view** button switches to a flat look (also used automatically past 300 books
  and with reduced motion).
- Add books one at a time, paste a list (`Title by Author`, one per line), or import a
  Goodreads export (My Books → Import and export → Export library). Shelves, ratings,
  page counts, finish dates and reviews come across; duplicates are skipped.
- Click a spine to see or edit a book: shelf, pages, rating, finish date, spine colour, notes.
- Search, and sort by author (series kept in order), title, newest, colour or length.
- **Copy as CSV** copies the whole list for backup.

## Running it

It is a single `index.html` with no build step. Open it in a browser.

When it runs as a Claude artifact, books are saved in the artifact's database. Anywhere
else (opened as a file, or on GitHub Pages), it falls back to saving in the browser's
local storage, so each browser keeps its own shelf.
