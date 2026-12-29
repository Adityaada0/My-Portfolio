// Render public data only. GitHub titles always enter the page as text.
(() => {
  const root = document.getElementById('github-work');
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  function link(url, cls, text) {
    const a = node('a', cls, text);
    if (new URL(url).origin !== 'https://github.com') throw Error('Invalid GitHub link');
    a.href = url;
    return a;
  }
  function logo(item) {
    const el = node('span','repo-logo',item.label[0]);
    el.setAttribute('aria-hidden','true');
    const img = node('img');
    img.alt = '';
    img.addEventListener('load', () => el.replaceChildren(img));
    img.src = item.repo === 'mertkayacs/xdfdet'
      ? 'images/xdfdet-owner.jpg'
      : 'https://github.com/' + encodeURIComponent(item.repo.split('/')[0]) + '.png?size=80';
    return el;
  }
  function contribution(item) {
    const a = link(item.url, 'contribution');
    const title = item.text.charAt(0).toUpperCase() + item.text.slice(1);
    a.append(node('span','',title), node('b','', '#' + item.number + ' ↗'));
    return a;
  }
  function group(items) {
    const first = items[0], card = node('div','repo-card');
    const head = node('div','repo-head');
    const name = link('https://github.com/' + first.repo,'repo-name',first.label);
    const count = items.length + ' merged';
    head.append(logo(first),name,node('small','merged-pill',count));
    const list = node('div','repo-links');
    if (items.length > 1) card.classList.add('repo-multiple');
    for (const item of items) list.append(contribution(item));
    card.append(head,list);
    return card;
  }
  function render(data) {
    if (data.user !== 'Adityaada0' || !data.merged.length) throw Error('Invalid snapshot');
    const {merged,projects,limit} = data;
    const active = data.active.filter(item => item.status === 'Open PR');
    const groups = new Map();
    const score = i => (i.highlight ? 10 : 0) + (['fix','feat','perf'].includes(i.kind) ? 3 : 0)
      + Math.min(2,Math.log10(1+i.stars)/2) + Date.parse(i.date)/31536000000;
    for (const item of [...merged].sort((a,b)=>score(b)-score(a))) {
      if (!groups.has(item.repo)) groups.set(item.repo,[]);
      groups.get(item.repo).push(item);
    }
    const stats = node('div','gh-stats');
    const totals = [[merged.length,'Merged PRs'],[groups.size,'Repositories']];
    if (active.length) totals.push([active.length,'In progress']);
    for (const [n,label] of totals) {
      const stat = node('div');
      stat.append(node('strong','',n),node('span','',label));
      stats.append(stat);
    }
    const grid = node('div','repo-grid');
    const ordered = [...groups.values()].sort((a,b)=>b[0].date.localeCompare(a[0].date));
    const shortlist = new Set([...groups.keys()].slice(0,limit));
    ordered.filter(items=>shortlist.has(items[0].repo)).forEach(items=>grid.append(group(items)));
    const content = document.createDocumentFragment();
    content.append(stats,grid);
    if (groups.size > limit) {
      const more = node('details','all-repos');
      const rest = node('div','repo-grid');
      ordered.filter(items=>!shortlist.has(items[0].repo)).forEach(items=>rest.append(group(items)));
      more.append(node('summary','','View all ' + groups.size + ' repositories'),rest);
      content.append(more);
    }
    if (active.length) {
      content.append(node('h3','pending-heading','In progress'));
      for (const item of active.sort((a,b)=>b.date.localeCompare(a.date))) {
        const row = link(item.url,'pending-row');
        row.append(logo(item),node('strong','',item.label),node('span','',item.text),
          node('small','',item.status + ' · #' + item.number + ' ↗'));
        content.append(row);
      }
    }
    root.replaceChildren(content);
    document.querySelector('.float.source b').textContent = merged.length + ' merged PRs';
    document.querySelector('#journey-github').textContent =
      merged.length + ' merged pull requests across ' + groups.size + ' external repositories.';
    for (const [id,repo] of Object.entries(projects)) {
      const card = document.getElementById(id);
      if (!card || card.tagName !== 'ARTICLE') continue;
      const meta = link(repo.url,'gh-project', [repo.language, '★ ' + repo.stars,
        repo.forks + (repo.forks === 1 ? ' fork' : ' forks'), 'GitHub ↗'].filter(Boolean).join('   ·   '));
      meta.title = repo.description || repo.name;
      card.querySelector('.gh-project')?.remove();
      card.append(meta);
    }
  }
  async function start() {
    const snapshot = JSON.parse(document.getElementById('github-snapshot').textContent);
    render(snapshot);
    // Only the deployed site reads the scheduled branch. Previews use the local snapshot.
    if (location.protocol !== 'file:') {
      try {
        const endpoint = location.hostname === 'adityaada0.github.io'
          ? 'https://raw.githubusercontent.com/Adityaada0/My-Portfolio/github-data/github.json'
          : 'data/github.json';
        const res = await fetch(endpoint, {signal: AbortSignal.timeout(3500)});
        if (res.ok) {
          const latest = await res.json();
          if (JSON.stringify(latest) !== JSON.stringify(snapshot)) render(latest);
        }
      } catch { /* Fall back to the bundled copy. */ }
    }
  }
  start().catch(console.warn);
})();
