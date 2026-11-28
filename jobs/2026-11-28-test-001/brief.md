# Test 001 — capability calibration

**Not for publishing.** This job exists to find out what the renderer can do.

## Goal

A 30-second teaser for a fictional note-taking app called Fold. The content
doesn't matter. What matters is the report at the end.

## Audience

Busy people who write things down and lose them.

## Tone

Calm, confident, dry. No hype, no exclamation marks, no "revolutionary".

## Delivery

- 30 seconds, 16:9, 1080p, 24 fps
- Voice-over: calm female, en-US
- Music: minimal synth, ducked under VO
- Burned-in captions plus a sidecar SRT

## Questions this job must answer

Put the answers in `status.json` under `warnings`:

1. Longest single clip you can generate
2. Supported aspect ratios
3. Whether you do voice-over, and which voices
4. Whether you can hold a consistent character or product across shots
5. Rough render time for 30 seconds at 1080p
6. Whether you can read a word from an image and keep the spelling correct

## Constraints

- No real brands, logos, or faces of real people
- If a shot is impossible, substitute and log it in `deviations`
