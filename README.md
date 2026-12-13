# Shitong Shao — Academic Homepage

Bilingual academic homepage built with [al-folio](https://github.com/alshedivat/al-folio) and deployed through GitHub Pages.

## Content maintenance

- Update the site-wide citation label in `_config.yml` (`citation_count`).
- Update publications in `_bibliography/papers.bib`; add `selected = {true}` to show a paper on the homepage.
- Add dated updates under `_news/`. The English Markdown body and optional `zh` front matter field appear on the two homepages.
- Replace `assets/pdf/Shitong_Shao_CV.pdf` when the CV changes.
- Edit the English homepage in `_pages/about.md` and the Chinese homepage in `_pages/zh.md`.

- Edit `_includes/cover.html` for the bilingual introduction and `_data/notes.yml` for homepage post links.
- Add optional publication links and figures by BibTeX key in `_data/highlights.yml`. The current thumbnails come from the linked papers (LIVEditor Fig. 1, CoRe² Fig. 7, FastLightGen Fig. 5, diffusion training Fig. 11).
- Article pages use `posts/shared/`. The guide maintains its own chapter navigation in `posts/01-aigc-av-gen-blog-1/js/app.js`. KaTeX 0.16.11 and local typefaces ship with their licenses.

## Local preview

The site is pinned to the Ruby and gem versions in `Gemfile.lock`.

```bash
bundle install
bundle exec jekyll serve
```

Then open <http://localhost:4000>.

For a production media check, install ImageMagick, FFmpeg and Python 3.9+ and run the following commands. The conversion step reads the original HEVC clips and writes H.264 derivatives only to the generated site.

```bash
JEKYLL_ENV=production bundle exec jekyll build
python3 bin/prepare_web_video.py
python3 -m http.server 4000 --bind 127.0.0.1 --directory _site
```
