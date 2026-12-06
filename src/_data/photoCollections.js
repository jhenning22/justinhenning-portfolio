// Builds the photography collections from src/_data/photography.json plus the
// image files in each folder (src/media/photography/<slug>/), so adding a photo
// only means dropping a file into the folder.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "media", "photography");
const IMAGE = /\.(jpe?g|png|webp)$/i;

const filesIn = (slug) => {
  const dir = path.join(ROOT, slug);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => IMAGE.test(f) && !f.startsWith("."))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
};

const photo = (slug, file) => ({ slug, file, src: `media/photography/${slug}/${file}` });

module.exports = function () {
  // Read fresh on every build (require() would cache it during npm start).
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, "photography.json"), "utf8"));
  const collections = config.collections
    .map((c) => ({ ...c, photos: filesIn(c.slug).map((f) => photo(c.slug, f)) }))
    .filter((c) => c.photos.length);

  const selected = (config.selected || [])
    .map((p) => {
      const [slug, file] = p.split("/");
      return fs.existsSync(path.join(ROOT, slug, file)) ? photo(slug, file) : null;
    })
    .filter(Boolean);

  return {
    selected: { slug: "selected", title: "Selected", photos: selected.length ? selected : (collections[0] ? collections[0].photos : []) },
    collections
  };
};
