# Queen of the Skies

**One flight in a Boeing 747-400.** Scroll from the runway to the landing and meet her specifications on the way.

Designed and developed by **Mohamed Emara**.

**[Open the live site](https://eng-moemara.github.io/queen-of-the-skies/)**

![Queen of the Skies: the 747-400 on the runway at dawn](docs/preview.jpg)

## What it does

- The aircraft, sky, ground and instruments follow your scroll: take-off, climb, cruise and landing.
- Each specification appears at the moment it matters, and the full sheet is at the end.
- The 747 is an original SVG drawing based on her real dimensions.
- Works on phones, with a keyboard, and with reduced-motion settings.

## Built with

HTML, CSS and JavaScript. No frameworks and nothing to install: open `index.html`.

| File | What is in it |
| --- | --- |
| `index.html` | The page, the specifications and the SVG aircraft |
| `css/style.css` | All styling |
| `javascript/flight.js` | The flight: altitude, speed, pitch and sky for each section |
| `javascript/flight.test.js` | Tests: `node --test javascript/flight.test.js` |

## Sources and license

Figures come from [Wikipedia](https://en.wikipedia.org/wiki/Boeing_747-400) and [Airlines Inform](http://www.airlines-inform.com/commercial-aircraft/boeing-747-400.html), and vary with engines and cabin layout.

Code: [MIT License](LICENSE). An independent fan project, not connected to Boeing.
