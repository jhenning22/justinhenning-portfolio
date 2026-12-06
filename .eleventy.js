const Image = require("@11ty/eleventy-img");
const path = require("path");
const htmlmin = require("html-minifier-terser");

module.exports = function(eleventyConfig) {

  // Compact per-project data for the homepage pop-up player and hero credits:
  // { slug: { vimeoId | gallery, title, subtitle, category, director, year, laurels } }
  // Projects with no film yet (e.g. Handle With Care) open their stills as a gallery instead.
  // SEO for /work/<slug>/ pages: unique title, description and preview image per film
  eleventyConfig.addFilter("projectSeo", function(p) {
    const strip = (v) => String(v || "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
    const proper = (v) => strip(v).toLowerCase().replace(/(^|[\s\-\/&])([a-z])/g, (m, a, b) => a + b.toUpperCase());
    const rows = [...(p.detailsLeft || []), ...(p.detailsRight || [])];
    const row = (re) => { const r = rows.find((d) => re.test(d[0])); return r ? strip(r[1]) : ""; };
    // Brands whose capitals matter (titles are stored in caps)
    const NAMES = { "Usps": "USPS", "Pei": "PEI", "Awolnation": "AWOLNATION", "Honeybaked Ham": "HoneyBaked Ham",
      "Royal Bank Of Canada": "Royal Bank of Canada", "El Regreso De Ana Paula": "El Regreso de Ana Paula" };
    const name = NAMES[proper(p.title)] || proper(p.title);
    const sub = strip(p.subtitle);
    const director = row(/direct/i);
    const synopsis = row(/synopsis/i);
    const kind = { film: "film", commercial: "commercial", automotive: "commercial", music: "music video" }[p.category] || "film";
    const title = `${name}${sub ? " — " + sub : ""} | Justin Henning, Director of Photography`;
    let description = `Cinematography by Justin Henning, New York director of photography, for the ${name}${sub ? " " + sub : ""} ${kind}${director ? ", directed by " + director : ""}.`;
    if (synopsis) {
      const lead = `${name}${director ? ", directed by " + director : ""}, shot by New York DP Justin Henning. `;
      const room = 158 - lead.length;
      description = lead + (synopsis.length > room ? synopsis.slice(0, room).replace(/\s+\S*$/, "") + "…" : synopsis);
    }
    const thumb = p.thumbnail && /\.(jpe?g|png)$/i.test(p.thumbnail) ? p.thumbnail : null;
    return { title, description, image: thumb };
  });

  // Homepage structured data: who Justin is, for search engines
  eleventyConfig.addFilter("personSchema", function(site) {
    const data = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Person",
          "@id": site.url + "/#person",
          name: site.name,
          jobTitle: "Director of Photography",
          description: site.description,
          url: site.url + "/",
          image: site.url + site.ogImage,
          email: "mailto:" + site.social.email,
          address: { "@type": "PostalAddress", addressLocality: site.location.locality, addressRegion: site.location.region, addressCountry: site.location.country },
          workLocation: { "@type": "Place", name: "New York City" },
          knowsAbout: ["Cinematography", "Director of Photography", "Feature films", "Documentary", "Commercials", "Music videos"],
          memberOf: { "@type": "Organization", name: "International Cinematographers Guild, IATSE Local 600" },
          sameAs: [site.social.instagram, site.social.imdb].filter(Boolean)
        },
        {
          "@type": "WebSite",
          "@id": site.url + "/#website",
          url: site.url + "/",
          name: "Justin Henning — Director of Photography",
          publisher: { "@id": site.url + "/#person" }
        }
      ]
    };
    return JSON.stringify(data).replace(/</g, "\\u003c");
  });

  // Archive page: retired films, in their own order
  eleventyConfig.addFilter("archiveProjects", (projects) =>
    projects.filter((p) => p.archive).sort((a, b) => (a.archiveOrder || 0) - (b.archiveOrder || 0)));

  eleventyConfig.addFilter("playerData", function(projects) {
    const strip = (s) => String(s || "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").trim();
    const cap = (s) => (s === "music" ? "Music Video" : s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
    const out = {};
    for (const p of projects) {
      const gallery = !p.vimeoId && Array.isArray(p.galleryImages) && p.galleryImages.length ? p.galleryImages : null;
      if (!(p.active || p.archive) || (!p.vimeoId && !p.youtubeId && !gallery)) continue;
      const details = [...(p.detailsLeft || []), ...(p.detailsRight || [])];
      const director = details.find((d) => /direct/i.test(d[0]));
      const yearRow = details.find((d) => /^(year|release)$/i.test(d[0]));
      const premiere = details.find((d) => /premiere/i.test(d[0]));
      const yearMatch = premiere && strip(premiere[1]).match(/\b(19|20)\d\d\b/);
      out[p.slug] = {
        vimeoId: p.vimeoId || null,
        youtubeId: p.youtubeId || undefined,
        gallery: gallery || undefined,
        title: strip(p.title),
        subtitle: strip(p.subtitle) || cap(p.category),
        category: p.category,
        director: director ? strip(director[1]) : "",
        year: yearRow ? strip(yearRow[1]) : (yearMatch ? yearMatch[0] : ""),
        format: p.format || "",
        laurels: p.laurels || []
      };
    }
    return JSON.stringify(out).replace(/</g, "\\u003c");
  });

  // HTML minification transform
  eleventyConfig.addTransform("htmlmin", function(content, outputPath) {
    if (outputPath && outputPath.endsWith(".html")) {
      return htmlmin.minify(content, {
        collapseWhitespace: true,
        removeComments: true,
        minifyCSS: true,
        minifyJS: true
      });
    }
    return content;
  });

  // Image shortcode for responsive images with srcset
  eleventyConfig.addNunjucksAsyncShortcode("responsiveImage", async function(src, alt, sizes = "100vw", widths = [320, 640, 1280, 2560], className = "") {
    // Resolve the image path
    let inputPath = path.join(__dirname, "src", src);

    // Generate images in multiple formats and sizes
    let metadata = await Image(inputPath, {
      widths: widths,
      formats: ["avif", "webp", "jpeg"],
      outputDir: "./_site/media/optimized/",
      urlPath: "/media/optimized/",
      filenameFormat: function (id, src, width, format) {
        const extension = path.extname(src);
        const name = path.basename(src, extension);
        return `${name}-${width}w.${format}`;
      }
    });

    // Generate HTML with picture element
    let imageAttributes = {
      alt,
      sizes,
      loading: "lazy",
      decoding: "async",
      class: className
    };

    return Image.generateHTML(metadata, imageAttributes);
  });

  // Photography: one photo in a collection grid. Output names carry the collection
  // (new-york-street-01-640w.webp) so files named 01.jpg in different folders never clash.
  // data-full is the largest WebP, used by the pop-up viewer.
  eleventyConfig.addNunjucksAsyncShortcode("photo", async function(p, index, alt, eager = false) {
    const metadata = await Image(path.join(__dirname, "src", p.src), {
      widths: [640, 1280, 1920],
      formats: ["avif", "webp", "jpeg"],
      outputDir: "./_site/media/optimized/photography/",
      urlPath: "/media/optimized/photography/",
      filenameFormat: (id, src, width, format) => `${p.slug}-${path.basename(src, path.extname(src))}-${width}w.${format}`
    });
    const full = metadata.webp[metadata.webp.length - 1];
    const picture = Image.generateHTML(metadata, {
      alt,
      sizes: "(max-width: 768px) 100vw, 40vw",
      loading: eager ? "eager" : "lazy",
      decoding: "async"
    });
    return `<button class="photo" type="button" data-index="${index}" data-full="${full.url}" data-ar="${full.width / full.height}" aria-label="Open photo ${index + 1}">${picture}</button>`;
  });

  // Simple image shortcode for thumbnails (background-image style)
  eleventyConfig.addNunjucksAsyncShortcode("optimizedImage", async function(src, width = 1280) {
    let inputPath = path.join(__dirname, "src", src);

    let metadata = await Image(inputPath, {
      widths: [width],
      formats: ["webp", "jpeg"],
      outputDir: "./_site/media/optimized/",
      urlPath: "/media/optimized/"
    });

    // Return just the webp URL for background-image use
    return metadata.webp[0].url;
  });

  // Social preview image generator (1200x630)
  eleventyConfig.addNunjucksAsyncShortcode("socialImage", async function(src) {
    let inputPath = path.join(__dirname, "src", src);

    let metadata = await Image(inputPath, {
      widths: [1200],
      formats: ["jpeg"],
      outputDir: "./_site/media/social-previews/",
      urlPath: "/media/social-previews/",
      sharpJpegOptions: {
        quality: 85
      }
    });

    return metadata.jpeg[0].url;
  });

  // Copy media files as-is (previews, videos, social-previews)
  // Photography and thumbnail images will be processed by Image plugin
  eleventyConfig.addPassthroughCopy("src/media/previews");
  eleventyConfig.addPassthroughCopy("src/media/posters");
  eleventyConfig.addPassthroughCopy("src/media/social-previews");
  eleventyConfig.addPassthroughCopy("src/media/gallery");
  eleventyConfig.addPassthroughCopy("src/media/thumbnails");
  eleventyConfig.addPassthroughCopy("src/media/info-bts.webp");
  eleventyConfig.addPassthroughCopy("src/media/og-image.jpg");

  // Copy stylesheets
  eleventyConfig.addPassthroughCopy("src/style.css");
  eleventyConfig.addPassthroughCopy("src/photography-style.css");

  // Copy JavaScript
  eleventyConfig.addPassthroughCopy("src/work-script.js");
  eleventyConfig.addPassthroughCopy("src/home.js");
  eleventyConfig.addPassthroughCopy("src/gallery-viewer.js");
  eleventyConfig.addPassthroughCopy("src/photography.js");
  eleventyConfig.addPassthroughCopy("src/media/hero");
  eleventyConfig.addPassthroughCopy("src/media/laurels");

  // Copy fonts
  eleventyConfig.addPassthroughCopy("src/fonts");

  // Copy other assets
  eleventyConfig.addPassthroughCopy("src/robots.txt");
  eleventyConfig.addPassthroughCopy("src/favicon.svg");

  // Configure 11ty
  return {
    dir: {
      input: "src",           // Source files
      output: "_site",        // Built files
      includes: "_includes",  // Templates and components
      data: "_data"          // JSON data files
    },
    templateFormats: ["njk", "html", "md"],
    htmlTemplateEngine: "njk",  // Use Nunjucks for HTML processing
    markdownTemplateEngine: "njk"
  };
};
