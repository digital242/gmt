# Rebuilding the characters

The finished characters are already in `public/models`, so this is only needed to change them.

1. Get MakeHuman's data folder (CC0) from https://github.com/makehumancommunity/makehuman
2. Put it, or a link to it, here as `assets-src/makehuman`. It is the folder `makehuman/data` in that repository, and git ignores it.
3. Edit the look of a character in `scripts/cast.mjs`: body, face, hair, garments, fabrics.
4. Run `npm run cast`, or `npm run cast -- veer tara` for some of them.
