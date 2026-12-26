# Awesome Free LLM APIs

A directory of every free LLM API in
[`mnfst/awesome-free-llm-apis`](https://github.com/mnfst/awesome-free-llm-apis):
collapsible provider cards, one-click copy of each base URL, filter and search.

**Live:** https://priestkos.github.io/awesome-free-llm-apis/

All provider text is copied verbatim from the source README (CC0-1.0) — only the
presentation and page chrome are added here.

Press `/` to search by provider name, not model name. Search ignores case and
works with the provider type filter. Following a contents link to a hidden
section clears the filters. If copying fails, the page selects the URL so you
can copy it manually.

## Updates

`.github/workflows/refresh.yml` runs every Monday 09:00 UTC (or manually via
*Run workflow*): it fetches the source README, rebuilds `index.html` and commits
it only when it changed. GitHub Pages serves `main`, so that push redeploys the
site. The page includes the UTC build date, so a new date alone can trigger a
refresh commit even when the upstream README is unchanged.

## Build

```bash
python build.py   # fetches the source README, writes index.html
```

Files: `build.py` (README → static HTML), `template.html` (page shell),
`index.html` (generated, committed).

The builder uses the Python standard library (Python 3.10 or later). It expects
an HTML paragraph starting with `LLM APIs` and a `<sub>` note, followed by the
Markdown sections `## Provider APIs`, `## Inference providers`, `## Glossary`
(with a table) and `## Contributing`.

Each of the first two sections needs at least one provider. For example:

```markdown
### [Example](https://example.org/keys) 🇺🇸
Free tier.

Base URL: `https://example.org/v1`
```

A provider can list separate `Native API base URL` and `OpenAI-compatible base URL`
lines, followed by an optional model table. If either provider section is empty,
the build stops before replacing `index.html`.

## Offline tests

Run `python -m unittest discover -s tests -v` from the repository root. The
builder tests use a saved README sample and write to temporary directories.

For browser tests, run `node --test tests/directory.cjs` with `playwright-core`
available to Node and `CHROME_PATH` set to a Chromium executable. The tests open
`index.html` locally, block external requests and simulate clipboard operations.

## Credits

Content: [mnfst/awesome-free-llm-apis](https://github.com/mnfst/awesome-free-llm-apis) (CC0-1.0).
