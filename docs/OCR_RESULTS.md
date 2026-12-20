# Reading plate results

Open `http://127.0.0.1:5173/live` and select **Analyse Feed** to process a demo
video again after an OCR update. Previous job output is historical and is not
automatically corrected.

The live-feed cards and video-analysis results display the source plate crop.
A plate is used as the best reading only when the backend finds agreement across
multiple frames. The percentage is an OCR score, not a measured accuracy rate.
The adjacent read count shows supporting observations.

**Needs review** means the observations were incomplete, weak, or conflicting.
An optional candidate is shown for comparison with the crop; it is not a verified
registration and has no trajectory action. Readable plates can still be
misidentified by the model, so review the image when accuracy matters.

API fields in each track's `plate` object:

| Field | Meaning |
| --- | --- |
| `text` | Accepted consensus, or null |
| `candidate_text` | Leading candidate, including unaccepted readings |
| `status` | `consensus`, `needs_review`, or `unreadable` |
| `support` | Observations supporting the candidate |
| `agreement` | Candidate's share of eligible observation weight |
| `confidence` | Mean winning OCR score |
| `crop_image` | Small JPEG data URL from the source image |
| `observations` | Individual frame readings for inspection |

An empty best-plate banner does not mean video processing failed. Check the
per-vehicle review status and crop. Analysis now examines more frames and can
take longer than the previous two-attempt reader.
