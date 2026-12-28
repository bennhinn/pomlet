# Pomlet

A playful landing page for an imaginary fuzzy desk companion. The creature is real-time 3D, with tens of thousands of individual hairs, and the page around it is soft clay with embossed buttons.

![Pomlet's eyes following the cursor](docs/eyes.gif)

## Motion

| Poke it and stroke the fur | Change its colour |
| --- | --- |
| ![Pomlet squishing when clicked](docs/poke.gif) | ![Pomlet switching between five colours](docs/makeover.gif) |

| Embossed buttons that press in | Gliding scroll |
| --- | --- |
| ![Buttons being pressed to change accessories](docs/buttons.gif) | ![The page gliding from section to section](docs/scroll.gif) |

## Screenshots

![Top of the page](docs/screenshot-hero.png)
![Colour and accessory picker](docs/screenshot-makeover.png)

| Our story | How it works |
| --- | --- |
| ![Plush star section](docs/screenshot-story.png) | ![Three clay cards](docs/screenshot-ritual.png) |

<img src="docs/screenshot-phone.png" width="300" alt="The page on a phone">

## Run it

There is no build step. Serve the folder and open http://localhost:8000:

```bash
python3 -m http.server 8000
```

You need an internet connection, since Three.js, Lenis and the Quicksand font load from CDNs.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page content |
| `style.css` | Layout, clay surfaces and embossed buttons |
| `fur.js` | Sculpts the creature and star, grows the fur, and holds the shaders and accessories |
| `page.js` | Characters and text, 3D rendering, eye tracking, scrolling and the cursor trail |

To add or change a character, edit the `pets` list at the top of `page.js`.

## Notes

- The fur thins itself out on devices that can't keep up.
- Animation is reduced for people who ask their system for less motion.
- Pomlet is not a real product. The email form sends nothing, and the contact address is a placeholder.
- Built with [Three.js](https://threejs.org) r128 and [Lenis](https://github.com/darkroomengineering/lenis) 1.1.13.
