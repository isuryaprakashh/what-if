![WHAT IF? An old man bent beside a huge sack of unfinished tasks, facing his younger self under a full moon. Your procrastination is tomorrow's weight.](docs/banner.jpg)

# WHAT IF?

**Your procrastination is tomorrow's weight.** A pixel-art browser game that turns your real to-do list into a dream world you have to face.

### ▶ [Play it now](https://what-if-five-zeta.vercel.app) (computer or phone, nothing to install)

## The problem

I keep putting things off, not because they are hard, but because every task starts with "what if it goes wrong?". Skipping it feels light today, and heavier tomorrow.

WHAT IF? lets you feel that, then practise the way out: see where each choice leads, and start small.

## How it plays

![The player meets a task in the dream and sees three choices: start now, leave it for tomorrow, or let it go](docs/what-if.jpg)

1. **Type what is on your mind.** AI sorts the mess into a to-do list, with one small first step for each task.
2. **Fall asleep.** AI builds a dream world from your list. Every task becomes a creature and a landmark.
3. **Face each task.** You see three what-ifs, and choose:

| Choice | What happens |
| --- | --- |
| **Start** | Hold on while your own doubts try to stop you |
| **Postpone** | You feel light now, but it comes back heavier, and you grow older |
| **Let go** | It is gone for good, but costs one of your three maze guides |

4. **Meet Tomorrow Me**, the older you who carries whatever you left behind.
5. **Get through the maze.** Anything you postponed is standing in your way.
6. **Wake up** with your real list and the first small step for today. There are four endings to find.

## Controls

| | Keyboard | Phone (held sideways) |
| --- | --- | --- |
| Move | Arrow keys or WASD | Slide your left thumb |
| Choose or hold | Enter or E | Big button on the right |
| Push a doubt away | The arrow key it shows | Tap the doubt |
| Send a maze guide | Q | Guide button |
| Pause / sound | Esc / M | Pause button |

## Where AI comes in

| AI makes | Tried first | Backup |
| --- | --- | --- |
| Your to-do list and first steps | Groq | Gemini, then a built-in text parser |
| The world, creatures, doubts and what-ifs | Gemini | Groq, then written ones that match your tasks |
| Tomorrow Me's words, based on what you chose | Groq | Gemini, then written lines |
| Your character, from a description | Groq | Gemini, then simple word matching |
| A painted landmark for each task | Cloudflare (FLUX.2) | Hand-drawn landmarks |

You can also make your character from a photo, which Gemini reads. The rules, ageing and endings are plain code, so the game stays fair and **can still be played from start to finish if every AI service is down**.

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/isuryaprakashh/what-if.git
cd what-if
npm install
npm run dev
```

Open http://localhost:5173. It works without any keys, using the backups above.

To turn on AI, copy `.env.example` to `.env.local` and add your own Groq, Gemini and Cloudflare keys. To save feedback, add your Supabase keys and run `supabase.sql` once in Supabase.

Run the tests with `npm test`.

## Built with

[Phaser 3](https://phaser.io) for the game, [Vite](https://vite.dev) to build it, [Vercel](https://vercel.com) to host it, and [Supabase](https://supabase.com) for feedback. API keys stay on the server and never reach the browser.

| Folder | What is inside |
| --- | --- |
| `src/scenes` | The screens: title, bedroom, dream and maze, ending |
| `src/systems` | Game rules, movement, maze and touch controls |
| `src/art`, `src/audio` | Pixel art and music, made in code |
| `api` | Server functions that talk to the AI services |
| `tests` | Automatic tests |
