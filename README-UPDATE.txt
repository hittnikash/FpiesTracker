Ellodi Food Tracker – Weekly Food Trial Planner update

Files:
- index.html
- styles.css
- app.js

What changed:
- Added a Weekly Food Trial Planner tab with a Monday–Sunday schedule.
- Added editable lower-, moderate-, and higher-risk FPIES food reference lists.
- Added source links and a note that published groupings are not an individual prediction of tolerance.
- Added per-food observed outcomes: no reaction observed (green), uncertain (orange), reaction recorded (red).
- Food entries marked as given update matching planned trials and their outcome when the food log response is selected.
- Added weekly planner and food library data to JSON backup/restore.
- Preserved the existing app structure and browser-storage approach for this phase.

Research reference used for the initial three-tier grouping:
FAST 2025, “Weaning Following an FPIES Diagnosis” (Groetch et al., 2025).
The app includes links to that presentation, a 2024 FPIES trigger co-association study, and the Washington State food introduction guide. Research classifications are editable and should be reviewed with the child's treating allergy/GI team. They are not a validated prediction of an individual child's risk.

Important technical note:
This version still stores records in the current browser/device using localStorage. It does NOT yet provide cloud sync, multi-user family access, authentication, or server-side storage. That is the next phase with Supabase. Export a JSON backup before replacing the deployed files.

To update GitHub Pages:
1. Download and unzip this archive.
2. Replace the existing index.html, styles.css, and app.js in your repository with these versions.
3. Commit and push the three files (and optionally this README).
4. Before switching devices or clearing browser data, use Backup data in the app to export your records. This update preserves the same localStorage keys for existing entries and food library data.
