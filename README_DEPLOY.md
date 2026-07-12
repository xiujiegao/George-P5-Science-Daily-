# P5 Science Field Ops

Static one-week Primary 5 Science practice app for iPad/Web.

## Deploy

Upload all files in this folder to the root of a Cloudflare Pages GitHub repository.

Cloudflare Pages settings:

```text
Framework preset: None
Build command: leave blank, or use exit 0 if Cloudflare requires a value
Build output directory: .
Root directory: leave blank
```

## Update Questions Later

1. Add new extracted images under `assets/pages/`.
2. Add or edit entries in `science-data.js`.
3. Update `service-worker.js` `CACHE_NAME` and `ASSETS`.
4. Commit/upload to GitHub.

## Notes

- Page images are extracted from user-provided papers for private revision.
- This version contains 20 MCQ and 5 fill-in tasks per day.
- Existing paper-based questions are kept first; extra drill questions are appended automatically in `science-data.js` to reach the daily target.
- Question images are loaded from `/assets/pages/...`. In GitHub, the `assets` folder must sit beside `index.html` at the repository root.
- MCQ answers are auto-checked.
- Fill-in questions use accepted answer matching and reference-answer review.
- If an answer is uncertain after reviewing a new paper, mark it for parent/self-check instead of forcing auto-check.
- Review `ANSWER_REVIEW_NOTES.md` before treating this as a final answer key.

## Wrong-bank Review

The app saves wrong answers locally in the browser.

Review schedule:

```text
First wrong attempt -> next day
Correct review -> 2 days later
Correct again -> 4 days later
Correct again -> 7 days later
```

Within this one-week prototype, due review tasks appear automatically in later days when available.

Progress and wrong-bank data are stored in browser `localStorage`. If Safari website data is cleared, the record is cleared.

## If Images Do Not Show

Check the GitHub repository structure:

```text
index.html
app.js
science-data.js
assets/pages/day1_acsj_eoy_p2.jpg
assets/pages/day2_nanhua_eoy_p2.jpg
...
```

Do not place these files inside an extra outer folder unless Cloudflare `Root directory` is set to that folder.
