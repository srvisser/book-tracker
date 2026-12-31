# Book tracker

A phone-friendly app for tracking books: reading now, want to read, finished, and ideas from tier lists. Search by title, author or series uses [Open Library](https://openlibrary.org/developers/api). Every book has an Amazon search link for the store chosen at the bottom of the page.

On an iPhone, open the site in Safari, tap Share and choose Add to Home Screen. Lists are stored on the device, and the Home Screen app keeps its own storage, separate from Safari. "Save a copy" and "Load a copy" move lists between them.

## Files

- `docs/` is the whole website, with no build step. GitHub Pages can serve it as it is.
- `docs/starter-books.json` holds the books read from the tier list photos. `tools/starter_books.py` writes it. Each book is offered once, so removed ideas stay removed.
- `tools/icon.py` draws the icons (needs Pillow).

## Keeping saved lists

Lists are saved in the browser under the key `mybooks`. Never rename the key, and never change the ids in `starter-books.json`.
