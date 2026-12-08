# Morse.learn

Learn Morse code with ease. Tap it to type, learn new letters step by step, and train your ears by listening.

**Try it live:** [Morse.learn](https://myxghty.github.io/morse-trainer/)

## How to play

| Action | How |
|---|---|
| Dot (·) | Quick tap, under 0.2s |
| Dash (–) | Hold a bit longer |
| Finish a letter | Pause about 0.6s |
| Add a space (Free mode) | Pause about 1.4s |
| Replay sound (Listen mode) | Press space or click Play again |

## How it works

- `index.html` is the page layout: mode switch, the three mode sections and the big key.
- `style.css` is the dark theme, the pushable button and the feedback animations.
- `script.js` is the logic part of the website it:
  - measures how long the key is held to decide dot or dash.
  - uses timers to detect the end of a letter or word.
  - looks up patterns in a Morse table.
  - plays Morse sounds scheduled on the audio clock so the timing is exact.
  - saves progress in `localStorage`.

## Run it yourself

Download the files and open `index.html` in a browser.

```bash
git clone https://github.com/myxghty/one-button-morse.git
cd one-button-morse
```

## What I learned

- Using the Web Audio API to make and schedule sounds
- Handling mouse, touch and keyboard input together
- Using timers to turn button presses into meaning
- How to handle data wrt time

## Made by

[Shesanth M](https://github.com/myxghty).