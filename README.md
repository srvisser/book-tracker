# Book tracker

A phone-friendly app for tracking books: reading now, want to read, finished, and ideas from tier lists. Search by title, author or series uses [Open Library](https://openlibrary.org/developers/api). The details page of a book shows ratings, live audiobook and e-book availability at the Berlin public library (OverDrive, both hidden until switched on), publisher prices of German printed editions ([German National Library SRU](https://www.dnb.de/EN/sru)), links to compare shops for an exact English edition, a live Apple Books price when Apple answers, and search links to bookshops with a field to note each price. Ideas also suggests books that are in none of the lists, by category. A language filter (English unless changed) applies to search, library results, editions and "find more". Covers are kept on the phone by `docs/sw.js`; when `docs/app.js`, the page or its styles change, raise the version in `index.html` and `sw.js`, because open apps compare it to know they must reload.

On an iPhone, open the site in Safari, tap Share and choose Add to Home Screen. Lists are stored on the device, and the Home Screen app keeps its own storage, separate from Safari. "Save a copy" and "Load a copy" move lists between them.

## Files

- `docs/` is the whole website, with no build step. GitHub Pages can serve it as it is.
- `docs/starter-books.json` holds the books read from the tier list photos. `tools/starter_books.py` writes it. Each book is offered once, so removed ideas stay removed.
- `docs/suggestions.json` holds the hand-picked suggestions. Edit `tools/suggestions.txt`, then run `python3 tools/suggestions.py`.
- `tools/covers.py` looks up covers and work ids on Open Library.
- After changing `docs/app.js`, raise its `?v=` number in `index.html` and `sw.js`, and the cache name in `sw.js`.
- The four designs are blocks of CSS in `docs/index.html` (`data-look`), listed in `LOOKS` in `docs/app.js`.
- `tools/icon.py` draws the icons (needs Pillow).

## Keeping saved lists

Lists are saved in the browser under the key `mybooks`. Never rename the key, and never change the ids in `starter-books.json`.
