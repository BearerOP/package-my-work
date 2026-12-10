// Installs into a temporary folder and checks what landed. Run with: npm test
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const cli = new URL("./bin/cli.mjs", import.meta.url).pathname;
const run = (args, options = {}) => execFileSync(process.execPath, [cli, ...args], { encoding: "utf8", ...options });
const home = mkdtempSync(join(tmpdir(), "pmw-"));
const env = { ...process.env, CLAUDE_CONFIG_DIR: join(home, "config") };
const expected = ["SKILL.md", "examples/self-running-demo.json", "references/shot-plan.md", "scripts/record.mjs", "scripts/sheet.mjs"];

try {
  // For the user
  const user = join(home, "config", "skills", "package-my-work");
  run(["--dry-run"], { env });
  assert.ok(!existsSync(user), "a dry run writes nothing");
  assert.match(run([], { env }), /Installed/);
  for (const file of expected) assert.ok(existsSync(join(user, file)), `${file} is installed`);
  assert.match(run(["install"], { env }), /Updated/);

  // Uninstall leaves the user's own files
  writeFileSync(join(user, "my-shot.json"), "{}");
  run(["uninstall"], { env });
  assert.deepEqual(readdirSync(user), ["my-shot.json"]);
  rmSync(join(user, "my-shot.json"));
  run(["install"], { env });
  run(["uninstall"], { env });
  assert.ok(!existsSync(user), "an untouched install is removed whole");

  // For a project, and into a named folder
  const project = join(home, "project");
  mkdirSync(project);
  run(["install", "--project"], { env, cwd: project });
  assert.ok(existsSync(join(project, ".claude", "skills", "package-my-work", "SKILL.md")));
  run(["install", "--dir", join(home, "elsewhere")], { env });
  assert.ok(existsSync(join(home, "elsewhere", "package-my-work", "scripts", "record.mjs")));

  // It refuses to remove a folder that is not this skill
  const other = join(home, "other", "package-my-work");
  mkdirSync(other, { recursive: true });
  writeFileSync(join(other, "notes.txt"), "mine");
  assert.throws(() => run(["uninstall", "--dir", join(home, "other")], { env, stdio: "pipe" }));
  assert.ok(existsSync(join(other, "notes.txt")));

  assert.match(run(["--help"]), /Usage/);
  assert.throws(() => run(["nonsense"], { stdio: "pipe" }));
  console.log("ok: install, update, uninstall, --project, --dir, --dry-run");
} finally {
  rmSync(home, { recursive: true, force: true });
}
