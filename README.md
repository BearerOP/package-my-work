# package-my-work

A [Claude Code](https://claude.com/claude-code) skill that turns a piece of UI work into a short, crisp, shareable clip.

A raw screen recording undersells good work: the component is a small box in a whole app window, the cursor is a few pixels wide, and the detail that matters happens too fast to see. This skill makes the other kind of clip. Claude writes a short shot plan, and a recorder drives a headless browser through it one frame at a time, so the clip is:

- **Framed on the component**, not the window
- **Sharp at any size**: every frame is rendered at output resolution, 3840 wide by default
- **Easy to follow**: a correct cursor or touch dot that moves naturally, and camera zooms onto the detail
- **Exactly 60fps**, with no dropped frames, however slow the capture is

## Install

Pick the runner you use. Each one downloads this package, copies the skill into `~/.claude/skills/package-my-work`, and exits. Nothing is added to your project.

```bash
npx package-my-work
pnpm dlx package-my-work
bunx package-my-work
yarn dlx package-my-work
```

Or with the [skills CLI](https://github.com/vercel-labs/skills), which can install it for other agents too:

```bash
npx skills add BearerOP/package-my-work
```

To install it for one project instead (in `./.claude/skills`, so it can be committed and shared with a team):

```bash
npx package-my-work install --project
```

Run the same command again to update. To see what it would write without writing it, add `--dry-run`.

## Use

In Claude Code, from the project you want to show off:

```
/package-my-work record the add-to-cart stepper on /groceries
```

or just ask: "make a clip of the new modal for the PR".

The recorder needs two things in the project you record from. Claude will ask before adding them:

```bash
npm i -D playwright-core ffmpeg-static
```

`playwright-core` uses your installed Google Chrome. `ffmpeg` on your PATH works in place of `ffmpeg-static`.

### Without Claude

The recorder is a plain Node script, and this package can run it:

```bash
npx package-my-work record shot.json --draft   # half resolution, 30fps, fast
npx package-my-work sheet out/clip.mp4         # a contact sheet to review
npx package-my-work record shot.json           # the full render
```

The shot plan format is in [skill/references/shot-plan.md](skill/references/shot-plan.md), and there is an example in [skill/examples](skill/examples).

## Commands

| Command | What it does |
| --- | --- |
| `package-my-work` | Install the skill for you, in `~/.claude/skills` (or `$CLAUDE_CONFIG_DIR/skills`) |
| `package-my-work install --project` | Install it in `./.claude/skills` |
| `package-my-work install --dir <path>` | Install it in `<path>/package-my-work` |
| `package-my-work uninstall` | Remove the skill's files. Files of your own in the folder are kept. Takes `--project` and `--dir` too |
| `package-my-work record <shot.json> [--draft]` | Run the recorder |
| `package-my-work sheet <clip.mp4>` | Make a contact sheet of a clip |

## What is in the skill

```
skill/
  SKILL.md                         the instructions Claude follows
  references/shot-plan.md          the shot plan format
  scripts/record.mjs               the frame-by-frame recorder
  scripts/sheet.mjs                contact sheets for review
  examples/self-running-demo.json  a shot plan for a demo that plays by itself
```

## Limits

- It records what a browser can show. It is not for native apps.
- `<video>` and audio playback, and native smooth scrolling, are not under the recorder's clock, so avoid them in a shot.
- A 6 second clip at 3840 wide and 60fps takes about a minute to render.

## Requirements

Node 18 or later.

## Licence

MIT
