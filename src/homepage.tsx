import { raw } from 'hono/html';

const install = 'https://github.com/apps/terastarlabs-linegate/installations/new';
const icon = 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><rect width="36" height="36" rx="9" fill="#c8afff"/><g stroke="#10292e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="m6 22 16-16 8 8-16 16Z M18 10l4 4m-8 0 3 3m-7 1 4 4"/></g></svg>`,
);

const star = 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="sky">
      <stop stop-color="#26efff"/>
      <stop offset=".5" stop-color="#6585a5"/>
      <stop offset="1" stop-color="#c259ff"/>
    </linearGradient>
    <linearGradient id="light" x2="0" y2="1">
      <stop stop-color="white"/>
      <stop offset=".45" stop-color="white" stop-opacity="0"/>
    </linearGradient>
    <path id="star" fill-rule="evenodd" d="M50 2 62 36H99L69 58 81 94 50 72 19 94 31 58 1 36H38ZM50 23 43 44H24L40 56 34 75 50 63 66 75 60 56 76 44H57Z"/>
  </defs>
  <use href="#star" fill="url(#sky)"/>
  <use href="#star" fill="url(#light)"/>
</svg>`,
);

const css = `
:root{font-family:Inter,ui-sans-serif,system-ui,sans-serif;color:#142c31;background:#fafbf6;line-height:1.55;--ink:#23233c;--vigil:#d2ef8f;--labelgate:#75edbd;--ownergate:#92bdff;--linegate:#c8afff;--accent:var(--linegate);--offset:var(--ownergate)}
*{box-sizing:border-box}
body,h1,h2,h3,p,pre{margin:0}
a{color:inherit;text-underline-offset:5px}
a:hover{opacity:.8}
.wrap{width:min(1120px,89%);margin:auto}
header{background:var(--ink);color:white}
nav,.row,footer,.actions{display:flex;align-items:center;gap:22px}
.family{display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.family a{gap:6px;font-size:14px;color:#c5d8d8}
.family .publisher{color:#f6fbff;font-weight:700;white-space:nowrap}
.publisher svg{width:1em;height:1em}
.family .vigil{--dot:var(--vigil)}.family .labelgate{--dot:var(--labelgate)}
.family .ownergate{--dot:var(--ownergate)}.family .linegate{--dot:var(--linegate)}
.family a:not(.publisher):before{content:"";border-radius:50%;background:var(--dot);width:8px;height:8px}
.family a[aria-current]{color:var(--dot);text-decoration:underline}
@media(width > 1150px){
  nav{display:grid;grid-template-columns:1fr auto 1fr;justify-items:start}
  nav>:last-child{justify-self:end}
}
@media(max-width:1150px){
  nav{flex-wrap:wrap;row-gap:10px}
  .family{order:3;width:100%;justify-content:space-between;gap:4px 10px}
}
@media(max-width:650px){
  .family .publisher{width:100%}
  .family a,.row a{font-size:13px}
  nav{column-gap:10px}
  footer{flex-wrap:wrap}
}
@media(max-width:390px){
  .family a{font-size:12px;gap:4px;letter-spacing:-.02em}
  .family{column-gap:4px}
  .family a:not(.publisher):before{width:6px;height:6px}
}
nav,footer{justify-content:space-between;padding:24px 0}
nav{line-height:1.5;border-bottom:1px solid #ffffff25}
nav a{display:inline-flex;align-items:center;min-height:34px;font-size:.94rem}
nav a:hover{opacity:1;text-decoration:underline}
nav a:focus-visible{outline-color:var(--accent)}
nav a,footer a{font-weight:600;text-decoration:none}
footer a{font-size:15px}
.brand img{border-radius:25%;box-shadow:-3px 3px var(--offset)}
.brand{gap:10px;font-size:23px;letter-spacing:-.045em;line-height:1.14;font-weight:750}
.hero,.split{display:grid;grid-template-columns:1.12fr 1fr;gap:7%;align-items:center;padding:86px 0 100px}
h1,h2,h3{line-height:1.08;letter-spacing:-.045em;text-wrap:balance}
h1{font-size:clamp(42px,5vw,68px)}
h2{font-size:clamp(34px,4vw,52px)}
h3{font-size:22px;margin-bottom:10px}
.intro{font-size:19px;color:#c5d8d8;margin:24px 0 32px;max-width:490px}
.button{background:var(--accent);color:var(--ink);border-radius:9px;padding:14px 20px;font-weight:750;text-decoration:none;display:inline-block}
.kicker,small,pre,code,.number{font-family:ui-monospace,monospace}
.kicker{font-size:13px;letter-spacing:.11em;font-weight:bold;text-transform:uppercase;color:#654598;margin-bottom:18px}
header .kicker{color:var(--accent)}
.stage{position:relative;isolation:isolate;padding:34px 12px;background:radial-gradient(#507074 1px,transparent 1px) center/17px 17px}
.card{color:var(--ink);position:relative;background:#fff;border-radius:17px;padding:28px;box-shadow:0 12px 35px #0003}
.card:before,.card:after{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--offset);transform:rotate(-6deg);z-index:-2}
.card:after{background:var(--accent);transform:rotate(4deg);z-index:-1}
small,.number{color:#55656b;font-size:14px}
.card h3{margin:14px 0 22px;font-size:24px}
fieldset{margin:0;border:0;padding:0;min-width:0}
legend{font-size:14px;margin-bottom:10px;padding:0}
.pill{position:relative;display:inline-flex;align-items:center;gap:8px;background:#f1f4f5;border:1px dashed #9aacb0;color:#3e535a;border-radius:25px;padding:5px 11px;font-size:14px;font-weight:650;cursor:pointer;margin:0 6px 8px 0}
.pill input{position:absolute;opacity:0;width:100%;height:100%;inset:0;margin:0;cursor:pointer}
.pill:after{content:"+"}
.pill:has(:checked){background:#ffeadb;color:#903404;border:1px solid #f1b595}
.pill:has(:checked):after{content:"×"}
.pill:has(:focus-visible),a:focus-visible{outline:3px solid #579af2;outline-offset:4px}
.result{display:flex;align-items:center;gap:12px;margin-top:18px;border-top:1px solid #e0e7e8;padding-top:20px}
.result span{font-size:14px;display:block;color:#56686b}
.result:before{content:"✓";background:#168154;color:white;font-weight:bold;border-radius:50%;width:24px;text-align:center;flex:none}
fieldset:has(input:checked) + .result:before{content:"×";background:#c3322a}
.result .blocked,fieldset:has(input:checked) + .result .clear{display:none}
fieldset:has(input:checked) + .result .blocked{display:block}
section{padding:72px 0;border-bottom:1px solid #d6dfdb}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:5%;margin-top:40px}
.number{display:inline-block;color:#523c75;background:#eee6ff;border-radius:7px;padding:5px 10px;margin-bottom:18px}
main p,li{color:#435b60}
code{font-size:.92em;overflow-wrap:anywhere}
.split{padding:72px 0;align-items:start}
.split p{margin:20px 0}
pre{background:var(--ink);color:#ceefde;padding:24px;border-radius:14px;overflow:auto;font-size:15px}
main .split>*{min-width:0}.code-toolbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:14px}
.code-copy{border:0;border-radius:6px;padding:7px 14px;background:var(--accent);color:var(--ink);cursor:pointer;font-weight:bold}
.yaml-key{color:#9acaff}.yaml-number{color:#ffcd98}.yaml-comment{color:#abc2cb}.yaml-string{color:var(--accent)}
@media(max-width:850px){.hero,.split,.steps{grid-template-columns:1fr;gap:36px}.hero,section,.split{padding:48px 0}.stage{max-width:520px;width:100%;margin:auto}.card{padding:20px}.row,.actions{gap:14px;flex-wrap:wrap}.actions{font-size:15px}.row a:first-child{display:none}.brand{font-size:20px}nav{padding:18px 0}pre{min-width:0;font-size:13px}.steps{margin-top:28px}.number{margin-bottom:10px}}
`;

const exampleYaml = `# .github/linegate.yaml
groups:
  - name: Specifications
    paths: ["specs/**/*.md"]
    lines: 2500
    mermaid: {min: 250, max: 500}`;

export const copyScript = `
const button = document.getElementById('copy-yaml');
const feedback = document.getElementById('copy-feedback');
if (navigator.clipboard?.writeText) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById('yaml-example').textContent);
      button.textContent = 'Copied!';
      feedback.textContent = 'YAML copied to clipboard.';
    } catch {
      feedback.textContent = 'Could not copy. Select the YAML above to copy it manually.';
    }
  });
}
`;

const title = 'Linegate — Keep agent docs on a budget';
const description =
  'Keep agent instructions short with line budgets for CLAUDE.md, AGENTS.md, and specs. Require the Linegate check to catch over-budget files before they merge.';

export function Homepage() {
  return (
    <>
      {raw('<!doctype html>')}
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{title}</title>
          <meta name="description" content={description} />
          <meta property="og:type" content="website" />
          <meta property="og:site_name" content="Linegate by Terastar Labs" />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta property="og:url" content="https://linegate.terastar.net/" />
          <meta property="og:image" content="https://linegate.terastar.net/social.png" />
          <meta property="og:image:width" content="1200" />
          <meta property="og:image:height" content="630" />
          <meta property="og:image:alt" content="Linegate: a pull request that takes AGENTS.md to 56 lines, 6 over its 50-line budget" />
          <meta name="twitter:card" content="summary_large_image" />
          <link rel="canonical" href="https://linegate.terastar.net/" />
          <link rel="icon" type="image/svg+xml" href={icon} />
          <style>{raw(css)}</style>
          <script src="/copy.js" defer></script>
        </head>
        <body>
          <header>
            <div class="wrap">
              <nav>
                <a class="brand" href="/">
                  <img src={icon} width="34" height="34" alt="" />
                  Linegate
                </a>
                <div class="family">
                  <a class="publisher" href="https://terastar.net/">
                    <img src={star} width="24" height="24" alt="" />Terastar Labs
                    <svg aria-hidden="true" viewBox="0 0 14 14" fill="none" stroke="currentColor">
                      <path d="M1 13 13 1M9 1.25 13 1l-.25 4" />
                    </svg>
                  </a>
                  <a class="vigil" href="https://focusvigil.com/">Vigil</a>
                  <a class="labelgate" href="https://labelgate.terastar.net/">Labelgate</a>
                  <a class="ownergate" href="https://ownergate.terastar.net/">Ownergate</a>
                  <a class="linegate" href="https://linegate.terastar.net/" aria-current="page">Linegate</a>
                </div>
                <div class="row">
                  <a href="#setup">Setup</a>
                  <a href="#config">Configuration</a>
                </div>
              </nav>
              <div class="hero">
                <div>
                  <div class="kicker">GitHub app · Line budgets</div>
                  <h1>Keep agent docs on a budget.</h1>
                  <p class="intro">
                    Keep instructions short across every directory. Linegate checks agent docs, specs and
                    diagrams on pull requests and flags files that need a trim.
                  </p>
                  <div class="actions">
                    <a class="button" href={install}>
                      Install on GitHub ↗
                    </a>
                    <a href="#setup">How it works</a>
                  </div>
                </div>
                <div class="stage">
                  <div class="card">
                    <small>Example pull request · #42</small>
                    <h3>Update AGENTS.md</h3>
                    <fieldset style="margin-top:16px">
                      <legend>Start with 44 lines and a 50-line limit.</legend>
                      <label class="pill">
                        <input type="checkbox" checked /> Add 12 lines
                      </label>
                    </fieldset>
                    <div class="result" role="status">
                      <div>
                        <strong>Line budget</strong>
                        <span class="blocked">56 / 50 lines · Trim 6 lines to pass</span>
                        <span class="clear">44 / 50 lines · 6 lines available</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </header>
          <main class="wrap">
            <section id="setup">
              <div class="kicker">Setup</div>
              <h2>Catch long docs before merge</h2>
              <div class="steps">
                <div>
                  <span class="number">01</span>
                  <h3>Choose repositories</h3>
                  <p>
                    Install Linegate on GitHub. The defaults apply immediately, without a workflow file or
                    repository secrets.
                  </p>
                </div>
                <div>
                  <span class="number">02</span>
                  <h3>Open a pull request</h3>
                  <p>
                    Linegate checks the files at the PR head commit. Look for <b>Line budget</b> in the checks
                    summary to see the first error.
                  </p>
                </div>
                <div>
                  <span class="number">03</span>
                  <h3>Require the status</h3>
                  <p>
                    Select <b>Line budget</b> from <b>TerastarLabs Linegate</b> in your branch rules to
                    prevent over-budget changes from merging.
                  </p>
                </div>
              </div>
            </section>
            <section class="split">
              <div>
                <div class="kicker">Defaults</div>
                <h2>One place for instructions</h2>
              </div>
              <div>
                <h3>50 lines per AGENTS.md</h3>
                <p>Each directory gets its own allowance. Blank lines count. Missing files are fine.</p>
                <h3>1 line per CLAUDE.md</h3>
                <p>
                  Use that line for <code>@AGENTS.md</code> to share instructions across tools.
                </p>
              </div>
            </section>
            <section class="split" id="config">
              <div>
                <div class="kicker">Configuration</div>
                <h2>Give specs a shared budget</h2>
                <p>
                  This example allows 2,500 lines of prose across all specs, plus 250–500 lines of Mermaid
                  diagrams.
                </p>
                <p>
                  A configuration file replaces the defaults. Include your agent docs as separate groups to
                  keep their limits.
                </p>
                <a href="https://github.com/TerastarLabs/linegate#configuration">Configure budgets ↗</a>
              </div>
              <div>
                <div class="code-example">
                  <div class="code-toolbar">
                    <span>YAML · .github/linegate.yaml</span>
                    <button
                      class="code-copy"
                      id="copy-yaml"
                      type="button"
                      aria-label="Copy YAML configuration"
                      hidden
                    >
                      Copy
                    </button>
                  </div>
                  <pre>
                    <code id="yaml-example" class="language-yaml">
                      {exampleYaml.split(/(#[^\n]*|"[^"\n]*"|\b\d+\b|\b[A-Za-z]+(?=:))/g).map((token) => {
                        const kind = token.startsWith('#')
                          ? 'comment'
                          : token.startsWith('"')
                            ? 'string'
                            : /^\d+$/.test(token)
                              ? 'number'
                              : /^[A-Za-z]+$/.test(token)
                                ? 'key'
                                : null;
                        return kind ? <span class={`yaml-${kind}`}>{token}</span> : token;
                      })}
                    </code>
                  </pre>
                </div>
                <p class="copy-feedback" id="copy-feedback" role="status" aria-live="polite"></p>
              </div>
            </section>
          </main>
          <div class="wrap">
            <footer>
              <strong>Linegate by Terastar Labs</strong>
              <a href="https://github.com/TerastarLabs/linegate">Source {'&'} docs</a>
              <a href="https://terastar.net/linegate/privacy">Privacy</a>
              <a class="button" href={install}>
                Install on GitHub ↗
              </a>
            </footer>
          </div>
        </body>
      </html>
    </>
  );
}
