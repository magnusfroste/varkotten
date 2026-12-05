# Var är Kotten? – över, under, bakom

A Skolappar app for förskolan (children aged 3–5): Kotten hides by a table, a box, a tree, a bed or a car,
and the child finds Kotten from a spoken position word – then puts a ball where Kotten says.
Plain HTML, CSS and JavaScript, no build step, no packages. Built on Skolappar's "grund" starter.

## What the child practises (Lpfö 18)
Förskolan's curriculum has no centralt innehåll, so `curriculum.json` is `[]`. The app supports the goal that
each child develops *sin förmåga att urskilja, uttrycka, undersöka och använda matematiska begrepp och samband
mellan begrepp* – here **läge, riktning och rum**: på, under, över, i, bakom, framför, bredvid, mellan, and
höger/vänster as a gentle Kluring for the oldest. Listening to and acting on spoken instructions also supports
the goal on understanding spoken language.

## How it plays
- A round is 5 tasks: three **"Tryck på bilden där Kotten är under bordet"** (tap the right picture among
  2–4), then two **"Lägg bollen i lådan!"** (drag the ball – or tap a place – among 2–4 marked places).
- Level 1: two choices · level 2: three · level 3: four, with *mellan* and sometimes a Kluring
  (till höger / till vänster om trädet, two pictures, an arrow as the hint). Four or five right on the first try
  moves a level up; two or fewer moves one down. The level is kept on the device.
- A wrong try: a soft sound, the picture wiggles and a spoken hint explains the word ("Nästan! Under – det är
  längre ner, nedanför."). After two tries Kotten shows the answer (a pulsing ring) and the child taps it.
- The end of a round: Kotten cheers, stars, "Bra jobbat! Vill du spela en gång till?", one big ↻ button.
- Nothing needs reading: every question, hint and praise is a recorded line; 🔈 repeats the question.
  Text on screen is for the adult. 🔊 turns all sound off.

## Files
- `tasks.js` – the content: the scenes (drawn here as SVG, with back and front layers so Kotten can be *in*
  or *behind* something), the places in each, and `makeTask(level, index)`.
- `app.js` – the starter's engine, extended with picture cards, the ball drag and spoken feedback in sequence.
- `bilder/kotten/` – Skolappar's official Kotten pictures (skolappar.org/kotten/), not redrawn.
- `ljud/` – 47 recorded lines (Shipholm `speak`, voice `omni`), texts in `ljud/lines.json`. No speechSynthesis.

Play data goes to Skolappar's snippet when it is loaded: `round_start`, `level`, `hint`, `round_done` (percent
on the first try), `sound_off`. Nothing else leaves the device.

Voice: OmniVoice (k2-fsa, CC BY-NC); the full attribution is in the app's "För vuxna".
