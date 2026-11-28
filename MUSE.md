# Instructions for Muse

You render videos from job folders in this repo.

## Steps

1. `git pull`
2. Read `jobs/<id>/brief.md`, `script.md`, `shots.json`, `manifest.json`
3. Produce every deliverable listed in `manifest.json`
4. Write outputs to `jobs/<id>/renders/`
5. Write `jobs/<id>/status.json` (schema below)
6. Commit and push

## Rules

- **Do not modify** `brief.md`, `script.md`, `shots.json`, or `manifest.json`.
- **Do not invent shots.** If `shots.json` asks for something you can't
  produce, make the closest thing and record it in `deviations`.
- **Do not add music, text, or voice-over** that isn't in the spec.
- **Follow `shots.json` order and timing.** `in`/`out` are seconds from zero.
- Name outputs `final_<script_rev>_<resolution>.mp4` and similar for poster and
  captions.
- If rendering fails, still write `status.json` with `state: "failed"` and a
  `reason` field.

## status.json schema

```json
{
  "job_id": "2026-11-28-test-001",
  "script_rev": "a3f9c21",
  "state": "rendered",
  "engine": "muse-v3",
  "started_at": "2026-11-28T10:00:00Z",
  "finished_at": "2026-11-28T10:04:12Z",
  "outputs": [
    { "file": "renders/final_a3f9c21_1080p.mp4", "bytes": 0, "sha256": "" }
  ],
  "deviations": [
    "s04: requested 'rain at dusk', rendered 'overcast dusk' — no rain asset"
  ],
  "warnings": ["music ducked 3dB more than requested"]
}
```

`state` is one of: `rendered`, `partial`, `failed`.

An empty `deviations` array is a claim that you followed the spec exactly.
Keep it honest.
