import { Resvg } from "@resvg/resvg-js";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const root = "android/app/src/main/res/";
const logo = readFileSync("public/prepsprint.svg", "utf8");
const art = logo.slice(logo.indexOf("<path"), logo.indexOf("</svg>"));
const canvas = (size, inner) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
  size +
  " " +
  size +
  '">' +
  inner +
  "</svg>";
function png(path, svg, width) {
  writeFileSync(
    root + path + ".png",
    new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng(),
  );
}
for (const [density, m] of Object.entries({
  mdpi: 1,
  hdpi: 1.5,
  xhdpi: 2,
  xxhdpi: 3,
  xxxhdpi: 4,
})) {
  const dir = "mipmap-" + density + "/";
  png(dir + "ic_launcher", logo, 48 * m);
  png(dir + "ic_launcher_round", logo.replace('rx="13"', 'rx="24"'), 48 * m);
  png(
    dir + "ic_launcher_foreground",
    canvas(80, '<g transform="translate(16 16)">' + art + "</g>"),
    108 * m,
  );
}
for (const dir of readdirSync(root).filter(
  (x) =>
    x === "drawable" ||
    x.startsWith("drawable-port") ||
    x.startsWith("drawable-land"),
)) {
  png(
    dir + "/splash",
    canvas(
      400,
      '<rect width="400" height="400" fill="#584ee7"/><g transform="translate(176 176)">' +
        art +
        "</g>",
    ),
    720,
  );
}
