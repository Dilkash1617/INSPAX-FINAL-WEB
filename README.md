# INSPAX website

Open this folder in VS Code and run index.html with Live Server (HTTP required for shared components and registry). Existing filenames remain unchanged.

## Shared files
- assets/css/services.css: common navigation, footer, directory and shared compact service rules.
- assets/css/*.html.css: original page-specific styles and remaining variants, retained to preserve layouts.
- styles.css and main.js: original homepage styling and back-to-top behavior.
- assets/js/services.js: component loading, accessible navigation, search, category filters and year.
- components/navbar.html and footer.html: edit once; all pages refresh these on load. Static fallback markup is embedded in existing pages; update it if offline/no-JS parity is needed.
- data/services.json: authoritative list of service pages and categories.

## Add a service
1. Copy templates/service-template.html into the root folder, rename it to a unique .html filename.
2. Remove the template noindex meta tag. Replace sample title, description, content and images; add a canonical link using the production domain. The template uses the compact shared styles plus GPR layout variant; customize only if needed.
3. Add an entry to data/services.json with id, name, category, url, description and image. Use root-relative-to-project filenames (no leading slash).
4. Add the URL to sitemap.xml. For no-JS visitors, update the fallback directory cards and menu links if desired.
5. Test with Live Server.

## Deployment
Back up your existing project, copy the contents of this folder into your repository, then git add ., git commit -m "Refactor shared service architecture", git push. GitHub Pages workflow is retained. Canonical and sitemap assume https://www.inspax.in/ is the final domain; change them if that is not the production destination. Existing external industry and brochure routes were retained or mapped to the original website because those pages/files were not supplied. No backend is required.

## Limitations
No browser or live deployment verification. Remote image availability and external URLs require manual testing. The GRP filename actually contains GPR content; it was preserved and navigation corrected. The original homepage and legacy service layout styles are retained rather than forcing a single design. Existing content remains static.
