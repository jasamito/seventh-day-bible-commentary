# Design System

`source/assets/css/site.css` is the source of truth for exact values. This page explains the intent.

## Intent

Calm, clean and readable, like a well-set study Bible. The verse and the quotations are the page; everything else stays quiet. Phone first: one column, large tap targets (44–48 px), no horizontal scrolling at 390 px.

## Colour

Design tokens are CSS custom properties at the top of `site.css`, defined once for light and once for dark.

| Role | Light | Dark |
|---|---|---|
| Page | warm paper `#f7f5f0` | blue-black `#111318` |
| Cards | white | `#1a1d23` |
| Ink | `#1b1e23` | ivory `#eae7e1` |
| Brand (logo, Scripture rule, chapters with commentary) | navy `#233c63` | light blue `#9dbdec` |
| **Ellen G. White** | blue: border `#2563b0`, text `#1a4c8c` | border `#6fa3ea`, text `#a3c6f3` |
| **Pioneers** | gold/brown: border `#a66d16`, text `#7b4f0c` | border `#d9a24a`, text `#ebc787` |
| Draft label | rust `#9a3412` | `#f3a77a` |

Dark mode is its own palette, not an inversion. All text meets WCAG AA contrast in both themes.

## Type

- **Newsreader** (serif, self-hosted): Scripture, quotations, headings.
- **Inter** (sans, self-hosted): labels, references, buttons, navigation.
- Quotations 18 px / 1.65; the verse on its own page 21–23 px.
- KJV supplied words in italics.

## Theme

Starts from the device setting; the sun/moon button switches it and the choice is remembered. `assets/js/theme.js` runs in `<head>` before the page paints (no flash) and is a file, not an inline script, so the CSP can forbid inline scripts.

## Components

- **Finder bar** (`partials/finder-bar.njk`), a navy band (dark blue-grey in dark mode) under the header on every page, modelled on kingjamesbibleonline.org at the owner's request:
  - **Phones (under 820 px):** one row, `[search icon] [Book ▾] [Chapter ▾] [Verse ▾] [›]`. The search icon opens a search row above it, `[Search words or verses…] [›] [×]`; × or Escape closes it.
  - **Wider screens:** "Search the Bible" box on the left; "Select a book / Chapter / Verse" and › on the right, with small labels.
  - **Picker:** native dropdowns (the phone's own scroll wheel); chapter and verse lists only offer numbers that exist; "•" marks books, chapters and verses with commentary; Verse "All" opens the whole chapter. It starts on the page being read (the current book, chapter and verse are in the HTML, so there is no jump while the full lists load from `/books.json`).
  - **Search box:** understands references (`Gen 1:26`, `1 John 4 8`, `Ps 23`, `Jude 3`), suggests books as you type, and otherwise runs a full-text search. The `/` key jumps to it.
  - Without JavaScript only the search box shows (`theme.js` adds a `js` class to `<html>` before paint, which reveals the picker).
- **Book list**: Old Testament, then New Testament, both always shown (no tabs, so no book is hidden), in Bible order, two columns on phones and three on wider screens; a blue-and-gold dot marks books with commentary.
- **Chapter grid**: chapters with commentary are filled navy.
- **Verse list** (chapter page): each verse with commentary is a tappable row with counts per voice. Each count is its own link that opens the verse page on that tab (`#egw` / `#pioneer`).
- **Verse page**: the verse in a card with a navy rule, previous/next buttons, then **tabs: Ellen G. White | Pioneers** (sticky under the header, counts in each tab). The tab named in the address opens (`#egw` / `#pioneer`), otherwise the first tab with quotations; the previous/next-verse links carry the reader's tab, and nothing is stored between visits. Without JavaScript both lists show, one after the other.
- **Quote card**: left border in the voice colour; "On Genesis 1:26–27" label for verse ranges; the quotation; then author (pioneers), work and year, source title, reference, and a Copy button (copies text plus author and reference).
