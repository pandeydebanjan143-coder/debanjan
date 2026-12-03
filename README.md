# DEBANJAN'S CINEMATIC WORLD

## Run
1. Unzip, then in VS Code: File > Open Folder > `iloveyou-portrait`
2. Double-click `index.html`, or install "Live Server" and click **Go Live**

## What is inside
1. Cinematic intro: portal, neon rings, light trails. Your photo forms inside the frame as a romantic crystal ASCII portrait (letters of "ILOVEYOU" and hearts). The "Photo" button shows your untouched original (`images/photo.jpg`)
2. Rose garden: roses, petals, fairy lights, hearts
3. Texts: "Welcome To My World", "Some Moments Are Too Beautiful To Forget", "Created With Love"
4. Word portrait (the original "I LOVE YOU" portrait, kept)
5. Surprise section, music, replay, fullscreen, glowing cursor

## Crystal ASCII portrait (new)
Open `ascii-portrait.html` (or press "Crystal" on the main site) for the full-screen version.
The portrait engine is `crystal-portrait.js`; settings (letters, colours, speed) are at its top.

## Update later
| Change | File |
|---|---|
| Music file, volume, surprise message, particles, word portrait settings | `config.js` |
| Texts, page order | `index.html` |
| Colours (top of file), sizes, animation timing | `style.css` |
| Intro, rose garden, music, surprise logic | `cinematic.js` |
| How the word portrait is drawn | `script.js` |

**New photo:** replace `images/photo.jpg`, then run `python update_photo.py`.
**Your own song:** put it in `audio/` and set `musicFile: "audio/song.mp3"` in `config.js`.
Music only starts after the visitor presses the Music button.
Fonts load from Google Fonts when online; elegant fallbacks are used offline.
