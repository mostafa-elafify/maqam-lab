# مقام · Maqam Lab

**A quarter-tone instrument and an improvising partner for Arabic maqam, running entirely in the browser.**

Built for [InnovArt 2027: Art and Technology Hack Day](https://innovart2027.devpost.com/).

Live: https://mostafa-elafify.github.io/maqam-lab/

---

## The problem

Every instrument most of us touch, and most music software, divides the octave into 12 notes.
Arabic maqam needs 24: the scales carry quarter tones (`sikah`, `bayati`, `saba`, `rast` and the rest),
and the colour of the music lives exactly in those intervals. A student who wants to hear a maqam
usually gets a piano approximation, a long reference page, or a professional tool that assumes years of training.

## What this does

- **The wheel.** One octave drawn as 24 quarter tones. Pick a maqam and its notes light up on the ring;
  the tonic is marked in copper. Click any sector to hear that exact pitch.
- **Nine maqamat** (Rast, Bayati, Hijaz, Saba, Kurd, Nahawand, Ajam, Jiharkah, Sikah), each with its
  intervals in cents, its mood, its family, and a listening example.
- **Play it yourself.** The scale strip is the instrument: click a degree or use keys `1`–`7`.
  A drone (buq) holds the tonic if you want it.
- **Generate a taqsim.** A short improvisation that follows the maqam's sayr: settle on the tonic,
  climb to the ghammaz, dwell there, descend through the ajnas, cadence on the tonic. Seeded, so the
  same link gives the same taqsim.
- **Answer me (سؤال وجواب).** Play a phrase, press the button, and the app answers with your melodic
  contour turned around and resolved on the tonic.
- **Trace.** The phrase drawn on a time/pitch grid, with a playhead, so the shape of the melody is visible.
- **Ear training.** A hidden maqam is played; name it from four choices.
- **Export.** Download the current phrase as a WAV file.

## How it is built

Plain HTML, CSS and JavaScript. No frameworks, no build step, no dependencies, no audio files, no CDN.

- **Sound.** Every note is synthesised with the Web Audio API: a custom periodic wave plus a triangle
  partial, a lowpass filter that closes as the note decays, an exponential envelope, and a vibrato that
  comes in after the attack. It stands in for a plucked oud string. The drone is two detuned saws under a
  slow LFO. Export renders the same voice through an `OfflineAudioContext` and encodes a 16-bit WAV by hand.
- **Tuning.** Pitch is computed in cents (`f = C4 · 2^(cents/1200)`), not from MIDI keys, so a quarter
  tone is exactly 50 cents from its neighbour and nothing is rounded to a piano key.
- **The generator.** A seeded PRNG (mulberry32) drives a fixed phrase shape: duration choices, grace notes,
  the climb to the ghammaz, the dwell, the descent, the cadence. Because it is seeded, the URL hash is enough
  to reproduce a taqsim.
- **The wheel** is generated SVG: 24 arc sectors, degree labels placed at their true angle, a needle rotated
  to the sounding pitch.

## Sources

- The intervals use the 24-tone equal-temperament notation Arabic music adopted around 1900, described on
  Wikipedia's [Arabic maqam](https://en.wikipedia.org/wiki/Arabic_maqam) page. That notation is explicitly an
  approximation: real intonation is finer and changes with region, era and teacher. The app says so on the page.
- Maqam families, descriptions and listening examples follow [Maqam World](https://www.maqamworld.com/)
  (Johnny Farraj).

## Run it locally

```bash
git clone https://github.com/mostafa-elafify/maqam-lab.git
cd maqam-lab
python3 -m http.server 8000
# open http://localhost:8000
```

Any static server works; opening `index.html` from the file system also works in most browsers.

## AI disclosure

The code was written with AI assistance under my direction, as with my other hackathon entries
(Zaker, The Red Pen, Meen Kheser). The musical decisions in it, which maqamat, which intervals, what shape a
taqsim takes, were checked against the sources above rather than left to the model.

## License

MIT, see [LICENSE](LICENSE).
