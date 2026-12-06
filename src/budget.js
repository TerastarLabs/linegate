// The last component of a glob may match at any depth with **/.
export function matches(path, glob) {
  let pattern = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      i++;
      if (glob[i + 1] === '/') { i++; pattern += '(?:.*/)?'; }
      else pattern += '.*';
    } else if (c === '*') pattern += '[^/]*';
    else if (c === '?') pattern += '[^/]';
    else pattern += c.replace(/[\\^$+?.()|{}\[\]]/g, '\\$&');
  }
  return new RegExp(`^${pattern}$`).test(path);
}

function bounds(value, label) {
  const integer = n => Number.isSafeInteger(n) && n >= 0;
  if (integer(value)) return {min: 0, max: value, display: String(value)};
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !Object.keys(value).length || Object.keys(value).some(k => !['min', 'max'].includes(k)) ||
      Object.values(value).some(n => !integer(n)))
    throw new Error(`${label}: expected a nonnegative integer or a range with min and/or max`);
  const {min = 0, max = Infinity} = value;
  if (min > max) throw new Error(`${label}: min must not exceed max`);
  return {min, max, display: `${min}..${max === Infinity ? 'unlimited' : max}`};
}

function checkBudget(value, count, label, errors) {
  const {min, max, display} = bounds(value, label);
  if (count < min) errors.push(`${label} budget below minimum by ${min - count}`);
  if (count > max) errors.push(`${label} budget exceeded by ${count - max}`);
  return display;
}

export function validateConfig(config) {
  if (!config || typeof config !== 'object' || !Array.isArray(config.groups) || !config.groups.length)
    throw new Error('config must contain a nonempty groups array');
  const names = new Set();
  for (const g of config.groups) {
    if (!g || typeof g.name !== 'string' || !g.name || names.has(g.name)) throw new Error('groups require unique names');
    names.add(g.name);
    if (!Array.isArray(g.paths) || !g.paths.length || g.paths.some(p => typeof p !== 'string' || !p || p.startsWith('/') || p.split('/').includes('..')))
      throw new Error(`${g.name}: paths must be nonempty repository-relative globs`);
    if ('optional' in g && typeof g.optional !== 'boolean') throw new Error(`${g.name}: optional must be boolean`);
    if ('perFile' in g && typeof g.perFile !== 'boolean') throw new Error(`${g.name}: perFile must be boolean`);
    bounds(g.lines, `${g.name}: lines`);
    if ('mermaid' in g && g.mermaid !== null) bounds(g.mermaid, `${g.name}: mermaid`);
  }
  return config;
}

export const defaults = {groups: [
  {name: 'CLAUDE.md', paths: ['**/CLAUDE.md'], lines: 1, perFile: true, optional: true},
  {name: 'AGENTS.md', paths: ['**/AGENTS.md'], lines: 50, perFile: true, optional: true}
]};

// Count fenced Mermaid blocks including their fences, following the existing specs check.
export function countLines(text) {
  const lines = text === '' ? [] : text.split(/\r\n|\n|\r/);
  if (lines.at(-1) === '') lines.pop();
  let mermaid = 0, fence = null, depth = 0, isMermaid = false;
  for (let line of lines) {
    let d = 0, quote;
    while ((quote = /^ {0,3}>[ \t]?/.exec(line))) { line = line.slice(quote[0].length); d++; }
    if (fence && d < depth) throw new Error('unclosed fenced block at end of block quote');
    if (!fence) {
      const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
      if (m && !(m[1][0] === '`' && m[2].includes('`'))) {
        fence = m[1]; depth = d; isMermaid = m[2].trim() === 'mermaid';
      }
      if (isMermaid) mermaid++;
    } else {
      if (isMermaid) mermaid++;
      const end = new RegExp(`^ {0,3}${fence[0]}{${fence.length},}[ \\t]*$`);
      if (d === depth && end.test(line)) { fence = null; isMermaid = false; }
    }
  }
  if (fence) throw new Error('unclosed fenced block');
  return {total: lines.length, mermaid};
}

export function evaluate(config, files) {
  validateConfig(config);
  const errors = [], report = [];
  for (const g of config.groups) {
    const selected = files.filter(f => g.paths.some(p => matches(f.path, p)));
    if (!selected.length) { if (!g.optional) errors.push(`${g.name}: no files matched`); continue; }
    const buckets = g.perFile ? selected.map(f => [f]) : [selected];
    for (const bucket of buckets) {
      let total = 0, mermaid = 0;
      for (const f of bucket) {
        try {
          if (Object.hasOwn(g, 'mermaid')) { const count = countLines(f.text); total += count.total; mermaid += count.mermaid; }
          else { const lines = f.text === '' ? [] : f.text.split(/\r\n|\n|\r/); if (lines.at(-1) === '') lines.pop(); total += lines.length; }
        }
        catch (e) { errors.push(`${f.path}: ${e.message}`); }
      }
      const separate = Object.hasOwn(g, 'mermaid');
      const lines = separate ? total - mermaid : total;
      const name = g.perFile ? `${g.name} (${bucket[0].path})` : g.name;
      const lineRange = checkBudget(g.lines, lines, `${name}: line`, errors);
      const mermaidRange = separate && g.mermaid !== null
        ? checkBudget(g.mermaid, mermaid, `${name}: Mermaid`, errors) : 'unlimited';
      report.push(`${name}: ${lines}/${lineRange} lines${separate ? `; Mermaid ${mermaid}/${mermaidRange}` : ''}`);
    }
  }
  return {errors, report};
}
