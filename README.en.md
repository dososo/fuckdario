<div align="center">

[中文](README.md) · **English**

<img src="public/art/logo.webp" width="184" alt="Big Talk Arcade · Fuck Dario">

# Big Talk Arcade

**He says he’s fine. His left lens begs to differ.**

[![Play](https://img.shields.io/badge/PLAY-fuckdario.org-92256B?style=flat-square)](https://fuckdario.org/)
[![Release](https://img.shields.io/badge/Release-v2.6.2-552485?style=flat-square)](https://github.com/dososo/fuckdario/releases/tag/v2.6.2)
[![MIT](https://img.shields.io/badge/License-MIT-176656?style=flat-square)](LICENSE)

**[🎮 Play](https://fuckdario.org/) · [🎬 Watch 20s](https://github.com/dososo/fuckdario/releases/download/v2.6.2/gameplay.mp4) · [🏆 Rankings](docs/world.en.md)**

<a href="https://fuckdario.org/"><img src="docs/media/en/preview.webp" width="100%" alt="Light up both ears, tap the snout and watch the coins fly. Click to play."></a>

[How to play](docs/play.en.md) · [Rankings & chat](docs/world.en.md) · [Six videos](docs/videos.en.md)<br>
[Run & deploy](docs/develop.en.md) · [What’s new](CHANGELOG.en.md)

</div>

A satirical arcade game you can play in a browser. Click on a computer or tap on a phone. **No sign-up. Play your own round, share a joke in chat and join the global leaderboard whenever you like.**

**Want English in the game?** Open the globe menu at the top right and choose **English**. The game follows your device language on your first visit and remembers your choice in this browser.

## Four taps. Still fine?

Try tapping the same lens four times. Then hit **Reset face** and switch to the cheeks. Keep moving and you can fix his face without breaking your streak.

| ① Crack | ② Split | ③ Web | ④ Gone |
| :---: | :---: | :---: | :---: |
| ![First crack](docs/media/detail/lens1.jpg) | ![Cracks spread](docs/media/detail/lens2.jpg) | ![A web of cracks](docs/media/detail/lens3.jpg) | ![Glass breaks away](docs/media/detail/lens4.jpg) |

Each lens breaks independently. The eyes, cheeks, forehead, nose and corners of the mouth all react on their own. See how many expressions you can fit on one face.

| 🐼 Panda eyes | 🤡 Clown face |
| :---: | :---: |
| ![Both eyes swollen shut](docs/media/detail/panda.jpg) | ![A bump, puffy cheeks and a red nose](docs/media/detail/clown.jpg) |
| 🤧 **Big sneeze** | 🪙 **Piggy bank** |
| ![Tap the snout three times](docs/media/detail/sneeze.jpg) | ![Coins fly out](docs/media/detail/coins.jpg) |

**Make it rain coins.** Alternate cheeks for 16 hits, no more than 1.5 seconds apart. Once the gold hoops appear, tap each ear to light it up. Now tap the snout. That’s a 19-hit combo.

[Explore all four stages, 11 tools and four bonus recipes →](docs/play.en.md)

## How much trouble can you cause in 30 seconds?

| Power kick | Low blow! |
| :---: | :---: |
| ![Hold to charge, release to kick](docs/media/en/kick.jpg) | ![Cartoon eggshells fly](docs/media/en/ouch.jpg) |

- **Free play** · Tap for a quick kick or hold and release for more power. Try a flip-flop, a cream pie or a splash of ink. Can you hang a banana peel on his glasses?
- **Rush** · Get three random goals in 30 seconds. Each one pays 100 points. Build a multiplier up to 5× and mix tools for extra points.
- **Keep the streak** · A combo can span rounds. Land the next hit within 1.5 seconds, even after a reset. Made it to 103? Go for 104.

## Room for two in second place

Rush tracks your points for one round. The global leaderboard tracks your best verified combo after you join. In this example, **two players tied at 268 hits**. The next player takes fourth.

<div align="center">
<img src="docs/media/en/desktop-table.jpg" width="470" alt="Two players tied for second with 268 hits, followed by fourth place">
</div>

1. Tap the gold trophy or combo counter to browse the global top 50.
2. Select **Join leaderboard** to start competing. Your rank and best combo appear above the list.
3. Change your nickname, hide your region or use **Leave & delete** to remove your entry.

### Got a better punchline?

<img src="docs/media/en/desktop-stream.jpg" width="390" alt="A live comment with a +1 button">

Tap **+1** if a comment makes you laugh. Missed one? Open **History** to search by keyword or filter by region.

Screenshots use fictional players, regions, scores and comments in a local game. [See how rankings, chat and privacy work →](docs/world.en.md)

## Desktop and mobile · 14 languages

<table>
<tr>
<td width="74%"><img src="docs/media/en/desktop-live.jpg" width="100%" alt="Desktop tools, stage and live chat"><br><img src="docs/media/en/desktop-languages.jpg" width="100%" alt="Language menu with English selected"></td>
<td width="26%"><img src="docs/media/en/mobile-live.jpg" width="100%" alt="Portrait layout with tools along the bottom"></td>
</tr>
</table>

Tap **?** for the in-game guide. On a phone, tap **More** for six more tools. Adjust the cartoon voice and sound effects separately, turn on sound captions or reduce motion.

## Run your own arcade

Use Node.js 22.17 or a compatible newer release. Run these commands, then [open the local game](http://127.0.0.1:8792/).

```sh
git clone https://github.com/dososo/fuckdario.git
cd fuckdario
npm ci && npm start
```

**Same mechanics, different cast.** The [live game](https://fuckdario.org/) uses the caricature above. The repository ships with an original wooden puppet and its editable SVG. Your local chat and leaderboard are separate from the public site.

| Open-source edition | A 19-hit combo |
| :---: | :---: |
| ![The wooden puppet](docs/media/en/demo.jpg) | ![The puppet showers the stage with coins](docs/media/en/win.jpg) |

The game uses TypeScript, Phaser and Canvas. Cloudflare Workers, Durable Objects, SQLite and WebSockets handle shared features.

[Development guide](docs/develop.en.md) · [Contributing](CONTRIBUTING.en.md) · [Downloads](https://github.com/dososo/fuckdario/releases/tag/v2.6.2)

## About the creator

**Big Talk Arcade** is created and maintained by **爆裂队长NEXT (BLCaptain)**.

[GitHub · dososo](https://github.com/dososo) · [X · @thinkszyg](https://x.com/thinkszyg) · [blteam2026@outlook.com](mailto:blteam2026@outlook.com)

Share your best streak or suggest the next tool in [Issues](https://github.com/dososo/fuckdario/issues). Hide other players’ details before posting screenshots.

## License

The code and sample puppet are available under the [MIT License](LICENSE). This game is cartoon satire. The dialogue and reactions are fictional. The person depicted did not participate. Keep the jokes in the game. See [media rights and credits](THIRD_PARTY_NOTICES.en.md) for the scope of the license.
