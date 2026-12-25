# Astryx files in this repository

[Astryx](https://github.com/meta/astryx) is Meta's open-source design system. Every Anicca screen uses it. How: [`DESIGN.md` in Daisuke134/anicca](https://github.com/Daisuke134/anicca/blob/main/DESIGN.md).

`gate.py` and the two `*.tokens.css` files are copies from `design/astryx/` in Daisuke134/anicca. Change them there, then copy them here:

```sh
cp ../anicca/design/astryx/gate.py ../anicca/design/astryx/dist/*.tokens.css design/astryx/
```

`gate.json` is this repository's own list of what counts as a screen. Before you push: `python3 design/astryx/gate.py`.
