export const homepage = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Linegate — Keep agent docs on a budget</title>
  <meta name="description" content="Set line budgets for agent instructions and specs. Linegate checks every pull request, with YAML configuration and separate Mermaid budgets.">
  <style>
    :root { color-scheme: dark; font-family: system-ui, sans-serif; color: #edf2fb; background: #101722; }
    * { box-sizing: border-box; }
    body { margin: 0; line-height: 1.65; }
    main { max-width: 900px; margin: auto; padding: 48px 24px 64px; }
    header { display: flex; justify-content: space-between; gap: 24px; align-items: center; margin-bottom: 72px; }
    a { color: #a5c7ff; text-underline-offset: 4px; }
    .brand { font-weight: 700; color: #edf2fb; text-decoration: none; }
    .eyebrow { color: #9cb0cf; font-size: 1rem; margin-bottom: 16px; }
    h1 { font-size: clamp(2.3rem, 6vw, 4rem); line-height: 1.12; letter-spacing: -.04em; max-width: 780px; margin: 0 0 24px; }
    .intro { font-size: 1.2rem; color: #bfccdf; max-width: 660px; }
    .actions { display: flex; flex-wrap: wrap; gap: 24px; align-items: center; margin: 32px 0 60px; }
    .button { background: #a5c7ff; color: #101722; border-radius: 8px; padding: 12px 20px; text-decoration: none; font-weight: 700; }
    .installed { border: 1px solid #557caf; border-radius: 12px; background: #17273b; padding: 24px; margin-bottom: 48px; }
    .installed p:last-child { margin-bottom: 0; }
    section { border-top: 1px solid #334055; padding-top: 24px; margin-top: 32px; }
    h2 { font-size: 1.4rem; margin: 0 0 16px; }
    li { margin-bottom: 10px; }
    code { background: #202d40; border-radius: 4px; padding: 2px 5px; font-size: .95em; overflow-wrap: anywhere; }
    p, li { color: #bfccdf; }
    footer { margin-top: 48px; color: #9cb0cf; }
    a:focus-visible { outline: 3px solid #fff; outline-offset: 5px; }
    @media (max-width: 540px) { header { margin-bottom: 48px; align-items: start; } main { padding-top: 28px; } }
    pre { background: #182334; border: 1px solid #334055; border-radius: 12px; padding: 24px; overflow-x: auto; line-height: 1.5; }
    pre code { background: none; padding: 0; overflow-wrap: normal; }
  </style>
</head>
<body><main>
  <header><a class="brand" href="/">TerastarLabs Linegate</a><a href="https://github.com/TerastarLabs/linegate">Source &amp; docs</a></header>
  <div class="eyebrow">Line budgets for agent instructions and specs</div>
  <h1>Keep agent docs on a budget.</h1>
  <p class="intro">Instructions grow. Specs sprawl. Linegate gives your team a shared limit and checks every pull request, so the next addition starts with a decision about what deserves the space.</p>
  <div class="actions"><a class="button" href="https://github.com/apps/terastarlabs-linegate/installations/new">Install on GitHub</a><a href="https://github.com/TerastarLabs/linegate#deploy-and-install">Setup guide</a></div>
  <section>
    <h2>Small instructions. Room for diagrams.</h2>
    <p>Start with one line for <code>CLAUDE.md</code> and 50 for each <code>AGENTS.md</code>. Add a YAML config to set budgets for your own files, share a budget across a directory, or give Mermaid diagrams their own allowance.</p>
    <pre><code># .github/linegate.yaml
groups:
  - name: Agent instructions
    paths: ["**/AGENTS.md"]
    lines: 50
    perFile: true

  - name: Specifications
    paths: ["specs/**/*.md"]
    lines: {min: 500, max: 2500}
    mermaid: {max: 500}</code></pre>
    <p>A number sets a ceiling. A range sets a floor and a ceiling. Each group can cover one file or a whole collection. Your config replaces the built-in defaults.</p>
  </section>
  <section>
    <h2>Catch the extra lines before they merge.</h2>
    <p>Linegate reads the files in a pull request and posts a <code>Line budget</code> status. When a budget fails, the status names the first problem. Make it a required check to keep additions within the limits your team chose.</p>
    <p>Budgets are part of the review, too: a pull request can propose changes to its YAML config alongside the docs.</p>
  </section>
  <section>
    <h2>Built for your repository.</h2>
    <p>Choose files with path patterns. Count them together or give each file its own budget. Set minimums where coverage matters and maximums where brevity matters.</p>
    <p>Linegate runs as a GitHub App on Cloudflare Workers. It reads repository contents and writes commit statuses. It never runs pull request code.</p>
  </section>
  <footer><a href="https://github.com/TerastarLabs/linegate">Open source from TerastarLabs.</a> Also see <a href="https://ownergate.terastar.net/">OwnerGate</a> for code owner approval.</footer>
</main></body>
</html>`;
