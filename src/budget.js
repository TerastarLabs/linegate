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

export const isSoftBudget = value => value !== null && typeof value === 'object' && ('soft' in value || 'hard' in value);

function bounds(value, label) {
  const integer = n => Number.isSafeInteger(n) && n >= 0;
  if (isSoftBudget(value)) {
    if (Object.keys(value).some(k => !['soft', 'hard'].includes(k)) || !integer(value.soft) || !integer(value.hard) || value.soft > value.hard)
      throw new Error(`${label}: soft and hard must be nonnegative integers with soft <= hard`);
    return {soft: value.soft, hard: value.hard, display: `soft ${value.soft}, hard ${value.hard}`};
  }
  if (integer(value)) return {min: 0, max: value, display: String(value)};
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !Object.keys(value).length || Object.keys(value).some(k => !['min', 'max'].includes(k)) ||
      Object.values(value).some(n => !integer(n)))
    throw new Error(`${label}: expected a nonnegative integer or a range with min and/or max`);
  const {min = 0, max = Infinity} = value;
  if (min > max) throw new Error(`${label}: min must not exceed max`);
  return {min, max, display: `${min}..${max === Infinity ? 'unlimited' : max}`};
}

function checkBudget(value, count, label, errors, baseline, touched) {
  const limit = bounds(value, label);
  if (isSoftBudget(value)) {
    if (!touched) return `${limit.display}; unchanged`;
    if (baseline === undefined) throw new Error(`${label}: soft/hard budgets require a base comparison`);
    if (count > limit.hard) errors.push(`${label} budget exceeds hard limit ${limit.hard} by ${count - limit.hard}`);
    else if (count > limit.soft && count > baseline)
      errors.push(`${label} grew from ${baseline} to ${count}; reduce to soft limit ${limit.soft}`);
  } else {
    if (count < limit.min) errors.push(`${label} budget below minimum by ${limit.min - count}`);
    if (count > limit.max) errors.push(`${label} budget exceeded by ${count - limit.max}`);
  }
  return limit.display;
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

function countBucket(bucket, separate) {
  let total = 0, mermaid = 0;
  for (const f of bucket) {
    try {
      if (separate) { const count = countLines(f.text); total += count.total; mermaid += count.mermaid; }
      else { const lines = f.text === '' ? [] : f.text.split(/\r\n|\n|\r/); if (lines.at(-1) === '') lines.pop(); total += lines.length; }
    } catch (e) { throw new Error(`${f.path}: ${e.message}`); }
  }
  return {lines: separate ? total - mermaid : total, mermaid};
}

export function evaluate(config, files, baseFiles) {
  validateConfig(config);
  const errors = [], report = [];
  for (const g of config.groups) {
    const select = list => list.filter(f => g.paths.some(p => matches(f.path, p)));
    const selected = select(files);
    const base = baseFiles === undefined ? undefined : select(baseFiles);
    const soft = isSoftBudget(g.lines) || isSoftBudget(g.mermaid);
    if (soft && base === undefined) throw new Error(`${g.name}: soft/hard budgets require a base comparison`);
    // Compare paths and contents, including additions, deletions and renames.
    const touched = base === undefined || selected.length !== base.length ||
      selected.some(f => !base.some(b => b.path === f.path && b.text === f.text));
    const onlySoft = isSoftBudget(g.lines) && (g.mermaid == null || isSoftBudget(g.mermaid));
    if (!touched && onlySoft) { report.push(`${g.name}: unchanged; soft/hard budgets skipped`); continue; }
    if (!selected.length) { if (!g.optional) errors.push(`${g.name}: no files matched`); continue; }
    const buckets = g.perFile ? selected.map(f => [f]) : [selected];
    for (const bucket of buckets) {
      const name = g.perFile ? `${g.name} (${bucket[0].path})` : g.name;
      const baseline = base === undefined ? undefined : g.perFile ? base.filter(f => f.path === bucket[0].path) : base;
      const changed = g.perFile ? !baseline || baseline.length !== 1 || baseline[0].text !== bucket[0].text : touched;
      if (!changed && onlySoft) { report.push(`${name}: unchanged; soft/hard budgets skipped`); continue; }
      const separate = Object.hasOwn(g, 'mermaid');
      try {
        const counts = countBucket(bucket, separate);
        const needsBaseline = (isSoftBudget(g.lines) && counts.lines > g.lines.soft && counts.lines <= g.lines.hard) ||
          (isSoftBudget(g.mermaid) && counts.mermaid > g.mermaid.soft && counts.mermaid <= g.mermaid.hard);
        const before = baseline && changed && needsBaseline ? countBucket(baseline, separate) : undefined;
        const lineRange = checkBudget(g.lines, counts.lines, `${name}: line`, errors, before?.lines ?? (baseline ? 0 : undefined), changed);
        const mermaidRange = separate && g.mermaid !== null
          ? checkBudget(g.mermaid, counts.mermaid, `${name}: Mermaid`, errors, before?.mermaid ?? (baseline ? 0 : undefined), changed) : 'unlimited';
        report.push(`${name}: ${counts.lines}/${lineRange} lines${separate ? `; Mermaid ${counts.mermaid}/${mermaidRange}` : ''}`);
      } catch (e) { errors.push(e.message); }
    }
  }
  return {errors, report};
}
