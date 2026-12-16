# Saptaswa Ghosh: personal website

A static academic website: four pages, no build step, ready for GitHub Pages. All files sit side by side at the top level of the repository.

| File | What it is |
| --- | --- |
| `index.html` | Home: about, research themes, latest papers, news, contact |
| `research.html` | Research themes, each with a figure and its papers |
| `publications.html` | Publications, with theme filters, search and BibTeX links |
| `cv.html` | CV: positions, education, areas, co-authors |
| `data.js` | Every paper, theme and news item the site lists |
| `art.js` | Draws the line-art figures from their equations |
| `site.js` | Menu, counts, filters and lists |
| `style.css` | Colours, fonts and layout |
| `favicon.svg` | Browser-tab icon |

## Update it

- **New paper:** open `data.js`, copy an entry in `papers`, put it at the top, and change the fields (arXiv number, INSPIRE record number, date, theme, authors, title, one-line summary; add `j` and `doi` once it is published). Counts, the h-index, the research lists and the co-author bars all update from this list.
- **Citations:** update each paper's `c` from INSPIRE-HEP now and then, and the `updated` date.
- **News:** add a line at the top of `news`.

On GitHub, open the file, click the pencil icon, edit, and click **Commit changes**. The live site updates a minute or two later.

## Use your own domain (for example saptaswaghosh.com)

1. Buy the domain from any domain registrar.
2. In the repository, open **Settings → Pages → Custom domain**, type `saptaswaghosh.com` and press **Save**. Do this before changing DNS.
3. In your registrar's DNS settings, add:

   | Type | Name / Host | Value |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `saptaswa-1998.github.io` |

   Delete any other A, AAAA or "parking" records the registrar added for `@`.
4. Wait for DNS to update (minutes to a day), then tick **Enforce HTTPS** in **Settings → Pages**.

These addresses come from GitHub's guide "Managing a custom domain for your GitHub Pages site"; check it if anything has changed.
