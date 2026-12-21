# LifeLedger 3.2.0 — LifeIntel
Package com.lifeledger.app, version code 8, min Android 8.0. Development APK uses the existing development signing certificate. Export a backup first and install over the previous development build.

LifeIntel is a local, lightweight machine-learning text classifier (multinomial naive Bayes trained on example objective phrases) with deterministic date, currency, recurrence and intent parsing. It is not a generative language model or ChatGPT integration. It needs no account, API key, paid API, server, network access or additional Android permission. The assistant can:
- Prepare an editable objective with suggested category, title, amount, date and repeat schedule.
- Prepare daily habit drafts and project outlines using editable templates.
- Suggest up to three upcoming priorities based on local deadlines, highlight pending habits and report seven-day XP/focus activity.
- Warn about missing/invalid dates, unsupported recurrences, interpreted weekdays, possible duplicate records and unsupported action requests.
- Require explicit user review and normal save flow; no XP is awarded merely for asking or creating drafts.
- Launch from Home, More or Quick Add without adding a bottom navigation button.

Limitations: one objective per request, English-oriented text patterns, lightweight classification rather than general chat or open-ended generation, date-only objectives, no voice/image inference/OCR, no internet or automatic execution. Date and category suggestions can be incorrect; users must verify. Original text is included in notes for record drafts. No assistant chat transcript is stored.

Tests: browser regression suite plus LifeIntel classifier, parser, invalid dates, duplicate warnings, read-only summaries and editable record/habit/project drafts. Android compilation, development APK signing and AAB validation. Physical device testing remains necessary for Android-specific platform features.
