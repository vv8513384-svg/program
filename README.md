# Placement Portal (Static)

Simple static job portal for placement cell: search, filter by role/location, view details, and save/bookmark jobs.

Run locally (recommended) from the project root (`d:/me`):

Python 3 HTTP server:

```powershell
python -m http.server 8000

# then open http://localhost:8000 in your browser
```

Or use VS Code Live Server extension to serve files.

Notes:
- Jobs are in `jobs.json`.
- Bookmarks are stored in `localStorage` in the browser.
 - New: sort by date, debounced search, bookmark count badge, improved job details modal.
 - Theme toggle: switch between light and dark color schemes using the button in the top controls.
 - New: FAQ, Resources, and an AI/Tech glossary were added to the site.
 - Several AI-related sample jobs were added to `jobs.json` for demonstration.
 - Jobs posted via the "Post Job" form are now persisted in `localStorage` (key: `postedJobs`).
 - Pagination added to the jobs list (default page size: 8). Use the Prev/Next controls under the job list.
