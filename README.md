# Epidural RCT Proforma (PWA)

Offline data-entry app for Dr Okafor's study (now with a third arm, Bupivacaine only): *Comparative study of Bupivacaine plus Fentanyl versus Bupivacaine plus Tramadol for epidural labour analgesia: a randomized controlled study* (Appendix IV proforma, pages 38-43).

## Install on phones
A PWA must be served over HTTPS to be installable and work offline. Put these 6 files in any static host
(e.g. drag the folder onto https://app.netlify.com/drop, or a GitHub Pages repo), open the address in Chrome
(Android) or Safari (iPhone) and choose "Install app" / "Add to Home Screen". After the first visit it works with no internet.
Opening index.html straight from disk also works on a computer, but without offline install.

## Where data is kept
- Every keystroke is saved automatically in the browser's on-device database (IndexedDB) on that phone/computer.
- Export > "Choose folder" (Chrome/Edge on a computer) links a folder, e.g. Documents/EpiduralRCT. The app then writes
  each patient to `records/patient_<serial>.json` and every export to `exports/`.
- Phones (Android/iPhone) cannot link a folder; exports go to Downloads.
- Use "Download JSON backup" after each session. "Restore from backup" merges records (newer copy wins), which also moves data between devices.

## SPSS export
"Export SPSS package" produces:
- `EpiduralRCT_<date>.sav` - open directly in IBM SPSS; variable labels, value labels and measurement levels are set.
- `EpiduralRCT_<date>.csv` - one row per patient, numeric codes.
- `EpiduralRCT_<date>_syntax.sps` - reads the CSV and applies all labels (edit the CD line to your folder, then Run All).
- `EpiduralRCT_<date>_codebook.txt` - every variable, label and code.

Auto-calculated variables: BMI, pre-op MAP, MAP at each haemodynamic time point = (SBP + 2 x DBP) / 3,
APGAR totals at 1/5/10 min, number of top-ups, number of side effects.

Handwritten additions included: parity, gestational age (weeks), cervical dilatation at T0 (T0 = activation of the epidural),
MAP and RR rows in the haemodynamic table.

## Coding decisions to confirm
- Study group: 1 = Bupivacaine + Fentanyl, 2 = Bupivacaine + Tramadol, 3 = Bupivacaine only.
- Tribe: 1 Igbo, 2 Yoruba, 3 Hausa, 4 Other (specify) - the proforma leaves tribe as free text.
- Max sensory level: 1-12 = T1-T12, 13 = L1, 14 = L2 (lower number = higher block).
- Bromage (Breen): 1-6 = grades I-VI.
- Nausea/vomiting score 3 is printed cut off on the proforma; labelled "more than one episode of vomiting".
- Satisfaction: 7 = Very satisfied ... 1 = Strongly dissatisfied.
- Time fields are clock times (HH:MM); time to T10 block and time to maximum sensory level are in minutes.

## Statistical analysis (Analysis button)
Runs the proposal's analysis plan on the records on that device, fully offline, organised by the 5 specific objectives:
Shapiro-Wilk normality per group; mean +/- SD or median (IQR); one-way ANOVA (Bonferroni post hoc, 95% CI) or Kruskal-Wallis
(Dunn post hoc, Bonferroni-adjusted); Pearson chi-square or Fisher's exact (Freeman-Halton; Monte Carlo 10,000 tables beyond 2 x 4);
two-tailed, alpha 0.05. Ends with the decision on the null hypothesis (primary outcome = hourly NRS from 60 min).
"Use demo data" shows the output on 90 simulated patients without touching real records. "Download report" saves the full output as HTML.
All tests were checked against SciPy / scikit-posthocs (76/76 reference checks match).
New fields for the analysis: Mode of delivery (1 SVD, 2 assisted, 3 operative; objective 3) and an automatic total rescue dose (sum of the numbers typed in the top-up dose column).
Source: src/app.html + src/stats.js + src/analysis.js; run `python3 build.py` to produce index.html and EpiduralRCT_Offline.html.

## Update 8 Dec 2026
Bromage, NRS and haemodynamic monitoring extended to 540 min (9 h). Sensory block times now in minutes (t10_min, tmax_min).
Mode of delivery: 1 SVD, 2 assisted (vacuum/forceps), 3 operative (caesarean). Records saved before this update are converted automatically on opening
(seconds / 60; old codes vacuum/forceps -> 2, caesarean -> 3), including records restored from older JSON backups.

## Update 11 Dec 2026
Added TFD (time at full cervical dilatation) and TAD (time at delivery) as clock times in the delivery section, with automatic durations: T0 to TFD, TFD to TAD (second stage) and T0 to TAD, in minutes (crossing midnight counts as the next day). Analysed under objective 3 (Table 5b).

## Update 18 Dec 2026: Recover data
Top-bar button **Recover data** searches: the app database, an automatic safety copy of every record (kept in browser localStorage), all other storage of this browser for the app, a chosen folder (recursively, e.g. Downloads or WhatsApp Documents) and chosen backup files, then restores missing or newer records (never overwrites with older data; records deleted on purpose are only restored on request). The app checks automatically when it opens and shows a banner if records are found elsewhere, and reminds you to download a JSON backup when unsaved changes are older than 12 hours. Data in another browser, a private/incognito tab, or cleared browser data cannot be reached by any web page.
