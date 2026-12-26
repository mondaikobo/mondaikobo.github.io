'use strict';
// ダウンロード先は downloads.js に書く。空欄や形の違うURLは「準備中」のまま。
function storeURL(key) {
  try {
    const url = new URL((window.QUIZFORGE_DOWNLOADS || {})[key]);
    return url.protocol === 'https:' && url.hostname === 'apps.apple.com' ? url.href : null;
  } catch { return null; }
}
const $ = (selector, root = document) => root.querySelector(selector);
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) key in node && key !== 'role' ? node[key] = value : node.setAttribute(key, value);
  node.append(...children.filter(child => child != null));
  return node;
}
const verdict = (ok, text) => el('p', { className: 'verdict' + (ok ? '' : ' no') }, el('span', { textContent: ok ? '✓ 正解' : '✕ 不正解' }), text);
// 広い画面では問題の欄だけ、狭い画面ではページごと、答えの見える所まで送る。
function reveal(node) {
  const smooth = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
  const pane = node.closest('.app-main');
  if (pane.scrollHeight > pane.clientHeight + 1) pane.scrollTo({ top: pane.scrollTop + node.getBoundingClientRect().top - pane.getBoundingClientRect().top - 90, behavior: smooth });
  else if (node.getBoundingClientRect().bottom > innerHeight) node.scrollIntoView({ block: 'center', behavior: smooth });
}

// 見出しのマーカー。画面に入ったら一度だけ引く。
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  document.documentElement.classList.add('js');
  const pen = new IntersectionObserver(entries => entries.filter(e => e.isIntersecting).forEach(({ target }, i) => { target.style.transitionDelay = 0.35 + i * 0.22 + 's'; target.classList.add('seen'); pen.unobserve(target); }), { rootMargin: '0px 0px -22% 0px' });
  document.querySelectorAll('.features .mk, .price-section .mk').forEach(node => pen.observe(node));
  // 言葉と画面が下から浮き上がる。まとまりごとに一度だけ。
  const lift = new IntersectionObserver(entries => entries.filter(e => e.isIntersecting).forEach(({ target }) => { target.classList.add('up'); lift.unobserve(target); }), { rootMargin: '0px 0px -14% 0px' });
  document.querySelectorAll('.w-phones > div, .w-notes > div, .facts, .price-grid, .downloads:not(.get-hero) .app, .closing').forEach(node => { node.classList.add('lift'); lift.observe(node); });

  // 見出しと画面が、スクロールの量に合わせて下から上へ流れる。止めれば止まり、戻せば戻る。
  const flows = [...document.querySelectorAll('.w-make, .w-search')];
  flows.forEach(node => node.classList.add('flow'));
  // 3つの端末の場面。画面を止めて、言葉が1行ずつ上がるたびに、その端末が出てくる。
  const ride = $('.ride'), tall = matchMedia('(min-height:560px)');
  const clamp = x => Math.min(1, Math.max(0, x)), ease = x => 1 - (1 - clamp(x)) ** 3;
  const drawRide = () => {
    const h = innerHeight, d = tall.matches ? (h * 0.75 - ride.getBoundingClientRect().top) / h : 9;
    const t = [ease(d / 0.6), ease((d - 0.95) / 0.6), ease((d - 1.65) / 0.6)], end = clamp((d - 2.2) / 0.15);
    ride.querySelectorAll('.ln').forEach((line, i) => {
      line.style.transform = `translateY(${(1 - t[i]) * h * 0.5}px)`;
      line.style.opacity = Math.min(1, t[i] * 1.4) * (1 - 0.72 * (i < 2 ? t[i + 1] : 0) * (1 - end));
    });
    $('.mk', ride).style.backgroundSize = end * 100 + '% .32em';
    $('.section-lead', ride).style.opacity = end;
    const phone = $('.phone', ride), middle = phone.offsetLeft + phone.offsetWidth / 2 - phone.parentElement.offsetWidth / 2;
    phone.style.transform = `translate(${(t[1] - 1) * middle}px,${(1 - t[0]) * h * 0.8}px) scale(${1 - t[1] * 0.535})`;
    $('.pad', ride).style.transform = `translate(${(1 - t[2]) * 4}%,${(1 - t[1]) * h * 0.9}px) scale(${1 - t[2] * 0.286})`;
    $('.mac', ride).style.transform = `translateY(${(1 - t[2]) * h * 0.9}px)`;
  };
  let waiting = false;
  const draw = () => {
    waiting = false;
    if (ride) drawRide();
    for (const node of flows) {
      const x = Math.min(1, Math.max(0, (innerHeight * 1.02 - node.getBoundingClientRect().top) / (innerHeight * 0.72)));
      node.style.setProperty('--p', (1 - (1 - x) ** 3).toFixed(4));
    }
  };
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask); draw();
}

