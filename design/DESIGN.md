# Vital Ledger — design plan

**Subject:** a personal, offline health ledger: body, PAP therapy, vision, nutrition, labs.
**Who:** Michael, an over-the-road driver who logs at shift start and shutdown, often at 3 a.m. in a dark cab.
**Core action:** saving a session entry (and logging a meal, which restarts the fasting clock).
**Moment of use:** tired, low light, one hand, two minutes. Core view first, Expanded when there is time.

## Direction (picked by the user: "Night Shift")
Other directions shown: Instrument Cluster (amber gauge dash), Lab Report (white clinical paper), Blueprint (CAD sheet). Night Shift won because it is low-glare for cab logging.

## Palette (dark in both schemes)
- Night ink `#020D21`: background
- Panel `#0B1934`: surface (cards) with border `#1C2B52`
- Inset `#0F224C`: pills, inputs (surface-secondary)
- Indigo `#4A5BDD`: accent (Core pill, selected chips, toggles)
- Mint `#55D2BA`: success / save / fasting / active tab
- Violet `#6B62E6`, Blue `#4C8DF6`, Amber `#F0D17E`, Rose `#F0577A`: metric colors
- Text `#E6ECFF`, secondary `#8A9CC8`

## Type
System sans. Big tabular numerals (~26pt) under small labels (~11–12pt); card titles ~16pt; screen titles ~26pt bold.

## Imagery
A soft indigo blob mascot (cut from the picked designs) on Nutrition, Trends, Labs and Export headers; real food photos on meals.

## Shell
```
[ (o) Michael v ]          [ lbs / kg | in / cm ]
| card ...                                      |
| card ...                                      |
[ Log | Nutrition | Trends | Labs & Meds | Export ]  native tabs, mint tint
```

## Signature moment
"Save entry": the mint pill fills left to right, the label turns into a check and "Entry saved", success haptic. A 7-day logging streak triggers one celebration banner.

Motion dial: standard (timing tokens only).

Unmistakable: a dark night-cab ledger where every section opens from a quiet Core summary into a deep clinical catalog.
