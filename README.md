# UI/UX Portfolio Template

[View live demo](https://asyaifullohn12.github.io/uiux-portfolio-template/)

**English** · [Bahasa Indonesia](README.id.md)

A bilingual portfolio built with HTML, CSS, vanilla JavaScript, and Node.js. It includes a scroll-driven gallery, full-screen project details, a career timeline, and light and dark themes.

## Preview

| Desktop · 1440 × 900 | Mobile · 390 × 844 |
| --- | --- |
| <img src="docs/screenshots/desktop.jpg" width="640" alt="Desktop preview of the Alex Morgan sample profile"> | <img src="docs/screenshots/mobile.jpg" width="230" alt="Mobile preview of the Alex Morgan sample profile"> |

### Hero-to-projects transition

![The SIATS card expands as the Alex Morgan demo scrolls to Selected Projects](docs/screenshots/hero-to-projects.gif)

## Run locally

Install Git and Node.js 22.12 or newer.

```sh
git clone https://github.com/asyaifullohn12/uiux-portfolio-template.git
cd uiux-portfolio-template
npm ci
npm run dev
```

Open [localhost:4173](http://127.0.0.1:4173/). Save edits in `src/` and refresh after the rebuild.

## Make it yours

| Content | Where to edit |
| --- | --- |
| Name, email, and social links | [Profile data](src/data/profile.json) |
| Hero, biography, and interface text | [English](src/locales/en.json) and [Indonesian](src/locales/id.json) |
| Career and education entries | [About component](src/components/about.html) and both locale files |
| Projects, cover images, and live links | [Project data](src/data/projects.json) and [assets](src/assets/projects/) |
| Avatar and portrait | [Profile assets](src/assets/profile/) |

Keep exactly four published projects marked `featured: true`. Use a unique project name, a cover filename, and descriptions in `en` and `id`. Set `liveUrl` to an HTTPS address or `null`. Keep the translation keys in sync when editing both locales.

The profile uses fictional data. Replace or remove the sample contact links before deploying. The avatar must be at least 859 × 668 pixels for the current favicon crop.

## Build and deploy

Run `npm test` to check the gallery and content. Run `npm run release -- --no-whatsapp` for a Cloudflare Pages package, then preview it with `npm run preview:release`. Upload the contents of `cloudflare/`, including `_headers`, to your own Pages project. The release requests `noindex`. Edit `scripts/security.js` if you want indexing enabled.

## License

The [MIT License](LICENSE) applies only to the original source code and configuration. Images, project artwork, demo copy, and third-party marks are outside that grant. Replace demo assets before publishing your own site. Bundled fonts retain the separate notices in [fonts.css](src/styles/fonts.css).
