# The rows whose column count is wrong

> Part of a set of small tools for spreadsheet files: https://mr-noor-aldeen.github.io/csv-tools/

An import fails with a message about the number of columns and no clue which row caused it. A comma inside an unquoted note, a value missing at the end of a line: one row is enough to stop the whole file.

https://mr-noor-aldeen.github.io/raggedrows/

## What it does

- Compares every row with the header row and names the rows that hold too few or too many values, by row number.
- Shows the extra values a long row carries, which is where the real value went when a comma was left unquoted.
- Pads a short row with blanks, trims a long row to the header width, or leaves the file alone and only reports.
- Marks the bad rows in the preview so the problem is visible, not just described.
- Reads a quoted comma as one value, so a properly quoted file is not reported as broken.

## What it does not do

It cannot tell a genuine extra value from a lost one. Trimming drops data, so the extras are listed before you download, and the page says so. It does not repair the quoting for you.

## Runs offline

One page, two scripts, no dependencies, no network calls. Open `index.html` from disk and it works.

## Checks

```
node test.js
```

Twenty-five checks: a clean file, the header fixing the width, a short row with its count, a long row with its extras, row numbers counting the header as row 1, the row total, padding, the padded count, trimming, extras still reported after trimming, reporting changing nothing, every row the same width after a fix, the header untouched, the row count unchanged, a quoted comma read as one value, a trailing blank line, two short rows, an empty file refused, a fix carrying the reason, a clean file untouched by a fix, a quoted comma round trip, a semicolon file, and the input not modified.
