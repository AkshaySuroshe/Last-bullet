import fs from "node:fs";
let html = fs.readFileSync("dist/index.html", "utf8");
html = html.replace(
  /<script type="module" crossorigin src="(.+?)"><\/script>/,
  (_, src) =>
    '<script type="module">' +
    fs
      .readFileSync("dist/" + src, "utf8")
      .replaceAll("</script", "<\\/script") +
    "</script>",
);
if (html.includes('src="./assets')) throw Error("Inline failed");
const notices =
  fs.readFileSync("node_modules/three/LICENSE", "utf8") +
  "\n" +
  fs
    .readFileSync("node_modules/vite/LICENSE.md", "utf8")
    .split(/\r?\n/)
    .slice(0, 25)
    .join("\n");
fs.writeFileSync("dist/index.html", html + "\n<!--\n" + notices + "\n-->");
