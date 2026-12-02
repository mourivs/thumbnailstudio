# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: editor-regressions.spec.ts >> loadBrief completa cena e opções antigas sem regravar o original
- Location: tests\editor-regressions.spec.ts:247:1

# Error details

```
Error: page.evaluate: TypeError: Cannot read properties of undefined (reading 'replace')
    at clean (http://127.0.0.1:5184/src/lib/scene.ts:73:24)
    at sceneParts (http://127.0.0.1:5184/src/lib/scene.ts:80:11)
    at eval (eval at evaluate (:311:30), <anonymous>:38:19)
    at async <anonymous>:337:30
```

# Page snapshot

```yaml
- generic [ref=e2]:
  - status [ref=e3]: Salvando…
  - button "Salvar" [ref=e4] [cursor=pointer]
```