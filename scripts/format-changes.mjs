import { execFileSync, spawnSync } from "node:child_process";

// Local hooks use staged paths. CI supplies the range for the push or pull request.
const [mode, range] = process.argv.slice(2);
const paths = execFileSync(
  "git",
  ["diff", "--name-only", "--diff-filter=ACMR", "-z", range ?? "--cached", "--"],
  { encoding: "utf8" },
)
  .split("\0")
  .filter((path) => /\.(?:[cm]?[jt]sx?|css)$/.test(path))
  .map((path) => `./${path}`);

if (paths.length === 0) {
  console.log("No changed source files to format.");
} else {
  const result = spawnSync("oxfmt", [mode, ...paths], { stdio: "inherit" });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
