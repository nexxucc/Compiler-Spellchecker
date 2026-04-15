document.addEventListener('DOMContentLoaded', () => {
  const textInput = document.getElementById('textInput');
  const charCount = document.getElementById('charCount');
  const compileBtn = document.getElementById('compileBtn');
  const clearBtn = document.getElementById('clearBtn');
  const fileInput = document.getElementById('fileInput');
  const uploadZone = document.getElementById('uploadZone');
  const loadingOverlay = document.getElementById('loadingOverlay');
  const loadingPhase = document.getElementById('loadingPhase');
  const resultsSection = document.getElementById('resultsSection');
  const annotatedOutput = document.getElementById('annotatedOutput');
  const outputPlaceholder = document.getElementById('outputPlaceholder');
  const correctedOutput = document.getElementById('correctedOutput');
  const correctedPlaceholder = document.getElementById('correctedPlaceholder');
  const correctedContent = document.getElementById('correctedContent');
  const diffOutput = document.getElementById('diffOutput');
  const diffPlaceholder = document.getElementById('diffPlaceholder');
  const copyBtn = document.getElementById('copyBtn');
  const statsGrid = document.getElementById('statsGrid');
  const scoreContainer = document.getElementById('scoreContainer');
  const errorList = document.getElementById('errorList');
  const tokenTableBody = document.getElementById('tokenTableBody');
  const inputBadge = document.getElementById('inputBadge');
  const outputBadge = document.getElementById('outputBadge');
  const timeBadge = document.getElementById('timeBadge');
  const errorCountBadge = document.getElementById('errorCountBadge');
  const tokenCountBadge = document.getElementById('tokenCountBadge');

  const samples = {
    spelling: `Ths is a smple tst sentance with sevral mispelled wrds.
The studnt recieved an excelent grde on hte assigment.
Programing is a intresting feild that requirs dedicaton.
Artifical inteligence is changng teh wrld rapidley.`,
    grammar: `the quick brown fox jumps over the lazy dog
he are going to the store tomorrow.
I has been working on this project for weeks.
She seen the the movie last night with a friend.
We was happy to recieve your letter yesterday.
Its a beautiful day outside and your going to love it.`,
    mixed: `teh studnt dont recieve there assignmnet on tyme.
she have wrote a intresting esay about teh enviroment.
i is very exited to lern about programing and artifical inteligence.
the the commitee has recomended sevral improvments to the curriculm.
Writting good grammer and speling is esential for succesful comunicaton.`,
    clean: `The quick brown fox jumps over the lazy dog.
Programming is a fascinating field that combines creativity with logic.
Artificial intelligence continues to transform the modern world.
Students who practice writing regularly tend to improve their communication skills.`
  };

  textInput.addEventListener('input', updateCharCount);
  compileBtn.addEventListener('click', () => compileText());
  clearBtn.addEventListener('click', () => { textInput.value = ''; updateCharCount(); resetUI(); });
  textInput.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); compileText(); } });
  fileInput.addEventListener('change', (e) => { if (e.target.files[0]) processFile(e.target.files[0]); });

  uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
  uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
  uploadZone.addEventListener('drop', (e) => { e.preventDefault(); uploadZone.classList.remove('drag-over'); if (e.dataTransfer.files[0]) processFile(e.dataTransfer.files[0]); });

  document.querySelectorAll('.sample-btn').forEach(btn => {
    btn.addEventListener('click', () => { const k = btn.dataset.sample; if (samples[k]) { textInput.value = samples[k]; updateCharCount(); } });
  });

  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
    });
  });

  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(correctedOutput.textContent).then(() => {
      copyBtn.textContent = 'Copied'; setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
    });
  });

  function updateCharCount() {
    const t = textInput.value;
    const w = t.trim() ? t.trim().split(/\s+/).length : 0;
    charCount.textContent = `${t.length} chars, ${w} words`;
  }

  function resetUI() {
    resultsSection.style.display = 'none';
    outputPlaceholder.style.display = 'flex';
    annotatedOutput.style.display = 'none';
    correctedPlaceholder.style.display = 'flex';
    correctedContent.style.display = 'none';
    diffPlaceholder.style.display = 'flex';
    diffOutput.style.display = 'none';
    inputBadge.textContent = 'Ready';
    outputBadge.textContent = '';
    resetPipeline();
  }

  function resetPipeline() {
    document.querySelectorAll('.pipeline-stage').forEach(s => s.classList.remove('active', 'completed'));
    document.querySelectorAll('.pipeline-arrow').forEach(a => a.classList.remove('active'));
    document.querySelectorAll('[id^="stage-"][id$="-time"]').forEach(el => { el.textContent = ''; });
  }

  async function compileText() {
    const text = textInput.value.trim();
    if (!text) return;
    showLoading();
    inputBadge.textContent = '...';
    animatePipeline();
    try {
      const res = await fetch('/api/compile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      renderResults(result);
    } catch (err) {
      inputBadge.textContent = 'Error';
      outputBadge.textContent = 'Failed';
    } finally { hideLoading(); }
  }

  async function processFile(file) {
    showLoading();
    inputBadge.textContent = '...';
    animatePipeline();
    const fd = new FormData(); fd.append('file', file);
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      textInput.value = result.sourceText;
      updateCharCount();
      renderResults(result);
    } catch (err) { inputBadge.textContent = 'Error'; }
    finally { hideLoading(); fileInput.value = ''; }
  }

  function renderResults(result) {
    const n = result.errors.length;
    inputBadge.textContent = n === 0 ? 'OK' : `${n} issue${n !== 1 ? 's' : ''}`;
    outputBadge.textContent = n === 0 ? 'OK' : `${n}`;
    completePipeline(result);
    renderAnnotated(result);
    renderCorrected(result);
    renderDiff(result);
    renderStats(result.statistics);
    renderScore(result.statistics.overallScore);
    renderErrors(result.errors);
    renderTokens(result.tokens);
    resultsSection.style.display = 'block';
    timeBadge.textContent = `${result.statistics.totalTime}ms`;
    setTimeout(() => resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
  }

  function renderAnnotated(result) {
    const src = result.sourceText;
    const errMap = new Map();
    for (const e of result.errors) { if (e.position !== undefined) errMap.set(e.position, e); }
    let html = '', i = 0;
    while (i < src.length) {
      const e = errMap.get(i);
      if (e && e.word) {
        const cls = e.severity === 'warning' ? 'word-warning' : 'word-error';
        const tip = e.message + (e.suggestions && e.suggestions.length ? ' → ' + e.suggestions.join(', ') : '');
        html += `<span class="${cls}" title="${esc(tip)}">${esc(e.word)}</span>`;
        i += e.word.length;
      } else {
        const c = src[i];
        html += c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : c;
        i++;
      }
    }
    outputPlaceholder.style.display = 'none';
    annotatedOutput.style.display = 'block';
    annotatedOutput.innerHTML = html;
  }

  function renderCorrected(result) {
    correctedPlaceholder.style.display = 'none';
    correctedContent.style.display = 'block';
    correctedOutput.textContent = result.correctedText;
  }

  function renderDiff(result) {
    const o = result.sourceText, c = result.correctedText;
    if (o === c) { diffPlaceholder.style.display = 'flex'; diffOutput.style.display = 'none'; return; }
    const ow = o.split(/(\s+)/), cw = c.split(/(\s+)/);
    let html = '';
    for (let i = 0; i < Math.max(ow.length, cw.length); i++) {
      const a = ow[i] || '', b = cw[i] || '';
      if (a === b) { html += esc(a); }
      else {
        if (a.trim()) html += `<span style="color:var(--red);text-decoration:line-through;opacity:0.6;">${esc(a)}</span>`;
        if (b.trim()) html += `<span class="word-corrected">${esc(b)}</span>`;
        else if (!a.trim() && !b.trim()) html += esc(b || a);
      }
    }
    diffPlaceholder.style.display = 'none';
    diffOutput.style.display = 'block';
    diffOutput.innerHTML = html;
  }

  function renderStats(s) {
    statsGrid.innerHTML = `
      <div class="stat-card"><div class="stat-value">${s.wordCount}</div><div class="stat-label">Words</div></div>
      <div class="stat-card"><div class="stat-value">${s.tokenCount}</div><div class="stat-label">Tokens</div></div>
      <div class="stat-card"><div class="stat-value">${s.lineCount}</div><div class="stat-label">Lines</div></div>
      <div class="stat-card"><div class="stat-value red">${s.spellingErrors}</div><div class="stat-label">Spelling</div></div>
      <div class="stat-card"><div class="stat-value orange">${s.grammarIssues}</div><div class="stat-label">Grammar</div></div>
      <div class="stat-card"><div class="stat-value green">${s.accuracy}%</div><div class="stat-label">Accuracy</div></div>`;
  }

  function renderScore(score) {
    const n = parseFloat(score), circ = 2 * Math.PI * 46;
    const off = circ - (n / 100) * circ;
    const col = n >= 90 ? '#1a1a1a' : n >= 70 ? '#6b6b6b' : n >= 50 ? '#b87a00' : '#c0392b';
    scoreContainer.innerHTML = `
      <div class="score-ring">
        <svg viewBox="0 0 100 100">
          <circle class="ring-bg" cx="50" cy="50" r="46"/>
          <circle class="ring-fill" cx="50" cy="50" r="46" stroke="${col}" stroke-dasharray="${circ}" stroke-dashoffset="${circ}" style="transition:stroke-dashoffset 1s ease 0.2s;"/>
        </svg>
        <div class="score-text">
          <div class="score-number" style="color:${col}">${score}</div>
          <div class="score-label">Score</div>
        </div>
      </div>`;
    requestAnimationFrame(() => { requestAnimationFrame(() => { const r = scoreContainer.querySelector('.ring-fill'); if (r) r.style.strokeDashoffset = off; }); });
  }

  function renderErrors(errors) {
    if (!errors.length) { errorList.innerHTML = '<div class="empty-state"><div class="empty-state-text">No issues</div></div>'; errorCountBadge.textContent = '0'; return; }
    errorCountBadge.textContent = errors.length;
    errorList.innerHTML = errors.map(e => {
      const sug = e.suggestions && e.suggestions.length ? `<div class="error-suggestions">${e.suggestions.map(s => `<span class="suggestion-chip">${esc(s)}</span>`).join('')}</div>` : '';
      return `<div class="error-item"><div class="error-severity ${e.severity || 'error'}"></div><div class="error-details"><div class="error-message">${esc(e.message)}</div><div class="error-location">${e.line}:${e.column}</div>${sug}</div></div>`;
    }).join('');
  }

  function renderTokens(tokens) {
    if (!tokens || !tokens.length) { tokenTableBody.innerHTML = ''; tokenCountBadge.textContent = '0'; return; }
    tokenCountBadge.textContent = tokens.length;
    const show = tokens.slice(0, 500);
    tokenTableBody.innerHTML = show.map((t, i) => `<tr><td>${i + 1}</td><td><span class="token-type-badge">${t.type}</span></td><td>${esc(t.value.length > 25 ? t.value.slice(0, 25) + '...' : t.value)}</td><td>${t.line}:${t.column}</td></tr>`).join('');
  }

  function animatePipeline() {
    resetPipeline();
    const stages = ['stage-input', 'stage-lexer', 'stage-spell', 'stage-grammar', 'stage-output'];
    const arrows = ['arrow-1', 'arrow-2', 'arrow-3', 'arrow-4'];
    stages.forEach((id, i) => {
      setTimeout(() => {
        document.getElementById(id).classList.add('active');
        if (i > 0) { document.getElementById(stages[i - 1]).classList.remove('active'); document.getElementById(stages[i - 1]).classList.add('completed'); document.getElementById(arrows[i - 1]).classList.add('active'); }
        loadingPhase.textContent = ['Reading', 'Lexing', 'Spelling', 'Grammar', 'Done'][i];
      }, i * 300);
    });
  }

  function completePipeline(result) {
    document.querySelectorAll('.pipeline-stage').forEach(s => { s.classList.remove('active'); s.classList.add('completed'); });
    document.querySelectorAll('.pipeline-arrow').forEach(a => a.classList.add('active'));
    if (result.phases) {
      result.phases.forEach(p => {
        const m = { 'Lexical Analysis': 'stage-lexer-time', 'Spelling Validation': 'stage-spell-time', 'Grammar Analysis': 'stage-grammar-time' };
        const el = document.getElementById(m[p.name]); if (el) el.textContent = p.duration + 'ms';
      });
      document.getElementById('stage-output-time').textContent = result.statistics.totalTime + 'ms';
    }
  }

  function showLoading() { loadingOverlay.classList.add('active'); compileBtn.disabled = true; }
  function hideLoading() { loadingOverlay.classList.remove('active'); compileBtn.disabled = false; }
  function esc(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
  updateCharCount();
});