const dialog = $('#image-dialog');
if (dialog) {
  for (const button of document.querySelectorAll('[data-image]')) button.addEventListener('click', () => {
    $('#dialog-image').src = 'img/' + button.dataset.image;
    $('#dialog-image').alt = $('img', button).alt;
    dialog.showModal();
  });
  $('#close-image').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
}

// ---- 入手方法を選ぶ問題 ----
const places = {
  iphone: { name: 'iPhone', store: 'iphone', image: 'iphone-02-home.png', phone: true, text: 'App Storeで配信します。移動中の一問一答に。', needs: 'iOS 18以降' },
  ipad: { name: 'iPad', store: 'ipad', image: 'ipad-04-study-split.png', text: 'App Storeで配信します。問題と資料を左右に並べて解けます。', needs: 'iPadOS 18以降' },
  'mac-store': { name: 'Mac', store: 'macStore', image: 'mac-09-review.png', text: 'App Storeで配信します。更新も購入も、App Storeの中で済みます。', needs: 'macOS 15以降' }
};
const chooser = $('#chooser');
if (chooser) {
  const picks = [...chooser.querySelectorAll('[data-place]')];
  const choose = (id, move) => {
    const place = places[id], letter = 'ABCD'[picks.findIndex(b => b.dataset.place === id)], url = storeURL(place.store);
    chooser.classList.add('chosen');
    for (const b of picks) { const on = b.dataset.place === id; b.classList.toggle('ok', on); b.setAttribute('aria-pressed', on); $('i', b).textContent = on ? '✓' : 'ABCD'[picks.indexOf(b)]; }
    const row = (a, b) => el('div', { className: 'app-row' }, el('dt', { textContent: a }), el('dd', { textContent: b }));
    const answer = el('div', { className: 'answer' }, verdict(true, '答え ' + letter), el('p', { textContent: place.text }),
      el('dl', {}, row('お試し', '14日間無料'), row('そのあと', '1,000円（税込）の買い切り'), row('必要なもの', place.needs)));
    $('.result', chooser).replaceChildren(answer);
    const shot = $('.shot', chooser);
    shot.className = 'shot' + (place.phone ? ' phone' : '');
    shot.replaceChildren(el('img', { src: 'img/' + place.image, alt: place.name + '版の画面' }));
    $('.side-bar', chooser).replaceChildren(place.name + '版', el('span', { textContent: '実際の画面' }));
    $('.foot-row > span', chooser).textContent = place.name;
    const get = $('.key', chooser);
    get.replaceChildren(...(url ? ['App Storeで入手'] : ['App Storeで配信予定', el('small', { textContent: '準備中' })]));
    if (url) { get.href = url; get.removeAttribute('aria-disabled'); } else { get.removeAttribute('href'); get.setAttribute('aria-disabled', 'true'); }
    if (move) reveal(answer);
  };
  for (const b of picks) b.addEventListener('click', () => choose(b.dataset.place, true));
  // いま見ている端末に印を付ける。端末の判定はこのページの中だけで使う。
  const ua = navigator.userAgent, here = /iPhone/.test(ua) ? 'iphone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ipad' : /Macintosh/.test(ua) ? 'mac-store' : null;
  if (here) $(`[data-place=${here}] small`, chooser).textContent += '・この端末';
  const fromHash = () => { const id = location.hash.slice(1); if (places[id]) { choose(id, false); chooser.scrollIntoView(); } };
  addEventListener('hashchange', fromHash); fromHash();
}

