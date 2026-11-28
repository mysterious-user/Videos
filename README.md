# Videos

Render jobs for Muse. One folder per video, under `jobs/`.

## Who writes what

| Path | Owner | Rule |
| --- | --- | --- |
| `jobs/<id>/brief.md` | OpenCode | inputs — Muse reads, never edits |
| `jobs/<id>/script.md` | OpenCode | inputs — Muse reads, never edits |
| `jobs/<id>/shots.json` | OpenCode | inputs — Muse reads, never edits |
| `jobs/<id>/manifest.json` | OpenCode | inputs — Muse reads, never edits |
| `jobs/<id>/status.json` | Muse | written after render |
| `jobs/<id>/renders/` | Muse | MP4, poster, SRT |

**Hard rule:** Muse only ever writes `status.json` and `renders/`. If a shot
can't be made, it goes in `status.json` under `deviations` — not into the
script.

## Job lifecycle

```
draft     -> OpenCode writes the four input files
ready     -> validation passes, commit pushed
rendered  -> Muse commits renders/ + status.json
approved  -> OpenCode marks approved: true in status.json
```

## Validate before handing off

```sh
node scripts/validate.mjs jobs/<id>
```

Exit code 0 means the job is well-formed. Non-zero prints what's wrong.

## Naming

Output files carry the script revision so you always know which script made
which video:

```
renders/final_<script_rev>_1080p.mp4
renders/poster_<script_rev>.jpg
renders/captions_<script_rev>.srt
```

`script_rev` is the short commit SHA of the script being rendered.
