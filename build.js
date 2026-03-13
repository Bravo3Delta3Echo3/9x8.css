const fs = require("fs");
const path = require("path");
const postcss = require("postcss");
const autoprefixer = require("autoprefixer");
const cssnano = require("cssnano");

const pkg = require("./package.json");

const HEADER = `/*! 9x8 v${pkg.version} | MIT License | github.com/CloudtoMetal/9x8
 *  Built on 98.css by Jordan Scales (MIT) - github.com/jdan/98.css
 */\n`;

const srcPath = path.join(__dirname, "src", "index.css");
const distDir = path.join(__dirname, "dist");

async function build() {
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  const src = fs.readFileSync(srcPath, "utf8");

  // postcss chokes on our @imports. fine, we'll do it ourselves
  const resolved = resolveImports(src, path.join(__dirname, "src"));

  // the version humans can actually read when something breaks
  const full = await postcss([autoprefixer]).process(resolved, {
    from: srcPath,
    to: path.join(distDir, "9x8.css"),
    map: { inline: false },
  });

  fs.writeFileSync(
    path.join(distDir, "9x8.css"),
    HEADER + full.css
  );
  if (full.map) {
    fs.writeFileSync(
      path.join(distDir, "9x8.css.map"),
      full.map.toString()
    );
  }

  // crushed down. no map. good luck debugging this one
  const min = await postcss([autoprefixer, cssnano]).process(resolved, {
    from: srcPath,
    to: path.join(distDir, "9x8.min.css"),
  });

  fs.writeFileSync(
    path.join(distDir, "9x8.min.css"),
    HEADER + min.css
  );

  const fullSize = Buffer.byteLength(HEADER + full.css);
  const minSize = Buffer.byteLength(HEADER + min.css);
  console.log(
    `Built: 9x8.css (${(fullSize / 1024).toFixed(1)}KB) | 9x8.min.css (${(minSize / 1024).toFixed(1)}KB)`
  );
}

function resolveImports(css, baseDir) {
  return css.replace(/@import\s+["'](.+?)["'];/g, (match, importPath) => {
    const fullPath = path.resolve(baseDir, importPath);
    if (!fs.existsSync(fullPath)) {
      console.warn(`Warning: import not found: ${importPath}`);
      return `/* import not found: ${importPath} */`;
    }
    const content = fs.readFileSync(fullPath, "utf8");
    return `/* --- ${importPath} --- */\n${resolveImports(content, path.dirname(fullPath))}\n`;
  });
}

// --watch: rebuild every time you save. it never stops watching
if (process.argv.includes("--watch")) {
  const chokidar = require("chokidar");
  console.log("Watching src/ for changes...");
  build();
  chokidar.watch("src/**/*.css").on("change", (filePath) => {
    console.log(`Changed: ${filePath}`);
    build();
  });
} else {
  build();
}
