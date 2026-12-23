# Rebuilding the characters

The finished characters are already in `public/models`, so this is only needed to change them.

1. Get MakeHuman's data folder (CC0) from https://github.com/makehumancommunity/makehuman
2. Put it, or a link to it, here as `assets-src/makehuman`. It is the folder `makehuman/data` in that repository, and git ignores it.
3. Edit the look of a character in `scripts/cast.mjs`: body, face, hair, garments, fabrics.
4. Run `npm run cast`, or `npm run cast -- veer tara` for some of them. The hero's files are called `veer` (grown), `veer_teen`, `veer_boy` and `baby`.

## The hero's face

`hero-face.jpg` and `kid-face.jpg` are painted from the Hedzi character sheets. They are only needed again if a sheet changes, and the script expects a sheet laid out like the original. It needs Python with numpy and Pillow.

```bash
python3 scripts/face.py path/to/sheet.png
```

```bash
python3 scripts/face.py path/to/kid-sheet.png kid
```
