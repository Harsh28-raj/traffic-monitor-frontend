# OCR review

Open `http://127.0.0.1:5173/ocr-review` and sign in. The sidebar also has an
**OCR Review** link. Operators and admins can review; viewers can read evidence
and history.

1. Filter by pending, verified, unreadable or all detections.
2. Compare the saved source crop and individual frame readings. Older records
   may lack a crop; do not guess from the candidate text alone.
3. Enter the plate as seen, provide a review reason, and save. Use **Mark
   unreadable** when the image cannot support a reading.
4. Open the audit history to see reviewer, action, reason and previous/corrected
   values. A reviewed item can be reopened with a reason.

Saving preserves the original OCR output and stores verification separately.
Two reviewers cannot silently overwrite each other: a stale version receives a
conflict response and must be refreshed. Corrections do not yet merge vehicle
identities or alter historical trajectories.

New analyses save plate crops and OCR observations in the database. Historical
records are not automatically rewritten. Pending means no human review has been
saved; an automatic OCR consensus can still be pending human review.

From the backend directory, export verified images locally:

```powershell
python -m scripts.export_review_benchmark --output outputs/review_dataset
python -m scripts.benchmark_current_ocr --stage ocr --images outputs/review_dataset --labels outputs/review_dataset/labels.json
```

An empty collection cannot produce accuracy metrics. Reviewed examples must be
split by vehicle/clip before training or claiming held-out accuracy. The export
is evaluation material, and no training starts automatically.