// ---- サンプル問題。答えはどこにも送らない ----
const sample = [
  { crumb: '生理学・腎臓', question: '図のBで示す部分はどれか。', figure: true, options: ['糸球体', '近位尿細管', 'ヘンレループ', '集合管'], correct: 1, line: 4, words: ['近位尿細管', '再吸収', '糸球体'],
    text: 'Bは糸球体のすぐ後に続く近位尿細管。ブドウ糖やアミノ酸をほぼすべて再吸収する。' },
  { crumb: '生理学・腎臓', question: '抗利尿ホルモン（ADH）が水の再吸収を増やす場所はどれか。', options: ['糸球体', '近位尿細管', 'ヘンレループ', '集合管'], correct: 3, line: 5, words: ['ADH', '集合管', '再吸収'],
    text: 'ADHは集合管に働いて、水の再吸収を増やす。' },
  { crumb: '生理学・腎臓', question: '1日にできる原尿の量として最も近いのはどれか。', options: ['約1.5L', '約15L', '約150L', '約1,500L'], correct: 2, line: 1, words: ['原尿', '尿細管'],
    text: '原尿は1日に約150Lできる。その99%が再吸収され、尿になるのは約1.5L。' }
];
const demo = $('#quiz-demo');
if (demo) {
  const main = $('.app-main', demo), side = $('.app-side', demo), lines = [...demo.querySelectorAll('.line')], plain = lines.map(l => l.textContent);
  const key = $('#demo-key'), back = $('#demo-back'), flag = $('#demo-flag'), ask = $('#demo-ask');
  const state = sample.map(() => ({ picked: null, graded: false, ok: null, stars: new Set(), flag: false }));
  let queue = sample.map((_, i) => i), at = 0, done = false, word = null, asking = false;
  const id = () => queue[at];

  function paintPaper() {
    const s = state[id()], q = sample[id()];
    lines.forEach((line, i) => {
      line.replaceChildren(...(word ? plain[i].split(word).flatMap((part, n) => n ? [el('span', { className: 'hit', textContent: word }), part] : [part]) : [plain[i]]));
      line.classList.toggle('on', !done && s.graded && q.line === i + 1);
    });
  }
  const count = w => plain.reduce((n, text) => n + text.split(w).length - 1, 0);
  function openPaper(open) { side.classList.toggle('open', open); $('#demo-paper').setAttribute('aria-pressed', open); }

  function render() {
    const s = state[id()], q = sample[id()];
    demo.querySelectorAll('.pills i').forEach((pill, i) => { pill.className = (state[i].graded ? (state[i].ok ? 'ok' : 'ng') : '') + (!done && i === id() ? ' now' : ''); });
    flag.setAttribute('aria-pressed', !done && s.flag); flag.disabled = ask.disabled = done; ask.setAttribute('aria-pressed', asking && !done);
    back.disabled = !done && at === 0; back.hidden = done;
    paintPaper();
    if (done) return renderDone();
    $('#demo-count').textContent = `${at + 1} / ${queue.length}`;
    key.textContent = !s.graded ? '答え合わせ' : at === queue.length - 1 ? '結果を見る' : '次の問題';
    key.disabled = s.picked === null;
    const options = q.options.map((label, i) => {
      const on = s.picked === i, right = s.graded && i === q.correct, wrong = s.graded && on && !right;
      const pick = el('button', { type: 'button', className: 'pick' + (right ? ' ok' : wrong ? ' ng' : ''), disabled: s.graded, 'aria-pressed': on, onclick: () => { s.picked = i; update(`.opt:nth-of-type(${i + 1}) .pick`); } }, el('i', { textContent: right ? '✓' : wrong ? '✕' : 'ABCD'[i] }), label);
      const starred = s.stars.has(i);
      const star = el('button', { type: 'button', className: 'star', 'aria-pressed': starred, 'aria-label': `${label}を${starred ? '復習から外す' : '復習に入れる'}`, onclick: () => { starred ? s.stars.delete(i) : s.stars.add(i); update(`.opt:nth-of-type(${i + 1}) .star`); } }, el('b', { textContent: starred ? '★' : '☆' }), starred ? '復習' : '印');
      return el('div', { className: 'opt' }, pick, star);
    });
    const words = el('div', { className: 'words' }, el('p', { textContent: '言葉を調べる' }), ...q.words.map(w => el('button', { type: 'button', className: 'word', 'aria-pressed': word === w, onclick: () => { word = word === w ? null : w; update(`.word:nth-of-type(${q.words.indexOf(w) + 1})`); if (word) openPaper(true); } }, w, el('span', { textContent: count(w) }))));
    main.replaceChildren(...[asking ? askSheet(q, s) : null, el('p', {}, el('span', { className: 'tag', textContent: '問' + (id() + 1) }), el('span', { className: 'crumb', textContent: q.crumb })),
      el('h3', { textContent: q.question }), q.figure ? el('div', { className: 'figure' }, $('#nephron').content.cloneNode(true)) : null, el('div', {}, ...options),
      s.graded ? el('div', { className: 'answer', id: 'demo-answer' }, verdict(s.ok, '答え ' + 'ABCD'[q.correct]), el('p', { textContent: q.text }),
        el('button', { type: 'button', className: 'app-row', onclick: () => openPaper(true) }, el('span', { textContent: '第3回 腎臓.pdf' }), `${q.line}行目`)) : null, words].filter(Boolean));
  }
  // 描き直しても、押したボタンにキーボードの位置を残す。
  function update(focus) { const top = main.scrollTop; render(); main.scrollTop = top; if (focus) $(focus, main)?.focus({ preventScroll: true }); }

  function askSheet(q, s) {
    const prompt = `次の問題について、各選択肢の理由をわかりやすく教えてください。\n${q.question}\n${q.options.map((x, i) => 'ABCD'[i] + ' ' + x).join('\n')}${s.graded ? `\n正解：${q.options[q.correct]}\n根拠：${plain[q.line - 1]}` : ''}`;
    const said = el('output');
    return el('div', { className: 'sheet' }, el('strong', { textContent: 'AIに聞く' }), el('p', { textContent: prompt }),
      el('button', { type: 'button', className: 'key', textContent: 'コピー', onclick: async () => { try { await navigator.clipboard.writeText(prompt); said.textContent = 'いつものAIに貼り付けてください。'; } catch { said.textContent = '上の文章を選んでコピーしてください。'; } } }), said);
  }
  function renderDone() {
    const right = state.filter(s => s.ok).length, again = state.map((s, i) => s.ok === false || s.stars.size || s.flag ? i : -1).filter(i => i >= 0);
    $('#demo-count').textContent = '';
    key.disabled = false; key.textContent = again.length ? `${again.length}問を解き直す` : 'もう一度';
    key.onclickAgain = again;
    main.replaceChildren(el('div', { className: 'done' }, el('p', { className: 'crumb', textContent: '生理学・腎臓' }), el('h3', { textContent: `${sample.length}問中 ${right}問 正解` }),
      el('p', { textContent: again.length ? '間違い・★・要注意が、復習に集まりました。' : '全問正解です。' }),
      el('ul', {}, ...sample.map((q, i) => el('li', {}, el('b', { className: state[i].ok ? '' : 'no', textContent: state[i].ok ? '正解' : '間違い' }), q.question, el('span', { textContent: (state[i].stars.size ? '★' : '') + (state[i].flag ? ' 要注意' : '') })))),
      el('a', { className: 'app-row', href: '#download' }, el('span', { textContent: '自分の資料で使ってみる' }), '入手方法')));
    main.scrollTop = 0;
  }
  function start(list) { for (const i of list) Object.assign(state[i], { picked: null, graded: false, ok: null }); queue = list; at = 0; done = asking = false; word = null; openPaper(false); render(); main.scrollTop = 0; }

  key.addEventListener('click', () => {
    if (done) return start(key.onclickAgain.length ? key.onclickAgain : sample.map((_, i) => i));
    const s = state[id()];
    if (!s.graded) {
      s.graded = true; s.ok = s.picked === sample[id()].correct; word = null;
      update(); reveal($('#demo-answer')); $('#demo-live').textContent = s.ok ? '正解' : '不正解。答えは' + sample[id()].options[sample[id()].correct]; return;
    }
    word = null; asking = false; openPaper(false);
    if (at < queue.length - 1) at++; else done = true;
    render(); main.scrollTop = 0;
    if (demo.getBoundingClientRect().top < 0) demo.scrollIntoView();
  });
  back.addEventListener('click', () => { at--; word = null; asking = false; render(); main.scrollTop = 0; });
  flag.addEventListener('click', () => { state[id()].flag = !state[id()].flag; update(); });
  ask.addEventListener('click', () => { asking = !asking; update(); if (asking) main.scrollTop = 0; });
  $('#demo-paper').addEventListener('click', () => openPaper(!side.classList.contains('open')));
  $('#demo-close').addEventListener('click', () => openPaper(false));
  render();
}
