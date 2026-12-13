# Quillkind

Quillkind is a browser-based editor for English drafts up to 2,000 words. Paste a draft, pick Natural, Casual or Professional, then choose a rewrite mode. The two panes keep the original beside the editable result.

## Run locally

From the repository root, use Python 3 to serve the `dist` directory.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the local editor](http://127.0.0.1:8080/). The files in `dist` are the application source. Edit them directly and reload the page. No build step or API key is required.

## Rewrite modes

| Mode | Behavior |
| --- | --- |
| Paragraph rewrite | Runs LiquidAI LFM2.5-1.2B through wllama in the browser. The initial model transfer is about 731 MB. The browser may download it again if it cannot retain the model. |
| Quick rewrite | Applies local English editing rules without loading a model. |
| Deep rewrite | Tries available browser writing APIs, then a worker using Transformers.js, a T5 paraphraser and MiniLM. Downloads can be large. |

Model code and weights are fetched on demand from jsDelivr and Hugging Face. They are external dependencies. For a first test on a low-memory device, choose Quick rewrite.

The app keeps up to 15 rewrites in local browser storage. Delete drafts from History. The detector links open separate services where users can paste text manually. No detector score is guaranteed. Check claims, qualifications and dates before using a rewrite.

## Tests

Use Node.js 22 or newer. The tests run offline with Node's built-in test runner.

```sh
node --test rewrite.test.mjs
```

The suite covers passage boundaries, preserved text, factual checks, retry behavior, partial recovery, tone differences and cancellation. It uses controlled responses for repeatable tests. To check model loading and quality, run the editor in a browser.

## Source map

| Path | Purpose |
| --- | --- |
| `dist/index.html`, `dist/style.css`, `dist/studio.js` | Editor, history, tone selection and job control |
| `dist/paragraph.mjs`, `dist/local-model.mjs` | Paragraph editing, validation and model loading |
| `dist/engine.mjs`, `dist/revision.mjs` | Text segmentation, rule-based editing and candidate ranking |
| `dist/deep-worker.mjs` | Sentence rewriting and comparison in a web worker |
| `dist/icons.mjs`, `dist/assets/` | Icons, illustrations, fonts and font licenses |
| `rewrite.test.mjs` | Automated tests |
| `.openai/hosting.json` | Static hosting configuration for the original ChatGPT Site |

## Hosting

Serve `dist` from any HTTPS origin or path prefix; the app uses relative paths. `.github/workflows/pages.yml` deploys `dist` to GitHub Pages on every push to `main` once Pages is set to deploy from GitHub Actions. Configure access controls at the host if the deployment should remain private.

This repository starts with the three original Site commits through V3 (`a665096`). Pushing commits to GitHub does not automatically update the original ChatGPT Site. Deployments and Site access remain separate.
