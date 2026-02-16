import * as esbuild from "esbuild";
import fs from "fs";
import path from "path";

const watch = process.argv.includes("--watch");

// Build the plugin sandbox (main thread)
const pluginBuild = {
  entryPoints: ["src/plugin/main.ts"],
  bundle: true,
  outfile: "dist/plugin.js",
  target: "es2020",
  format: "iife",
  logLevel: "info",
};

// For the UI, we inline the HTML directly (Figma requires a single HTML file)
// We just copy it to dist/
function copyUI() {
  const src = path.resolve("src/ui/ui.html");
  const dest = path.resolve("dist/ui.html");
  fs.mkdirSync("dist", { recursive: true });
  fs.copyFileSync(src, dest);
  console.log("  dist/ui.html copied");
}

async function build() {
  await esbuild.build(pluginBuild);
  copyUI();
  console.log("Build complete.");
}

if (watch) {
  const ctx = await esbuild.context(pluginBuild);
  await ctx.watch();
  copyUI();
  // Watch UI file manually
  fs.watchFile("src/ui/ui.html", () => {
    copyUI();
  });
  console.log("Watching for changes...");
} else {
  build();
}
