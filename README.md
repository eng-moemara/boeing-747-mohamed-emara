# Boeing 747

**Open a jet engine, follow the fuel into the wing and meet the Queen of the Skies in 3D.**

Designed and developed by **Mohamed Emara**.

**[Open the live site](https://eng-moemara.github.io/boeing-747-mohamed-emara/)**

![A 747 engine with its cowls open over a glass tank of fuel](docs/preview.jpg)

## What it does

- **One long pour.** An engine opens its cowls, its parts fall into a tank and turn to fuel, the fuel fills a see-through piece of wing, then a contrail winds down onto the finished aircraft.
- **The 747-400 in 3D,** built from her real length, span and height. Five chapters turn her around and lower her wheels.
- **All specifications** on boarding-pass cards and in one full table.
- **Take-off sound** from a real 747, after a click.
- Works on phones and with a keyboard, starts still for visitors who prefer reduced motion, and has one button to pause everything.
- Every model is original and built in code. There are no 3D files to download.

| | | |
| --- | --- | --- |
| ![Scene 2](docs/pour.jpg) | ![Scene 3](docs/ribbon.jpg) | ![Scene 4](docs/finished.jpg) |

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
| `css/` | `tokens` colours and type, `base` header and buttons, `pour` the four scenes, `site` everything specific to this page |
| `javascript/pour.js` | The scroll choreography |
| `javascript/stage.js` | 3D stage, liquid streams, falling parts, glass, ribbon |
| `javascript/models/` | The models |
| `media/` | Film and sound |

## Credits and license

- Film: [Early morning sun on RB211s](https://commons.wikimedia.org/wiki/File:British_Airways_Boeing_747-436_G-CIVT_BA284_Early_morning_sun_on_RB211s_2013-03-20.ogv) by Reedy, shortened into a loop. The original and this version are [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Sound: [a 747 taking off](https://commons.wikimedia.org/wiki/File:Cargolux_747_taking_off_-_Paine_Field_USA_5-19-2012.ogv) by John Veit, CC0, shortened.
- Figures: [Wikipedia](https://en.wikipedia.org/wiki/Boeing_747-400) and [Airlines Inform](http://www.airlines-inform.com/commercial-aircraft/boeing-747-400.html).

Code: [MIT License](LICENSE), which does not cover `media/`. An independent fan project, not connected to Boeing.
