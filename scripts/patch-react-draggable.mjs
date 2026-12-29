// Removes the legacy ReactDOM.findDOMNode fallback from the installed react-draggable (runs on npm install and before
// every build). React 19 has no findDOMNode, and the Mendix Marketplace reports any bundle that mentions it. The widget
// always passes nodeRef, so the fallback is never used. Safe to run repeatedly; fails when react-draggable changes shape.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../node_modules/react-draggable/", import.meta.url));
const { version } = JSON.parse(readFileSync(`${root}package.json`, "utf8"));
const dir = `${root}build/cjs/`;
const FALLBACK =
    /const legacyReactDOM = [\w.]+;\s*if \(typeof legacyReactDOM\.findDOMNode === "function"\) \{\s*return legacyReactDOM\.findDOMNode\(this\);\s*\}\s*/g;

for (const name of readdirSync(dir).filter(entry => /\.m?js$/.test(entry))) {
    const file = dir + name;
    const code = readFileSync(file, "utf8");
    if (!code.includes("findDOMNode")) {
        continue;
    }
    const found = code.match(FALLBACK)?.length ?? 0;
    if (found !== 2) {
        throw new Error(`react-draggable ${version}: expected 2 findDOMNode fallbacks in ${name}, found ${found}`);
    }
    const patched = code
        .replace(FALLBACK, "")
        .replace("ReactDOM.findDOMNode is not available in React 19+. You must", "you must")
        .replaceAll("findDOMNode", "getDragNode");
    writeFileSync(file, patched);
    console.log(`react-draggable ${version}: findDOMNode removed from ${name}`);
}
