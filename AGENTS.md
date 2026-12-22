# AGENTS.md

Guidance for AI agents working in the Mixpanel docs repository. This file builds on [README.md](README.md), which covers how people contribute, preview changes, and get reviewed. Read it first. This file covers what an agent needs on top of that.

The site is built with Mintlify and published at [docs.mixpanel.com](https://docs.mixpanel.com). Pages are `.mdx` files, and `docs.json` holds the navigation, redirects, and site settings.

## Repository layout

The README has a [folder table](README.md#where-things-live).

## Writing and editing content

Follow the [style guide](docs/style-guide.mdx) for any new page and for any line you change. The rules that agents most often miss:

- Use sentence case for titles and headings.
- Every page needs a `title` and a one-sentence `description` in its frontmatter. Don't repeat the title in the description.
- Write to the reader as "you," in the active voice and present tense.
- Bold UI labels. Use code font for code, file names, parameters, and values.
- Use placeholders such as `YOUR_PROJECT_TOKEN` in examples. Never use real tokens, secrets, or customer data.
- Give every code block a language. See [Code and examples](docs/style-guide/code-examples.mdx) for language names and cURL conventions.
- In MDX, text in angle brackets is read as a component. Put placeholders such as `<YOUR_PROJECT_ID>` in code font.
- Add images to `images/` with lowercase, hyphenated file names, and write alt text for every image. See [Images, alt text, and video](docs/style-guide/images-video.mdx).

Match the style of the page you're editing, and change only what the task needs. Existing pages don't have to be rewritten to follow new style guide rules.

## Links, moves, and redirects

- Link to internal pages with a path from the site root, such as `/docs/style-guide/terminology`. Don't use relative paths, full URLs, or file extensions.
- When you add a page, add it to the navigation in `docs.json`.
- When you move, rename, or delete a page, update every link to it and add a redirect in `docs.json`. A redirect's destination must be the final page, not another redirect.

See [Links and redirects](docs/style-guide/links-and-redirects.mdx) for the full rules.

## Checks to run before you finish

Docs CI runs these scripts on every pull request. Run the ones that match your change from the repository root. They need Python 3.10 or later.

```bash
python3 scripts/check_frontmatter.py
python3 scripts/check_code_samples.py
python3 scripts/check_links.py
python3 scripts/check_redirects.py
python3 scripts/check_openapi.py
```

`check_openapi.py` needs `pip install pyyaml openapi-spec-validator`.

Violations that existed before a check was added are listed in `scripts/docs-ci-baseline.json`. Fix new violations. Don't add them to the baseline.

To preview a change, run `mintlify dev` at the repository root. The preview opens at `http://localhost:3000`. See [Testing locally](README.md#testing-locally) for setup.

## Working with git

- Don't commit, push, or open a pull request unless you're asked to.
- Keep changes small and related. The README explains that related changes go together in one pull request.
- The repository is public, so don't put anything confidential in files, commit messages, or pull request descriptions.
