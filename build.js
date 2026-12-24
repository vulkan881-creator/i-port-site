/* ============================================================
   Сборка самодостаточной версии сайта в папку dist/
   Запуск: node build.js

   Что делает:
   1. Встраивает styles.css и все JS внутрь dist/index.html
      (один файл — удобно для предпросмотра и загрузки на хостинг).
   2. Копирует в dist остальные файлы: privacy.html, assets/, api/.
   Исходники в корне проекта не меняются.
   ============================================================ */

"use strict";

const fs = require("node:fs");
const path = require("node:path");

const ROOT = __dirname;
const OUT_DIR = path.join(ROOT, "dist");

let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

// 1. Встроить CSS
html = html.replace(
  /<link rel="stylesheet" href="(assets\/css\/styles\.css)">/,
  () => "<style>\n" + read("assets/css/styles.css") + "\n</style>"
);

// 2. Встроить JS в порядке подключения
[
  "assets/js/config.js",
  "assets/js/catalog.js",
  "assets/js/sender.js",
  "assets/js/wizards.js",
  "assets/js/app.js"
].forEach((src) => {
  const re = new RegExp('<script src="' + src.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"></script>');
  html = html.replace(re, () => "<script>\n" + read(src) + "\n</script>");
});

// 3. Записать сборку
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, "index.html"), html, "utf8");

// 4. Скопировать сопутствующие файлы, чтобы dist/ можно было выложить целиком
function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

["privacy.html", "assets", "api"].forEach((item) => {
  const src = path.join(ROOT, item);
  if (fs.existsSync(src)) copyRecursive(src, path.join(OUT_DIR, item));
});

console.log(
  "Готово: dist/index.html (" +
    Math.round(Buffer.byteLength(html) / 1024) +
    " КБ), рядом скопированы privacy.html, assets/ и api/."
);
