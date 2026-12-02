# Snoogle

Search Snail, learn as you type. Snoogle answers questions about the
[Snail](https://github.com/CodeAdopter/Snail) programming language, such as "how do I reverse a
string" or "how do I import files", with a short explanation and a program that really works.
Results appear on every keystroke, matched words are highlighted in the code, and the box offers
the rest of your question as you type.

Every Snail program on the site was compiled and run by `snailc` during the build, and the output
shown under it is what it printed.

## How it works

- **Content** lives in `content/*.md`, one file per topic, in a small markdown format described in
  [AUTHORING.md](AUTHORING.md). 461 answers in 19 topics, with 526 programs.
- **The build** (`tools/build.mjs`) parses the content, compiles and runs every Snail block with
  `snailc`, and writes `public/data/snoogle.json` plus a prerendered page for every answer
  (`public/e/<id>.html`) and topic (`public/t/<id>.html`), so each has its own address that works
  without JavaScript.
- **The site** is static: `public/index.html`, `public/css/snoogle.css` and the modules in
  `public/js/`. Search runs in the browser (`search.js`), with Snail's vocabulary in `lexicon.js`
  (synonyms such as dictionary to map, class to struct, and the question openers it strips).
- **Quick-reference cards** come from a copy of Snail's `docs/builtins.md` in `content/reference/`,
  plus `keywords.md` and `links.md` written for Snoogle.

## Commands

```
node tools/build.mjs                              # verify every snippet, then write public/
node tools/build.mjs --only content/03-text.md    # verify one file; writes nothing
node tools/build.mjs --draft                      # leave out failing entries instead of stopping
node tools/build.mjs --snailc path/to/snailc.exe --snailc-label "snailc 0.1.3+9585264"
                                                  # check against a snailc built from source
node tools/serve.mjs                              # http://localhost:4321, with Vercel's clean URLs
node tools/test-search.mjs                        # real questions must find the right answer
```

The build needs `snailc` on `PATH`, or the one `--snailc` names (and clang, which `snailc` finds by
itself). Snippet results are cached in `.cache/snippets` by program and compiler, so a rebuild only
runs programs that changed; `--fresh` reruns all.

Entries can teach what is on Snail's main branch before it is released: build them with a snailc
built from source (`snailc run tools/install -- --prefix <folder>` in a clean copy of the Snail
repository) and mark each such entry `since: <next version>`, which shows a "new in" badge.

## Deploying to Vercel

Vercel does not have `snailc`, so the build runs locally and its output is committed: deploy the
repository with `public/` as it is. `vercel.json` sets `public` as the output folder, turns on clean
URLs (`/e/reverse-string` serves `e/reverse-string.html`) and sets cache headers. There is no build
step on Vercel.

1. Run `node tools/build.mjs` and `node tools/test-search.mjs`.
2. Commit, including `public/`.
3. Import the repository in Vercel (framework preset "Other"), or run `vercel --prod`.

To also write `sitemap.xml` and `robots.txt`, build with the site's address:
`SNOOGLE_URL=https://snoogle.example node tools/build.mjs`.

## Variants for other languages

The search engine and the page know nothing about Snail. A variant for another language replaces
`content/`, `content/reference/` and `public/js/lexicon.js`, and points the build's runner at that
language's compiler.

## Licenses

Snoogle's code and content are the project's own. `content/reference/builtins.md` and the spiral
logo come from Snail, under the Mozilla Public License 2.0.
