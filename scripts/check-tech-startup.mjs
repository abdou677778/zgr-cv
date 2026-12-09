import { readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { gzipSync } from "node:zlib";
const root = resolve("dist-spa/assets");
const names = readdirSync(root);
const html = readFileSync(resolve("dist-spa/index.html"), "utf8");
const main = html.match(/src="\.\/assets\/(index-[^"]+\.js)"/)?.[1];
const tech = names.find(name => /^tech-main-.*\.js$/.test(name));
const workspace = names.find(name => /^tech-orders-workspace-.*\.js$/.test(name));
if (!main || !tech || !workspace) throw Error("Entrées compilées absentes.");
function dependencies(entries) {
  const visited = new Set();
  const walk = path => {
    if (visited.has(path)) return;
    visited.add(path);
    const text = readFileSync(path, "utf8");
    for (const match of text.matchAll(/(?:\bfrom|\bimport)\s*["'](\.\/[^"']+\.js)["']/g)) walk(resolve(dirname(path), match[1]));
  };
  entries.forEach(name => walk(resolve(root, name)));
  return visited;
}
const closure = dependencies([main, tech, workspace]);
const sources = [...closure].map(path => readFileSync(path));
const cvSource = names.filter(name => /\.js$/.test(name)).find(name => readFileSync(resolve(root, name), "utf8").includes("createFileRoute"));
if (cvSource && closure.has(resolve(root, cvSource))) throw Error("Le parcours Tech charge encore l’éditeur CV.");
const bytes = sources.reduce((sum, source) => sum + source.byteLength, 0);
const gzip = sources.reduce((sum, source) => sum + gzipSync(source).byteLength, 0);
if (bytes > 750000) throw Error(`Le parcours Tech dépasse 750 Ko : ${bytes} octets.`);
console.log(JSON.stringify({initialBytes:readFileSync(resolve(root,main)).byteLength,techStartupBytes:bytes,techStartupGzipBytes:gzip,modules:closure.size,cvEditorInTechStartup:false}));
