import { raw } from 'hono/html';

const css = `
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
    section { border-top: 1px solid #334055; padding-top: 24px; margin-top: 32px; }
    h2 { font-size: 1.4rem; margin: 0 0 16px; }
    code { background: #202d40; border-radius: 4px; padding: 2px 5px; font-size: .95em; overflow-wrap: anywhere; }
    p, li { color: #bfccdf; }
    pre { background: #182334; border: 1px solid #334055; border-radius: 12px; padding: 20px; overflow-x: auto; line-height: 1.5; }
    pre code { background: none; padding: 0; overflow-wrap: normal; }
    footer { margin-top: 48px; color: #9cb0cf; }
    a:focus-visible { outline: 3px solid #fff; outline-offset: 5px; }
    @media (max-width: 540px) { header { margin-bottom: 48px; align-items: start; } main { padding-top: 28px; } }
`;

export function Homepage() {
  return (
    <>
      {raw('<!doctype html>')}
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>Linegate — Keep agent docs on a budget</title>
          <meta name="description" content="Keep agent instructions short with line budgets for CLAUDE.md, AGENTS.md, and specs. Require the Linegate check to catch over-budget files before they merge." />
          <style>{css}</style>
        </head>
        <body>
          <main>
            <header>
              <a class="brand" href="/">TerastarLabs Linegate</a>
              <a href="https://github.com/TerastarLabs/linegate">Source {'&'} docs</a>
            </header>
            <div class="eyebrow">A GitHub App for agent docs</div>
            <h1>Keep agent docs on a budget.</h1>
            <p class="intro">Agents keep adding instructions. Linegate sets a line budget for your docs. Require its check, and over-budget files need trimming before they merge.</p>
            <div class="actions">
              <a class="button" href="https://github.com/apps/terastarlabs-linegate/installations/new">Install on GitHub</a>
              <a href="https://github.com/TerastarLabs/linegate#deploy-and-install">Read the setup guide</a>
            </div>
            <section>
              <h2>Less context. More focus.</h2>
              <p>Start with 50 lines per <code>AGENTS.md</code>. Each <code>CLAUDE.md</code> gets one line so it contains just <code>@AGENTS.md</code>, keeping instructions in one place. Set your own budgets for instructions, specs, and diagrams.</p>
            </section>
            <section>
              <h2>A spec budget, based on Hermes Converse.</h2>
              <p>One shared 2,500-line budget across all specs, plus 250–500 lines of Mermaid diagrams.</p>
              <pre><code>{`# .github/linegate.yaml
groups:
  - name: Specifications
    paths: ["specs/**/*.md"]
    lines: 2500
    mermaid: {min: 250, max: 500}`}</code></pre>
            </section>
            <footer>No workflow files or repository secrets needed. <a href="https://github.com/TerastarLabs/linegate#configuration">Configure budgets</a> · <a href="https://github.com/TerastarLabs/linegate">Open source</a></footer>
          </main>
        </body>
      </html>
    </>
  );
}
