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
- Time fields are clock times (HH:MM); sensory onset times are in seconds as on the form.
