# System design, animated

One production problem per page: watch it break, fix it, see what the fix costs.

Language independent: ideas and pseudocode, no framework code.

The front page is a gallery per category, rendered from `topics.js`. Trade-off pages in `tradeoffs/` compare two or three options.

## Run locally

```
python -m http.server 8765
```

Open http://localhost:8765. There is no build step.

## License

Code and text: MIT, copyright (c) 2026 Qunfong. See `LICENSE`.

## Fonts

Inter and JetBrains Mono keep their own license: SIL Open Font License 1.1. Copyright and license are embedded in each file.
