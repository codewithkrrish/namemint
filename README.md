# NameMint

I have lost count of how many times I sat on a signup screen staring at "username taken". So I built the tool I wanted for that exact moment: type a word or two, pick a style, and get twenty username ideas you can actually copy and go check.

## What it does

- **4 styles that genuinely differ** — gaming, aesthetic, professional and minimal. Each one has its own word bank, separators, casing and affixes, so the same keyword gives you four very different lists.
- **Your keyword, woven in** — type "krrish" or "midnight gamer" and it lands in every name. Leave it blank and a sensible default per style is used.
- **Number and symbol variants** — toggle digits on for numeric suffixes and digit swaps ("shadow" becomes "sh4dow"), separators on for dots and underscores, and symbol accents on for the xX_ _Xx gaming look.
- **Same input, same set** — generation is seeded, so the same keyword and settings reproduce the same twenty names. Shuffle rolls a different set.
- **Max length control** — cap names at 12, 15, 20, 25 or 30 characters, or leave it unlimited. Names over the cap are left out, with a note saying so.
- **Copy your way** — click Copy on any name, or grab the whole list with "Copy all names".
- **Check it yourself** — every name links to its profile page on Instagram, X and GitHub. I do not pretend to check availability: only the platform can tell you if a name is free.
- **Save the good ones** — save a name and it lives in your saved list, kept in localStorage on your device.
- **Search and history** — filter the names on screen by any word, and your recent generations are listed so you can grab a name again without regenerating.

## How to use it

Open the site, type a keyword if you have one, pick a style, set the toggles and max length, press Generate. Click Copy on a name you like, then follow its Instagram, X or GitHub link to see if it is free there. That is the whole workflow.

## Privacy

There is no server, no account and no tracking. Everything runs in your browser. Your keyword, saved names and history stay in your browser's localStorage and are never sent anywhere.

## What it is not

The names come from word banks and patterns I wrote, not from a writer or a model — so treat them as starting points. A pattern will never know the joke behind your nickname, and some combinations will sound better than others depending on your keyword. Most importantly, a name showing up here means nothing about whether it is free: check it on the platform before you commit, and check it on every platform you care about, because a name can be free on one and taken on another.

## Running it locally

No build step, no dependencies. Serve the folder with any static server:

```bash
python3 -m http.server
```

Then open `http://localhost:8000`.

## Tech

Vanilla HTML, CSS and JavaScript (ES modules). `js/engine.js` holds the word banks and all the generation logic, `js/main.js` wires it to the page. Tests live outside the repo in the tool-sites notes folder and run with plain `node:test` plus jsdom.

## License

MIT — do what you like with it, just keep the license file attached.
