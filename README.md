# Snoogle

Search Snail, learn as you type. Snoogle answers questions about the
[Snail](https://github.com/CodeAdopter/Snail) programming language, such as "how do I reverse a
string" or "how do I import files", with a short explanation and a program that really works.
Results appear on every keystroke, matched words are highlighted in the code, and the box offers
the rest of your question as you type.

Every Snail program on the site was compiled and run by `snailc` during the build, and the output
shown under it is what it printed.

## How it works

- **Content** lives in `content/`, one file per topic, or a folder per topic once a file gets long,
  in a small markdown format described in [AUTHORING.md](AUTHORING.md). 506 answers in 20 topics,
  with 593 programs, and an example program for every builtin in
  `content/reference/examples.md`.
- **The build** (`tools/build.mjs`) parses the content, compiles and runs every Snail block with
  `snailc`, and writes:
  - `public/data/index.json`, the search index: each answer's title, summary, ask phrases, tags
    and words, and the size of the program its search result shows;
  - `public/data/previews.json`, the program each search result shows, loaded just after the
    index so results draw whole as you type;
  - `public/data/e/<id>.json`, each answer's body: its prose, programs and their output, fetched
    when an answer is about to open (pointed at, picked with the arrow keys, on screen when typing
    pauses, or the next "I'm feeling sluggish" pick);
  - `public/data/builtins.json`, every builtin's example and its output, for the quick-reference
    cards, loaded once the page is idle;
  - a prerendered page for every answer (`public/e/<id>.html`) and topic (`public/t/<id>.html`),
    and Builtins A to Z (`public/builtins.html`), so each has its own address that works without
    JavaScript.
- **The site** is static: `public/index.html`, `public/css/snoogle.css` and the modules in
  `public/js/`. Search runs in the browser (`search.js`) over an inverted index, with Snail's
  vocabulary in `lexicon.js` (synonyms such as dictionary to map, class to struct, and the
  question openers it strips). The page loads the index once; an answer's body is fetched when a
  result or the answer is shown, with a placeholder of the program's exact size until it arrives.
  `tips.js` shows tooltips: for chips and badges, for words an answer explains in place, and for
  every builtin and keyword in code, whose example opens on a click.

## How far it scales

Measured with the content copied up to each size (desktop, Node 22):

| Answers | Index download (gzip) | Building the index | A search, average / slowest |
|---:|---:|---:|---:|
| 461 | 0.18 MB | 35 ms | 0.3 ms / 1.2 ms |
| 1,000 | 0.38 MB | 67 ms | 0.3 ms / 0.8 ms |
| 10,000 | 3.7 MB | 530 ms | 1.0 ms / 2.1 ms |

A search costs what its words match, not what the site holds. At around 10,000 answers the first
load becomes the limit: a phone takes a second or two to build the index. `test-search.mjs`
prints search times on every run, so a slowdown shows up as content grows.
- **Quick-reference cards** come from a copy of Snail's `docs/builtins.md` in `content/reference/`,
  plus `keywords.md` and `links.md` written for Snoogle.

## Commands

```
node tools/build.mjs                              # verify every snippet, then write public/
node tools/build.mjs --only content/03-text.md    # verify one file or topic folder; writes nothing
node tools/build.mjs --draft                      # leave out failing entries instead of stopping
node tools/build.mjs --snailc path/to/snailc.exe --snailc-label "snailc 0.1.3+9585264"
                                                  # check against a snailc built from source
node tools/serve.mjs                              # http://localhost:4321, with Vercel's clean URLs
node tools/test-search.mjs                        # real questions must find the right answer
node tools/test-search.mjs --strict               # ...and every ask phrase its own answer
```

`test-search.mjs` also searches for every answer's ask phrases and warns when one no longer finds
its own answer on the first page of results, which usually means a newer answer covers the same
words.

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

Each answer adds two files to `public/` (its page and its body). The Vercel CLI uploads at most
15,000 files per deployment, so past about 7,000 answers deploy from Git, or with
`vercel --prod --archive=tgz`.

To also write `sitemap.xml` and `robots.txt`, build with the site's address:
`SNOOGLE_URL=https://snoogle.example node tools/build.mjs`.

## Variants for other languages

The search engine and the page know nothing about Snail. A variant for another language replaces
`content/`, `content/reference/` and `public/js/lexicon.js`, and points the build's runner at that
language's compiler.

## Licenses

Snoogle's code and content are the project's own. `content/reference/builtins.md` and the spiral
logo come from Snail, under the Mozilla Public License 2.0.
