#!/usr/bin/env node
// Installs the package-my-work skill for Claude Code, and runs its recorder.
//
//   package-my-work [install] [--project | --dir <path>] [--dry-run]
//   package-my-work uninstall [--project | --dir <path>]
//   package-my-work record <shot.json> [--draft]
//   package-my-work sheet <clip.mp4>
//
// No dependencies. The recorder's own (playwright-core, ffmpeg) are resolved
// from the project you record in, so they are not installed here.

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const NAME = "package-my-work";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "skill");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const HELP = `${NAME} ${version}
A Claude Code skill that turns UI work into a short, crisp, shareable clip.

Usage
  ${NAME} [install]          Install the skill for you: ~/.claude/skills/${NAME}
  ${NAME} install --project  Install it for this project: ./.claude/skills/${NAME}
  ${NAME} install --dir <p>  Install it into <p>/${NAME}
  ${NAME} uninstall          Remove it (takes --project or --dir too)
  ${NAME} record <shot.json> [--draft]   Run the recorder on a shot plan
  ${NAME} sheet <clip.mp4>               Make a contact sheet of a clip

Options
  --dry-run      Say what would happen and change nothing
  -h, --help     Show this
  -v, --version  Show the version

After installing, open Claude Code and run /${NAME}.`;

function fail(message) {
  console.error(`${NAME}: ${message}`);
  process.exit(1);
}

/** Where the skill goes: the folder that holds skills, then the skill's own folder inside it. */
function target(args) {
  const at = args.indexOf("--dir");
  if (at !== -1) {
    const dir = args[at + 1];
    if (!dir || dir.startsWith("-")) fail("--dir needs a path");
    return join(resolve(dir), NAME);
  }
  if (args.includes("--project")) return join(process.cwd(), ".claude", "skills", NAME);
  // Claude Code keeps its files in CLAUDE_CONFIG_DIR when that is set
  return join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "skills", NAME);
}

function files(dir, base = dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? files(path, base) : [relative(base, path)];
  });
}

function install(args) {
  const to = target(args);
  const dry = args.includes("--dry-run");
  const list = files(source);
  const updating = existsSync(join(to, "SKILL.md"));
  // Only the skill's own files are written. Anything else in the folder (your shot plans, clips) is left alone.
  if (!dry) cpSync(source, to, { recursive: true, force: true });

  console.log(`${dry ? "Would " + (updating ? "update" : "install") : updating ? "Updated" : "Installed"} ${NAME} ${version} in ${to}`);
  for (const file of list) console.log(`  ${file}`);
  if (dry) return;
  console.log(`
Next
  1. Open Claude Code${args.includes("--project") ? " in this project" : ""} and run /${NAME}, or ask it to record a demo of something you built.
  2. The recorder needs two things in the project you record from:
       npm i -D playwright-core ffmpeg-static
     (ffmpeg on your PATH works in place of ffmpeg-static.)`);
}

function uninstall(args) {
  const to = target(args);
  if (!existsSync(to)) return console.log(`${NAME} is not installed in ${to}`);
  if (!existsSync(join(to, "SKILL.md"))) fail(`${to} does not look like this skill (no SKILL.md), so it was left alone`);
  // Remove what this package put there, and the folder only if nothing else is in it
  const dry = args.includes("--dry-run");
  for (const file of files(source)) {
    if (!dry) rmSync(join(to, file), { force: true });
  }
  if (!dry) prune(to);
  console.log(`${dry ? "Would remove" : "Removed"} ${NAME} from ${to}`);
  if (!dry && existsSync(to)) console.log(`  Files of your own are still in ${to}`);
}

/** Deletes empty folders, deepest first. */
function prune(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) prune(path);
  }
  if (readdirSync(dir).length === 0) rmSync(dir, { recursive: true });
}

/** Runs one of the skill's scripts in the current directory, so it finds that project's dependencies. */
function run(script, args) {
  const result = spawnSync(process.execPath, [join(source, "scripts", script), ...args], { stdio: "inherit" });
  process.exit(result.status ?? 1);
}

const [command, ...rest] = process.argv.slice(2);
const all = process.argv.slice(2);

if (all.includes("-h") || all.includes("--help") || command === "help") console.log(HELP);
else if (all.includes("-v") || all.includes("--version")) console.log(version);
else if (command === undefined || command.startsWith("-")) install(all);
else if (command === "install") install(rest);
else if (command === "uninstall") uninstall(rest);
else if (command === "record") run("record.mjs", rest);
else if (command === "sheet") run("sheet.mjs", rest);
else fail(`unknown command "${command}". Run ${NAME} --help`);
