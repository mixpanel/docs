<div align="center">
	<img width="150" src="images/mixpanel-logo.svg" alt="Mixpanel">
	<h1>Mixpanel's Official Documentation</h1>
	<p>
		<b><a href="https://docs.mixpanel.com/">docs.mixpanel.com</a></b>
	</p>
	<br>
	<br>
	<br>
</div>

If you see something off with Mixpanel's [docs](https://docs.mixpanel.com) (a typo, a broken link, or outdated content or screenshots), you can report it or fix it yourself.

## Contributing

There are two ways to help:

- **Report a problem.** At the bottom of any docs page, click **Raise issue**.
- **Make an edit.** Follow the steps in [Make an edit](#make-an-edit).

To edit, you need access to an editor:

- **Mixpanel employees** have two options:
   - Edit through the Mintlify web editor. If you don't see the Mintlify app in your Okta dashboard, request access by logging a ticket with IT.
   - Edit through GitHub. Create a [GitHub account](https://github.com/signup), then request access to the `mixpanel` org by logging a ticket with IT. Not sure what to use as a handle? We recommend `yourfullname-mixpanel`.
- **Everyone else** edits through GitHub. You need a [GitHub account](https://github.com/signup), which is free and takes a minute to create.

### Before you write

Read the [style guide](https://docs.mixpanel.com/docs/style-guide) for how to write and format docs. It includes rules for [images, alt text, and video](https://docs.mixpanel.com/docs/style-guide/images-video), [links and redirects](https://docs.mixpanel.com/docs/style-guide/links-and-redirects), and more.

### Where things live

The path of a page's file matches its URL. For example, `docs.mixpanel.com/docs/what-is-mixpanel` is `docs/what-is-mixpanel.mdx`.

| Folder | Contents |
| --- | --- |
| `docs/` | Product documentation. The style guide is in `docs/style-guide/`. |
| `guides/` | Guides and self-guided tours. |
| `reference/` | API reference pages. Most are generated from the specs in `openapi/`, so edit the spec. Others are written directly as `.mdx` files in this folder. |
| `openapi/` | OpenAPI specs for the Mixpanel APIs. |
| `snippets/` | Reusable content and components. |
| `scripts/` | Docs CI checks. |
| `docs.json` | Navigation, redirects, and site settings. |

Don't edit a page that says it's automatically generated. If you move, rename, or delete a page, you also need to [add a redirect](https://docs.mixpanel.com/docs/style-guide/links-and-redirects).

### Make an edit

1. Open the page you want to change on [docs.mixpanel.com](https://docs.mixpanel.com), scroll to the bottom, and click **Suggest edits**.

   ![The Suggest edits and Raise issue buttons at the bottom of a docs page](images/make-edits-docs-ui.png)

2. Edit the page's Markdown. You can switch between code and preview to see how your edits look.
3. When you're ready, click **Commit** and follow the instructions to commit your changes to a branch and open a pull request. Add a description if you like. This repository is public, so don't include anything confidential in your changes or description.
   - If you're making several related changes, don't open a pull request right away. Keep committing to the branch until you're ready to post all the changes together in one PR.
4. A docs maintainer reviews the pull request. The [code owners](.github/CODEOWNERS) file lists who reviews each area. Review is usually faster for small changes.
   - For content changes, such as text, images, and links, the reviewer merges the pull request once it's approved.
   - For code changes, such as files in `scripts/`, `snippets/`, `openapi/`, and `.github/`, or edits to `docs.json`, the author generally merges after approval.
5. After the merge, your changes go live automatically, typically within one to two minutes.

A pull request with no activity for 180 days is marked stale and closed 14 days later. To keep it open, add the `never-stale` label.

### Previewing changes

Every pull request generates a staging link, which the Mintlify bot posts as a comment on the pull request. Use it to preview your changes without changing what's live.

You can also preview changes by [testing locally](#testing-locally).

### Docs CI checks

Docs CI runs on every pull request to `main`, and a failing check blocks the merge. It checks things like:

- That every page has a title and a description in its frontmatter.
- That every code block has a language.
- That internal links point to existing pages.
- That redirects don't loop, chain, or point to missing pages.
- That the OpenAPI specs are valid.

The checks are Python scripts in `scripts/`. They require Python 3.10 or later. To run one locally, use `python3 scripts/<script>.py` from the repository root, for example `python3 scripts/check_links.py`. The OpenAPI check also needs `pip install pyyaml openapi-spec-validator`. For the link and redirect checks, see [Links and redirects](https://docs.mixpanel.com/docs/style-guide/links-and-redirects#docs-ci).

### Testing locally

Install the [Mintlify CLI](https://www.npmjs.com/package/mintlify). It requires Node.js 22.20 or later.

```bash
npm i -g mintlify
```

At the root of the repository, where `docs.json` is, run:

```bash
mintlify dev
```

The preview opens at `http://localhost:3000`.

#### Troubleshooting

- **`mintlify dev` isn't running.** Run `mintlify install` to reinstall dependencies.
- **The page loads as a 404.** Make sure you're running the command in the folder that contains `docs.json`.
