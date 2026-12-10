import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = path.dirname(fileURLToPath(import.meta.url));
const game = path.resolve(root, "..");
const out = path.join(game, "public/practice/classic");
const require = createRequire(path.join(game, "package.json"));
const esbuild = require("esbuild");
const postcss = require("postcss");
const original = relative => readFile(path.join(game, relative), "utf8");
const script = await esbuild.build({
  absWorkingDir:root, entryPoints:["entry.js"], bundle:true, platform:"browser",
  format:"iife", target:["es2020"], minify:true, write:false, metafile:true,
});
for (const input of Object.keys(script.metafile.inputs)) {
  const absolute = path.resolve(root,input);
  if (absolute.startsWith(root + path.sep)) continue;
  const relative = path.relative(game, absolute);
  const allowed = /^app\/(arena-map-rules|attack-delivery-rules|overhaul-passives|overhaul-catalog|mastery-rules|progression-rules|gem-streak-rules|mobile-lane-controls|update-19-rules)\.ts$/;
  if (!allowed.test(relative)) throw new Error("Unexpected practice dependency: " + relative);
}
const obstacleModule = await esbuild.transform(await original("app/obstacle-sprite.tsx"), {
  loader:"tsx", jsx:"automatic", format:"cjs",
});
const sandbox = { module:{ exports:{} }, require(id) {
  if (id !== "react/jsx-runtime") throw new Error("Unexpected sprite dependency: " + id);
  return require(id);
} };
vm.runInNewContext(obstacleModule.code, sandbox);
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const kinds = ["log","spikes","barrel","rock","snowflake","gem","melon"];
const sprites = kinds.map(kind => {
  const html = renderToStaticMarkup(React.createElement(sandbox.module.exports.Obstacle, {kind}));
  return '<template id="sprite-' + kind + '">' + html + '</template>';
}).join("\n");

// Reuse original sprite shapes, Ace palette, and Classic tarmac without
// delivering game menus, account CSS, or assets from other modes.
const wantedShape = /^\.(?:barrel-shape|log-shape|rock-shape|ground-spike-shape)\b/;
const wantedRunner = /^\.runner(?:$| i$| \.(?:head|body|arm|leg|a1|a2|g1|g2)(?::(?:before|after))?$)/;
const wantedItem = /^\.item(?:$|\.gem span$)/;
const pieces = [];
function collect(source, test) {
  postcss.parse(source).walkRules(rule => {
    if (rule.parent.type !== "root") return;
    const selectors = rule.selectors.filter(test);
    if (selectors.length) pieces.push(rule.clone({selector:selectors.join(", ")}).toString());
  });
}
collect(await original("app/globals.css"), s => wantedShape.test(s) || wantedRunner.test(s) ||
  wantedItem.test(s) || s === ".character-runner_ace");
const view = await readFile(path.join(root,"view.css"),"utf8");
collect(await original("app/track-field.css"), s => s.startsWith(".playfield.map-classic"));
const template = await readFile(path.join(root,"launch.html"),"utf8");
const files = {"index.html":template.replace("<!--SPRITE_TEMPLATES-->",sprites),
  "practice.js":script.outputFiles[0].contents, "practice.css":pieces.join("\n") + "\n" + view};
await mkdir(out, {recursive:true});
for (const [name,contents] of Object.entries(files)) await writeFile(path.join(out,name),contents);
console.log("Built Skyway guest practice in public/practice/classic");
