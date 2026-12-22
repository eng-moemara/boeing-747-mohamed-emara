# Boeing 747

**Board the Queen of the Skies. The page is one flight, from the runway to arrivals.**

Designed and developed by **Mohamed Emara**.

**[Open the live site](https://eng-moemara.github.io/boeing-747-mohamed-emara/)**

![A Boeing 747-400 climbing through clouds, with her fuel, thrust and wingspan marked](docs/preview.jpg)

## What it does

- **One flight.** Scroll to take off, climb through the clouds, cruise and land. The menu is the flight path, with height and speed beside it.
- **The 747-400 in 3D,** built from her real length, span and height, with wheels that fold away.
- **416 seats.** Her roof opens, and you can find First, Business and Economy.
- **The window seat.** A real film from a 747 cabin, behind five windows with working blinds.
- **How far she goes** from Cairo, London, New York, Tokyo or Sydney, on a map drawn around that city.
- **Take-off sound** from a real 747, after a click, and a full table of specifications on arrival.
- Works on phones and with a keyboard, starts still for visitors who prefer reduced motion, and has one button to pause everything.
- Every model is original and built in code. There are no 3D files to download.

| | | |
| --- | --- | --- |
| ![The runway and the departures board](docs/runway.jpg) | ![The window seat](docs/window.jpg) | ![The range map from Cairo](docs/range.jpg) |

## Built with

HTML, CSS and JavaScript with [Three.js](https://threejs.org) for 3D and [Lenis](https://lenis.darkroom.engineering) for smooth scrolling. Both are bundled in `javascript/vendor/three.js` under their MIT licenses.

## Run it

The page uses JavaScript modules, so it needs a small web server:

```powershell
python -m http.server 8000
```

Then open http://localhost:8000.

## Files

| Path | What is in it |
| --- | --- |
| `index.html` | The page and all specifications |
| `css/` | `base` signs, header and flight path, `flight` the legs in the air, `inside` cabin, map and arrivals |
| `javascript/sky.js` | The flight: sky, clouds, runway and camera |
| `javascript/flaps.js` | The split-flap board |
| `javascript/range.js` | The range map |
| `javascript/kit.js` | Studio light, materials and helpers for 3D |
| `javascript/models/` | The aircraft and her cabin |
| `media/` | Film and sound |

## Credits and license

- Film: [Early morning sun on RB211s](https://commons.wikimedia.org/wiki/File:British_Airways_Boeing_747-436_G-CIVT_BA284_Early_morning_sun_on_RB211s_2013-03-20.ogv) by Reedy, shortened into a loop. The original and this version are [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Sound: [a 747 taking off](https://commons.wikimedia.org/wiki/File:Cargolux_747_taking_off_-_Paine_Field_USA_5-19-2012.ogv) by John Veit, CC0, shortened.
- Figures: [Wikipedia](https://en.wikipedia.org/wiki/Boeing_747-400) and [Airlines Inform](http://www.airlines-inform.com/commercial-aircraft/boeing-747-400.html).

Code: [MIT License](LICENSE), which does not cover `media/`. An independent fan project, not connected to Boeing.
