Ellodi Food & Symptom Tracker — cohesive reminders update

Included files:
- index.html
- styles.css
- app.js

This update keeps the existing localStorage keys for journal entries, food library, and weekly planner, and adds:
- Configurable no-bowel-movement reminder threshold (24–96 hours). The reminder is based on the most recent logged BM and updates/reset when a new BM is logged.
- Multiple medication schedules, each with a name, dose, one or more daily times, notes, and active/paused state.
- Due-dose list with Given and Skipped actions. These create medication log entries that remain in the journal and reports.
- Optional browser notifications while the tracker is open and notification permission has been granted.
- Backup/restore now includes medication schedules and the BM reminder threshold.
- A unified visual refresh with consistent spacing, cards, colors, typography, and mobile layouts.

Important notification limitation:
Browser notifications are checked while the tracker page is open. Static GitHub Pages cannot reliably run reminders while the browser/app is closed or guarantee iOS background notifications. For dependable medication alerts, also use the phone's built-in Reminders/Clock app. The tracker clearly states this limitation.

Storage:
The app still stores data locally in this browser/device. It does not yet have login, cloud sync, or shared family access. Export a JSON backup before replacing deployed files and keep a copy somewhere safe.

To update GitHub Pages:
1. Download and unzip this archive.
2. Replace index.html, styles.css, and app.js in the root of your repository.
3. Commit and push the three files.
4. Open the published site and use Backup data before making further changes.
