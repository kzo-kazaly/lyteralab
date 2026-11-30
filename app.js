const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('ll_' + k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem('ll_' + k, JSON.stringify(v)); return true } catch { return false } }
};
const PAGES = [['home','Главная'],['chrest','Хрестоматии'],['tasks','Банк заданий'],['comics','Комиксы'],['workshop','Мастерская']];
const banner = (t, s) => `<section class="banner"><h1>${t}</h1><p>${s}</p></section>`;
const tabs = (items, cur, attr) => `<div class="row noprint">${items.map(([v,l]) => `<button class="btn ${String(v)===String(cur)?'on':''}" data-${attr}="${v}">${l}</button>`).join('')}</div>`;
const on = (sel, fn, ev='click') => app.querySelectorAll(sel).forEach(el => el.addEventListener(ev, () => fn(el)));

const cover = (b, href) => { const t = href ? 'a' : 'div'; return `<${t} class="cover"${href?` href="${href}"`:''}><img src="img/covers/${b.id}.svg" alt="" loading="lazy"><span class="ct"><small>${esc(b.author)}</small><b>${esc(b.title)}</b></span></${t}>` };

// Отправка учителю в WhatsApp — одна для всех заданий. Сайт только открывает чат с готовым текстом.
const sendPanel = (extra = '') => { const p = store.get('pupil', {}); return `<div class="send noprint"><h3>Отправить учителю</h3><div class="who"><label>Имя и фамилия<input type="text" id="pupil" autocomplete="name" value="${esc(p.name||'')}"></label><label>Класс<input type="text" id="klass" placeholder="7 «А»" value="${esc(p.klass||'')}"></label></div>
  <p class="hint">Откроется чат с учителем в WhatsApp. Там нажми «Отправить».</p><div class="row"><button class="btn wa" id="send">Отправить учителю в WhatsApp</button>${extra}</div><p id="msg" role="status"></p></div>` };
// make() возвращает { section, text, short?, file? } или { error }
function bindSend(make) {
  const keep = () => store.set('pupil', { name:$('#pupil').value, klass:$('#klass').value });
  $('#pupil').oninput = keep; $('#klass').oninput = keep;
  $('#send').onclick = () => {
    const name = $('#pupil').value.trim(), klass = $('#klass').value.trim(), msg = $('#msg');
    if (!name || !klass) { msg.textContent = 'Напиши имя, фамилию и класс.'; return }
    const w = make();
    if (w.error) { msg.textContent = w.error; return }
    const wrap = body => `Литера Lab · ${w.section}\nУченик: ${name}, ${klass}\n\n${body}`;
    const base = 'https://wa.me/' + TEACHER_PHONE, url = body => base + '?text=' + encodeURIComponent(wrap(body));
    const opened = 'Открываем WhatsApp. Не забудь нажать «Отправить».';
    if (url(w.text).length <= 6000) { window.open(url(w.text), '_blank', 'noopener'); msg.textContent = opened + (w.after ? ' ' + w.after : ''); return }
    // У результатов есть краткий вариант, он помещается в ссылку
    if (w.short && url(w.short).length <= 6000) { window.open(url(w.short), '_blank', 'noopener'); msg.textContent = 'Отчёт длинный, поэтому отправляется краткий итог. Не забудь нажать «Отправить».'; return }
    // Длинная работа не помещается в ссылку: копируем её, ученик вставляет в чат сам
    const copy = navigator.clipboard ? navigator.clipboard.writeText(wrap(w.text)) : Promise.reject();
    window.open(base, '_blank', 'noopener');
    copy.then(() => msg.textContent = 'Работа длинная и скопирована. Вставь её в чат и нажми «Отправить».', () => { download('rabota-uchenika.txt', wrap(w.text)); msg.textContent = 'Работа длинная. Мы скачали файл rabota-uchenika.txt — прикрепи его в чате.' });
  };
}
const workHead = (id, kind) => `Произведение: ${book(id).title} (${book(id).author}, ${book(id).grade} класс)\nЗадание: ${KINDS[kind]}`;

function home() {
  const icon = d => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;
  const card = (h,t,s,btn,img,d) => `<a class="fc" href="#${h}"><img src="img/${img}.jpg" alt=""><span class="head">${icon(d)}<h3>${t}</h3></span><p>${s}</p><span class="pill">${btn} <span aria-hidden="true">→</span></span></a>`;
  app.innerHTML = `<section class="hero"><img class="bg" src="img/hero.jpg" alt=""><div class="hero-text">
    <p class="kicker">Русский язык и литература · 5–11 классы</p>
    <h1><span>Литера</span><span>Lab</span></h1>
    <svg class="swoosh" viewBox="0 0 480 38" aria-hidden="true"><path d="M2 30C90 40 190 20 280 9S440-2 462 18c12 12-2 22-12 12"/></svg>
    <p class="slogan">Учись. Читай. Исследуй. Проверь себя.</p>
    <a class="go" href="#chrest">Начать путешествие <span aria-hidden="true">→</span></a>
    <button class="scroll" id="down" type="button"><i></i>Прокрутите вниз</button></div></section>
  <div class="feature" id="sections">
    ${card('chrest','Хрестоматии','Произведения для 5–11 классов','Открыть','card-books','M16 9C12 6 7 6 3 7v18c4-1 9-1 13 2 4-3 9-3 13-2V7c-4-1-9-1-13 2Zm0 0v18')}
    ${card('tasks','Банк заданий','Тесты, анализ и работа над ошибками','Проверить себя','card-statue','M16 3l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1Z')}
    ${card('comics','Комиксы','Читай истории и создавай свои','Создать','card-castle','M4 5h24v17H15l-7 6v-6H4ZM10 11h12M10 16h8')}
    ${card('workshop','Мастерская','Промпт, анализ и творчество','Начать писать','card-book','M27 4C16 6 9 13 8 24c9-1 17-8 19-20ZM4 29l12-13')}
  </div>
  <section class="popular"><div><p class="eyebrow">Произведения</p><h2>Книги, которые вдохновляют</h2><div class="arrows"><button class="round" id="prev" type="button" aria-label="Листать назад">←</button><button class="round" id="nextb" type="button" aria-label="Листать вперёд">→</button></div></div>
  <div class="rail" id="rail">${BOOKS.map(b => cover(b, '#chrest/'+b.id)).join('')}</div></section>`;
  const slide = d => $('#rail').scrollBy({ left:d * $('#rail').clientWidth * .8, behavior:'smooth' });
  $('#prev').onclick = () => slide(-1); $('#nextb').onclick = () => slide(1);
  $('#down').onclick = () => $('#sections').scrollIntoView({ behavior:'smooth' });
}

let grade = 5;
function chrest(id) {
  const b = BOOKS.find(x => x.id === id);
  if (b) {
    const c = CONTENT[b.id], ext = c.link ? `<a class="btn sun" href="${c.link[1]}" target="_blank" rel="noopener">${c.link[0]} ↗</a>` : '';
    grade = b.grade;
    app.innerHTML = `<div class="row"><a class="btn" href="#chrest">← К списку</a>${b.file?`<a class="btn" href="${b.file}" target="_blank" rel="noopener">Открыть на весь экран</a>`:''}${COMICS.some(x=>x.id===b.id)?`<a class="btn sun" href="#comics/${b.id}">Читать комикс</a>`:''}<a class="btn blue" href="#tasks/${b.id}">Задания →</a></div>
    <section class="box"><div class="about">${cover(b)}<div><h2>${esc(b.title)}</h2><p><b>${esc(b.author)}</b> · ${b.grade} класс</p><p>${esc(c.d)}</p>${!b.file?'<p class="note">Файла с текстом на сайте нет.</p>':''}<div class="row">${ext}</div></div></div>${b.file?`<iframe src="${b.file}" title="${esc(b.title)}" style="margin-top:16px"></iframe>`:''}</section>`;
    return;
  }
  app.innerHTML = banner('Хрестоматии','Выбери свой класс и открой книгу') + tabs([5,6,7,8,9,10,11].map(g=>[g,g+' класс']), grade, 'g') +
  `<div class="shelf">${BOOKS.filter(x=>x.grade===grade).map(x=>`<div class="book">${cover(x, '#chrest/'+x.id)}
  <p class="desc">${esc(CONTENT[x.id].d)}</p><a class="btn blue" href="#chrest/${x.id}">${x.file?'Читать':'О книге'}</a><a class="btn sun" href="#tasks/${x.id}">Задания</a></div>`).join('')}</div>`;
  on('[data-g]', el => { grade = +el.dataset.g; chrest() });
}

const shuffle = a => { const r = [...a]; for (let i=r.length-1;i>0;i--) { const j = Math.random()*(i+1)|0; [r[i],r[j]] = [r[j],r[i]] } return r };
const book = id => BOOKS.find(x=>x.id===id);
const KINDS = { test:'Тест', tf:'Верно / неверно', fix:'Найди ошибку', order:'Порядок событий', match:'Соответствие', an:'Анализ', cr:'Творчество' };

// Задания с выбором ответа приводятся к одному виду: вопрос, варианты, правильный ответ
function items(id, kind) {
  const c = CONTENT[id];
  if (kind==='test') return c.test.map(([q,right,...w]) => ({ q, right, opts:shuffle([right,...w]) }));
  if (kind==='tf') return c.tf.map(([q,v]) => ({ q, right:v?'Верно':'Неверно', opts:['Верно','Неверно'] }));
  return c.fix.map(line => { const m = line.match(/\{(.+?)\|(.+?)\}/); return { q:line.replace(m[0], '«'+m[1]+'»'), hint:'Выделенное в кавычках — ошибка. Как правильно?', right:m[2], opts:shuffle([m[1],m[2]]), fix:true } });
}
const mistakes = () => store.get('mistakes', {});
function addMistake(id, kind, it, given) { const m = mistakes(); m[id+'|'+kind+'|'+it.q] = { id, kind, q:it.q, right:it.right, opts:it.opts, given, why:'' }; store.set('mistakes', m) }

let cur = { id:null, kind:'test' }, run = null, retry = null;
function tasks(id) {
  if (id === 'errors') cur.kind = 'errors';
  else if (CONTENT[id]) { if (cur.id!==id || cur.kind==='errors') { cur = { id, kind:'test' }; run = null } }
  if (!cur.id) cur.id = BOOKS[0].id;
  renderTasks();
}
function renderTasks() {
  const c = CONTENT[cur.id], count = Object.keys(mistakes()).length;
  const kinds = Object.entries(KINDS).filter(([k]) => !['order','match'].includes(k) || c[k]);
  if (cur.kind!=='errors' && !kinds.some(k=>k[0]===cur.kind)) cur.kind = 'test';
  const res = store.get('results', {});
  const opts = [5,6,7,8,9,10,11].map(g => `<optgroup label="${g} класс">${BOOKS.filter(b=>b.grade===g).map(b=>`<option value="${b.id}" ${b.id===cur.id?'selected':''}>${esc(b.title)}</option>`).join('')}</optgroup>`).join('');
  const mine = Object.entries(res).filter(([k]) => k.startsWith(cur.id+'|')).map(([k,v]) => { const [i,t]=k.split('|'); return book(i)?`<li>${KINDS[t]}: <b>${esc(v)}</b></li>`:'' }).join('');
  app.innerHTML = banner('Банк заданий','Выполняй задания, разбирай произведение и исправляй свои ошибки') +
  tabs([...kinds, ['errors', `Работа над ошибками (${count})`]], cur.kind, 'k') +
  `<div class="two"><aside class="box" style="flex:1 1 260px"><label>Произведение<select id="pick">${opts}</select></label><p>${esc(c.d)}</p><a class="btn" href="#chrest/${cur.id}">О книге и чтение</a><p><b>Мои результаты по этому произведению</b></p>${mine?`<ul style="padding-left:18px">${mine}</ul>`:'<p>Пока нет результатов</p>'}</aside>
  <section id="task" class="box" style="flex:3 1 480px;display:flex;flex-direction:column;gap:14px"></section></div>`;
  $('#pick').onchange = e => { cur = { id:e.target.value, kind:cur.kind==='errors'?'test':cur.kind }; run=null; history.replaceState(null,'','#tasks/'+cur.id); renderTasks() };
  on('[data-k]', el => { cur.kind = el.dataset.k; run=null; retry=null; renderTasks() });
  ({ test:choice, tf:choice, fix:choice, order:orderTask, match:matchTask, an:writing, cr:writing, errors:errorsTask })[cur.kind]();
}
const result = text => { const r = store.get('results', {}); r[cur.id+'|'+cur.kind] = text; store.set('results', r) };

function choice() {
  const box = $('#task');
  if (!run) run = { list:items(cur.id,cur.kind), n:0, picked:null, score:0, done:false, wrong:[] };
  if (run.done) {
    const wrong = run.list.length - run.score;
    box.innerHTML = `<h2>Задание выполнено!</h2><p>Результат: <b>${run.score} из ${run.list.length}</b></p><div class="row"><button class="btn blue" id="again">Пройти ещё раз</button>${wrong?'<button class="btn sun" id="goerr">Работа над ошибками →</button>':''}</div>${sendPanel()}`;
    bindSend(() => {
      const total = `${workHead(cur.id,cur.kind)}\nРезультат: ${run.score} из ${run.list.length}`;
      const nums = run.wrong.map(w=>w.n).join(', ');
      return { section:'Банк заданий', text: total + (run.wrong.length ? '\n\nОшибки:\n' + run.wrong.map(w=>`№${w.n}. ${w.q}\nОтвет ученика: ${w.given}\nПравильно: ${w.right}`).join('\n\n') : '\nБез ошибок'), short: total + (nums ? `\nОшибки в вопросах №: ${nums}` : '') };
    });
    $('#again').onclick = () => { run=null; choice() };
    if (wrong) $('#goerr').onclick = () => { cur.kind='errors'; run=null; renderTasks() };
    return;
  }
  const it = run.list[run.n];
  box.innerHTML = `<b>${KINDS[cur.kind]}: ${run.n+1} из ${run.list.length}</b><h2 style="font-size:20px">${esc(it.q)}</h2>${it.hint?`<p>${it.hint}</p>`:''}${it.opts.map((a,i) => { let k=''; if (run.picked!==null) { if (a===it.right) k='good'; else if (i===run.picked) k='bad' } return `<button class="btn ans ${k}" data-a="${i}">${esc(a)}${k==='good'?' ✓':k==='bad'?' ✗':''}</button>` }).join('')}
  <div><button class="btn blue" id="next" ${run.picked===null?'disabled':''}>${run.n+1<run.list.length?'Следующий →':'Показать результат'}</button></div>`;
  box.querySelectorAll('[data-a]').forEach(el => el.onclick = () => { if (run.picked!==null) return; run.picked=+el.dataset.a; const a=it.opts[run.picked]; if (a===it.right) run.score++; else { run.wrong.push({ n:run.n+1, q:it.q, given:a, right:it.right }); addMistake(cur.id,cur.kind,it,a) } choice() });
  $('#next').onclick = () => { if (run.n+1<run.list.length) { run.n++; run.picked=null } else { run.done=true; result(run.score+' из '+run.list.length); return renderTasks() } choice() };
}

function orderTask() {
  const right = CONTENT[cur.id].order, box = $('#task');
  if (!run) { let m; do m = shuffle(right); while (m.join()===right.join()); run = { list:m, checked:false } }
  box.innerHTML = `<h2 style="font-size:20px">Расставь по порядку</h2><p>Перемещай строки стрелками.</p>${run.list.map((x,i)=>`<div class="line ${run.checked?(x===right[i]?'good':'bad'):''}"><b>${i+1}.</b><span>${esc(x)}${run.checked?(x===right[i]?' ✓':' ✗'):''}</span><button class="mini" data-up="${i}" aria-label="Выше" ${i?'':'disabled'}>↑</button><button class="mini" data-down="${i}" aria-label="Ниже" ${i<run.list.length-1?'':'disabled'}>↓</button></div>`).join('')}<div class="row"><button class="btn blue" id="check">Проверить</button><button class="btn" id="again">Перемешать заново</button></div>${sendPanel()}`;
  bindSend(() => { if (!run.checked) return { error:'Сначала нажми «Проверить».' };
    const total = `${workHead(cur.id,'order')}\nНа своём месте: ${run.list.filter((x,i)=>x===right[i]).length} из ${right.length}`;
    return { section:'Банк заданий', text: total + '\n\nОтвет ученика:\n' + run.list.map((x,i)=>`${i+1}. ${x} ${x===right[i]?'✓':'✗'}`).join('\n'), short: total } });
  const move = (i,d) => { [run.list[i],run.list[i+d]]=[run.list[i+d],run.list[i]]; run.checked=false; orderTask() };
  box.querySelectorAll('[data-up]').forEach(e=>e.onclick=()=>move(+e.dataset.up,-1));
  box.querySelectorAll('[data-down]').forEach(e=>e.onclick=()=>move(+e.dataset.down,1));
  $('#check').onclick = () => { run.checked=true; const n = run.list.filter((x,i)=>x===right[i]).length; result(n+' из '+right.length); renderTasks() };
  $('#again').onclick = () => { run=null; orderTask() };
}

function matchTask() {
  const pairs = CONTENT[cur.id].match, box = $('#task');
  if (!run) run = { opts:shuffle(pairs.map(p=>p[1])), val:pairs.map(()=>''), checked:false };
  box.innerHTML = `<h2 style="font-size:20px">Найди соответствие</h2>${pairs.map(([l,r],i)=>`<label class="line ${run.checked?(run.val[i]===r?'good':'bad'):''}" style="flex-direction:row;flex-wrap:wrap"><span style="flex:1 1 160px">${esc(l)}${run.checked?(run.val[i]===r?' ✓':' ✗'):''}</span><select data-p="${i}" style="flex:2 1 220px;width:auto"><option value="">— выбери —</option>${run.opts.map(o=>`<option ${run.val[i]===o?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`).join('')}<div class="row"><button class="btn blue" id="check">Проверить</button><button class="btn" id="again">Начать заново</button></div>${sendPanel()}`;
  bindSend(() => { if (!run.checked) return { error:'Сначала нажми «Проверить».' };
    const total = `${workHead(cur.id,'match')}\nВерно: ${pairs.filter((p,i)=>run.val[i]===p[1]).length} из ${pairs.length}`;
    return { section:'Банк заданий', text: total + '\n\n' + pairs.map(([l,r],i)=>`${l} — ${run.val[i]||'нет ответа'} ${run.val[i]===r?'✓':'✗'}`).join('\n'), short: total } });
  box.querySelectorAll('[data-p]').forEach(e=>e.onchange=()=>{ run.val[e.dataset.p]=e.value; run.checked=false });
  $('#check').onclick = () => { run.checked=true; pairs.forEach(([l,r],i)=>{ if (run.val[i] && run.val[i]!==r) addMistake(cur.id,'match',{q:'Что соответствует: '+l+'?', right:r, opts:run.opts}, run.val[i]) }); result(pairs.filter((p,i)=>run.val[i]===p[1]).length+' из '+pairs.length); renderTasks() };
  $('#again').onclick = () => { run=null; matchTask() };
}

function writing() {
  const c = CONTENT[cur.id], an = cur.kind==='an', qs = an ? c.an : [c.cr], key = cur.kind+'_'+cur.id, val = store.get(key, {}), box = $('#task');
  box.innerHTML = `<h2 style="font-size:20px">${an?'Анализ произведения':'Творческое задание'}</h2>${an?'<p class="note">Схема ответа: твоя мысль → пример из текста → вывод.</p>':''}${qs.map((q,i)=>`<label>${esc(q)}<textarea data-f="${i}" ${an?'':'style="min-height:260px"'}>${esc(val[i]||'')}</textarea></label>`).join('')}
  ${an?`<fieldset style="border:2px solid var(--ink);border-radius:16px"><legend><b>Проверь себя перед сдачей</b></legend>${['Есть пример из текста','Есть мой вывод','Проверил орфографию и пунктуацию','Нет лишних повторов'].map((x,i)=>`<label style="flex-direction:row;font-weight:500"><input type="checkbox" data-c="${i}" ${val['c'+i]?'checked':''}>${x}</label>`).join('')}</fieldset>`:''}
  ${sendPanel('<button class="btn" id="dl">Скачать работу (.txt)</button>')}`;
  const save = () => { box.querySelectorAll('[data-f]').forEach(e=>val[e.dataset.f]=e.value); box.querySelectorAll('[data-c]').forEach(e=>val['c'+e.dataset.c]=e.checked); if (!store.set(key,val)) $('#msg').textContent='Черновик не сохраняется — скачай работу.' };
  box.querySelectorAll('[data-f],[data-c]').forEach(e=>e.oninput=save);
  const text = () => { save(); return [workHead(cur.id,cur.kind), ...qs.map((q,i)=>'\n'+q+'\n'+(val[i]||'— нет ответа —'))].join('\n') };
  bindSend(() => { const body = text(); return qs.some((q,i)=>(val[i]||'').trim()) ? { section:'Банк заданий', text:body } : { error:'Сначала напиши свою работу.' } });
  $('#dl').onclick = () => download(cur.kind+'-'+cur.id+'.txt', text());
}
function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'})); a.download = name; a.click(); URL.revokeObjectURL(a.href) }

function errorsTask() {
  const box = $('#task'), m = mistakes(), keys = Object.keys(m), fixed = store.get('fixed', []);
  const done = retry && retry.ok ? '<p class="line good">Отлично! Ошибка исправлена ✓</p>' : '';
  const panel = keys.length || fixed.length ? sendPanel() : '';
  const report = () => {
    const block = (e, extra) => `${book(e.id).title} · ${KINDS[e.kind]}\n${e.q}\nПрошлый ответ: ${e.given}\n${extra}Почему ошибся: ${e.why || '— не написано —'}`;
    const total = `Задание: Работа над ошибками\nИсправлено: ${fixed.length}\nОсталось: ${keys.length}`;
    const parts = [total];
    if (fixed.length) parts.push('ИСПРАВЛЕННЫЕ:\n\n' + fixed.map(e => block(e, `Исправил на: ${e.right}\n`)).join('\n\n'));
    const tried = keys.filter(k => m[k].why.trim());
    if (tried.length) parts.push('ЕЩЁ НЕ ИСПРАВЛЕНЫ (с объяснением):\n\n' + tried.map(k => block(m[k], '')).join('\n\n'));
    return fixed.length || tried.length ? { section:'Банк заданий', text:parts.join('\n\n') } : { error:'Сначала объясни хотя бы одну ошибку или исправь её.' };
  };
  if (!keys.length) { box.innerHTML = done + `<h2>Ошибок нет</h2><p>Если в задании будет неверный ответ, он появится здесь.</p>${panel}`; if (panel) bindSend(report); return }
  box.innerHTML = done + `<h2>Работа над ошибками</h2><p>Объясни, почему ошибся, найди ответ в тексте и реши ещё раз. Исправленная ошибка исчезнет из списка.</p>` + keys.map((k,i) => { const e = m[k], open = retry && retry.key===k && !retry.ok;
    return `<div class="frame"><b>${esc(book(e.id).title)} · ${KINDS[e.kind]}</b><span>${esc(e.q)}</span><span>Мой прошлый ответ: <s>${esc(e.given)}</s></span><label>Почему я ошибся?<textarea data-why="${i}" style="min-height:70px">${esc(e.why)}</textarea></label>
    ${open?`${retry.wrong?'<p class="note">Пока неверно. Загляни в текст и попробуй ещё раз.</p>':''}<div class="row">${shuffle(e.opts).map(o=>`<button class="btn" data-try="${i}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`:`<div class="row"><button class="btn blue" data-open="${i}">Решить ещё раз</button><a class="btn" href="#chrest/${e.id}">Открыть книгу</a></div>`}</div>` }).join('') + panel;
  bindSend(report);
  box.querySelectorAll('[data-why]').forEach(el=>el.oninput=()=>{ m[keys[el.dataset.why]].why=el.value; store.set('mistakes',m) });
  box.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>{ retry={key:keys[el.dataset.open]}; errorsTask() });
  box.querySelectorAll('[data-try]').forEach(el=>el.onclick=()=>{ const k=keys[el.dataset.try]; if (el.dataset.v===m[k].right) { store.set('fixed', [...fixed, m[k]]); delete m[k]; store.set('mistakes',m); retry={ok:true}; renderTasks() } else { retry={key:k,wrong:true}; errorsTask() } });
}

let mode = 'read';
const BG = ['#EBD9B4','#C7D9C2','#C6CDE2','#E8BFA6','#FFFFFF'];
const blank = () => Array.from({length:4}, () => ({bg:'#EBD9B4', say:'', cap:'', img:''}));
let frames = store.get('comic', blank());
let cgrade = 5, flip = null;
function reader(c) {
  const b = book(c.id), n = c.pages.length;
  let cur = 0;
  cgrade = b.grade; mode = 'read';
  app.innerHTML = `<div class="row"><a class="btn" href="#comics">← Все комиксы</a><a class="btn sun" href="#chrest/${b.id}">О книге</a><a class="btn blue" href="#tasks/${b.id}">Задания →</a></div>
  <section class="box reader"><h2>${esc(b.title)}</h2><p>${esc(b.author)} · ${b.grade} класс</p>
    <button class="page" id="page" type="button" title="Следующая страница"><img id="pimg" alt=""></button>
    <div class="row turn"><button class="btn" id="back" type="button">← Назад</button><span id="num" role="status"></span><button class="btn blue" id="fwd" type="button">Дальше →</button></div>
    <div class="nums">${c.pages.map((_,i)=>`<button type="button" class="btn" data-p="${i}" aria-label="Страница ${i+1}">${i+1}</button>`).join('')}</div></section>`;
  const show = i => {
    cur = Math.max(0, Math.min(n-1, i));
    const img = $('#pimg'); img.src = c.pages[cur]; img.alt = `${b.title}, страница ${cur+1}`;
    $('#num').textContent = `Страница ${cur+1} из ${n}`;
    $('#back').disabled = cur===0; $('#fwd').disabled = cur===n-1;
    app.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', +x.dataset.p===cur));
    if (cur < n-1) new Image().src = c.pages[cur+1];
  };
  $('#back').onclick = () => show(cur-1); $('#fwd').onclick = () => show(cur+1); $('#page').onclick = () => show(cur+1);
  on('[data-p]', el => show(+el.dataset.p));
  let x0 = null;
  $('#page').addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive:true });
  $('#page').addEventListener('touchend', e => { if (x0===null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 50) { e.preventDefault(); show(cur + (d<0 ? 1 : -1)) } });
  flip = d => show(cur+d);
  show(0);
}
addEventListener('keydown', e => {
  if (!flip || !$('#pimg') || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,select')) return;
  if (e.key==='ArrowRight') flip(1); if (e.key==='ArrowLeft') flip(-1);
});
const shelfOfComics = () => {
  const list = g => COMICS.filter(c => book(c.id).grade===g);
  return tabs([5,6,7,8,9,10,11].map(g=>[g,g+' класс']), cgrade, 'cg') + `<div class="shelf">${list(cgrade).map(c => { const b = book(c.id); return `<a class="comic" href="#comics/${c.id}"><img src="${c.cover}" alt="" loading="lazy"><b>${esc(b.title)}</b><small>${esc(b.author)}</small><span class="btn blue">Читать</span></a>` }).join('')}</div>`;
};
function comics(id) {
  const c = COMICS.find(x => x.id===id);
  if (c) return reader(c);
  let body;
  if (mode==='read') body = shelfOfComics();
  else body = `<div class="frames">${frames.map((f,i)=>`<div class="frame" style="background:${f.bg}"><input type="text" data-say="${i}" value="${esc(f.say)}" placeholder="Реплика героя" aria-label="Реплика, кадр ${i+1}">
    <div class="pic">${f.img?`<img src="${f.img}" alt="Рисунок, кадр ${i+1}">`:`<label class="btn noprint">+ Добавить рисунок<input type="file" accept="image/*" data-img="${i}" hidden></label>`}</div>
    <input type="text" data-cap="${i}" value="${esc(f.cap)}" placeholder="Слова автора" aria-label="Слова автора, кадр ${i+1}">
    <div class="row noprint" style="gap:6px">${BG.map((c,j)=>`<button class="sw" style="background:${c}" data-bg="${i}:${j}" aria-label="Цвет фона ${j+1}, кадр ${i+1}"></button>`).join('')}${f.img?`<button class="btn" data-del="${i}">Убрать рисунок</button>`:''}</div></div>`).join('')}</div>
    <p id="msg" class="note noprint" hidden></p><div class="row noprint"><button class="btn" id="add">+ Кадр</button><button class="btn blue" id="print">Распечатать / сохранить в PDF</button><button class="btn" id="clear">Начать заново</button></div><section class="box noprint">${sendPanel()}</section>`;
  app.innerHTML = banner('Комиксы','Читай готовые истории или создай свою') + tabs([['read','Читать комиксы'],['make','Создать свой']], mode, 'm') + body;
  const save = () => { if (!store.set('comic', frames) && $('#msg')) { $('#msg').hidden=false; $('#msg').textContent='Комикс не сохраняется в браузере. Сохрани его в PDF, прежде чем закрыть страницу.' } };
  const redo = () => { comics(); save() };
  if ($('#send')) bindSend(() => {
    if (!frames.some(f => f.say.trim() || f.cap.trim() || f.img)) return { error:'Сначала создай комикс.' };
    const drawn = frames.some(f=>f.img);
    return { section:'Комиксы', text: 'Мой комикс\n\n' + frames.map((f,i)=>`Кадр ${i+1}\nРеплика: ${f.say||'—'}\nСлова автора: ${f.cap||'—'}${f.img?'\n(есть рисунок)':''}`).join('\n\n'), after: drawn ? 'Рисунки по ссылке не отправляются: сохрани комикс в PDF и прикрепи в чате.' : 'Чтобы учитель увидел оформление, сохрани комикс в PDF и прикрепи в чате.' };
  });
  on('[data-m]', el => { mode = el.dataset.m; comics() });
  on('[data-cg]', el => { cgrade = +el.dataset.cg; comics() });
  on('[data-say]', el => { frames[el.dataset.say].say = el.value; save() }, 'input');
  on('[data-cap]', el => { frames[el.dataset.cap].cap = el.value; save() }, 'input');
  on('[data-bg]', el => { const [i,j] = el.dataset.bg.split(':'); frames[i].bg = BG[j]; redo() });
  on('[data-del]', el => { frames[el.dataset.del].img=''; redo() });
  on('[data-img]', el => { const file = el.files[0]; if (!file) return; const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 800/im.width), c = document.createElement('canvas'); c.width=im.width*k; c.height=im.height*k; c.getContext('2d').drawImage(im,0,0,c.width,c.height); frames[el.dataset.img].img = c.toDataURL('image/jpeg',.8); redo() }; im.src = r.result }; r.readAsDataURL(file) }, 'change');
  if ($('#add')) { $('#add').onclick = () => { frames.push(blank()[0]); redo() }; $('#print').onclick = () => print(); $('#clear').onclick = () => { if (confirm('Удалить этот комикс?')) { frames = blank(); redo() } } }
}

const TOOLS = {
  prompt: { name:'Создай промпт', file:'prompt', fields:[['Роль','Например: ты — литературный критик'],['Задача','Что нужно сделать?'],['Контекст','О каком произведении и герое идёт речь?'],['Формат ответа','Таблица, список, письмо…']] },
  analysis: { name:'Сделай анализ', file:'analiz', fields:[['Тема и идея','О чём произведение и что хотел сказать автор?'],['Герои','Кто главные герои? Какие они?'],['Сюжет и композиция','Как развиваются события?'],['Художественные средства','Эпитеты, сравнения, метафоры…']] },
  creative: { name:'Творческое задание', file:'tvorchestvo', fields:[['Моя работа','Начни писать здесь…']] },
  talk: { name:'Обсуждение с ИИ ✦' }
};
// Кнопки ИИ для каждого инструмента: [подпись, функция(данные) → текст запроса]
const AI_ACTIONS = {
  prompt: [
    ['▶ Запустить промпт в Gemini', w => w.prompt],
    ['Улучшить мой промпт', w => `Оцени мой промпт для нейросети по схеме «роль — задача — контекст — формат». Что получилось хорошо, чего не хватает, что неясно? Затем дай улучшенную версию промпта.\n\nМой промпт:\n${w.prompt}`]
  ],
  analysis: [
    ['Проверить мой анализ', w => `Проверь мой анализ произведения. По каждому разделу: что верно, что неточно или пропущено, как улучшить (схема: мысль → пример из текста → вывод). В конце — общая оценка по 5-балльной шкале и 3 главных совета. Отметь речевые и орфографические ошибки.\n\n${w.body}`],
    ['Подсказки (без готовых ответов)', w => `Не пиши анализ за меня. Дай наводящие вопросы и подсказки к каждому разделу анализа (${TOOLS.analysis.fields.map(f=>f[0]).join(', ')}), чтобы я сам(а) нашёл ответ в тексте.`],
    ['Пример анализа', w => `Напиши образцовый школьный анализ произведения по разделам: ${TOOLS.analysis.fields.map(f=>f[0]).join('; ')}. Объём — как для хорошей ученической работы.`]
  ],
  creative: [
    ['Отзыв и оценка', w => `Оцени мою творческую работу (${w.idea}). Что удалось, насколько работа соответствует характеру героев и духу произведения, что можно усилить. Оценка по 5-балльной шкале с объяснением.\n\n${w.body}`],
    ['Исправить ошибки', w => `Найди в моём тексте орфографические, пунктуационные, речевые и стилистические ошибки. Покажи списком: ошибка → исправление → правило. Потом дай исправленный текст целиком, не меняя мой стиль и содержание.\n\n${w.body}`],
    ['Идеи и начало', w => `Задание: «${w.idea}». Предложи 3 разные идеи для этой работы и к каждой — одну-две первые фразы, чтобы мне было легко начать. Саму работу целиком не пиши.`]
  ]
};
let tool = 'prompt';
function workshop() {
  const t = TOOLS[tool], val = store.get('w_'+tool, {});
  const head = banner('Мастерская','Здесь читатель становится автором') + tabs(Object.entries(TOOLS).map(([k,v])=>[k,v.name]), tool, 't') + aiSettings();
  if (tool==='talk') { app.innerHTML = head + talkView(); bindAiSettings(workshop); bindTalk(); on('[data-t]', el => { tool = el.dataset.t; workshop() }); return }
  app.innerHTML = head +
  `<section class="box" style="display:flex;flex-direction:column;gap:16px">
  ${tool==='creative'?`<label>Задание<select id="idea">${['Напиши другой финал','Напиши письмо герою','Дневник персонажа'].map(x=>`<option ${val.idea===x?'selected':''}>${x}</option>`).join('')}</select></label>`:''}
  <label>Произведение<select id="work"><option value="">Выбери произведение</option>${BOOKS.map(b=>`<option ${val.work===b.title?'selected':''}>${esc(b.title)}</option>`).join('')}</select></label>
  ${t.fields.map(([l,p],i)=>`<label>${l}<textarea data-f="${i}" placeholder="${p}" ${tool==='creative'?'style="min-height:300px"':''}>${esc(val['f'+i]||'')}</textarea></label>`).join('')}
  <div class="ai-bar noprint"><b>✦ Gemini:</b>${AI_ACTIONS[tool].map(([l],i)=>`<button class="btn ${i?'':'blue'}" data-ai="${i}" type="button">${l}</button>`).join('')}</div><p id="aihint" class="ai-err"></p>
  ${aiOutput()}
  ${sendPanel('<button class="btn" id="dl">Скачать работу (.txt)</button><button class="btn" id="copy">Скопировать</button>')}</section>`;
  const save = () => { const v = { work:$('#work').value, idea:$('#idea')?.value }; app.querySelectorAll('[data-f]').forEach(a => v['f'+a.dataset.f]=a.value); if (!store.set('w_'+tool, v)) $('#msg').textContent='Черновик не сохраняется в браузере — скачай работу.'; return v };
  const text = () => { const v = save(); return [t.name, v.idea, v.work && 'Произведение: '+v.work, ...t.fields.map(([l],i)=>`\n${l}:\n${v['f'+i]||''}`)].filter(Boolean).join('\n') };
  on('[data-f],select', save, 'input');
  bindSend(() => { const v = save(); return t.fields.some((f,i) => (v['f'+i]||'').trim()) ? { section:'Мастерская', text:text() } : { error:'Сначала напиши свою работу.' } });
  on('[data-t]', el => { tool = el.dataset.t; workshop() });
  $('#copy').onclick = () => navigator.clipboard.writeText(text()).then(()=>$('#msg').textContent='Скопировано', ()=>$('#msg').textContent='Не удалось скопировать — скачай файл.');
  $('#dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text()],{type:'text/plain;charset=utf-8'})); a.download = t.file+'.txt'; a.click(); URL.revokeObjectURL(a.href) };
  // ИИ
  let lastAsk = '';
  bindAiSettings(workshop);
  bindAiOutput(() => ({ work:$('#work').value, ask:lastAsk }));
  on('[data-ai]', async el => {
    const v = save(), b = BOOKS.find(x=>x.title===v.work), i = +el.dataset.ai, hint = $('#aihint');
    const filled = t.fields.some((f,k) => (v['f'+k]||'').trim());
    hint.textContent = '';
    if (tool!=='prompt' && !b) { hint.textContent = 'Выбери произведение.'; return }
    if (tool==='prompt' && !filled) { hint.textContent = 'Сначала заполни поля промпта.'; return }
    if (((tool==='analysis' && i===0) || (tool==='creative' && i<2)) && !filled) { hint.textContent = 'Сначала напиши свою работу.'; return }
    const w = {
      idea: v.idea, book: b,
      body: t.fields.map(([l],k)=>`${l}:\n${v['f'+k]||'— пусто —'}`).join('\n\n'),
      prompt: t.fields.map(([l],k)=>(v['f'+k]||'').trim() && `${l}: ${v['f'+k].trim()}`).filter(Boolean).join('\n')
    };
    const ask = AI_ACTIONS[tool][i][1](w);
    lastAsk = ask;
    await aiRun([{ role:'user', parts:[{ text: (b ? bookInfo(b) + '\n\n' : '') + ask }] }]);
  });
}

function route() {
  const [p, id] = location.hash.slice(1).split('/');
  const page = PAGES.some(x=>x[0]===p) ? p : 'home';
  document.body.className = page === 'home' ? 'home' : '';
  $('#found').hidden = true; $('#q').value = '';
  $('#nav').innerHTML = PAGES.map(([h,n]) => `<a href="#${h}" class="${h===page?'on':''}">${n}</a>`).join('');
  ({home, chrest, tasks, comics, workshop})[page](id);
  scrollTo(0,0);
}
const norm = x => x.toLowerCase().replace(/ё/g,'е');
$('#q').oninput = () => {
  const q = norm($('#q').value.trim()), list = q ? BOOKS.filter(b => norm(b.title+' '+b.author).includes(q)) : [];
  $('#found').hidden = !q;
  $('#found').innerHTML = list.length ? list.map(b=>`<a href="#chrest/${b.id}">${esc(b.title)}<small>${esc(b.author)} · ${b.grade} класс</small></a>`).join('') : '<p>Ничего не найдено</p>';
};
$('#q').onkeydown = e => { if (e.key==='Escape') $('#found').hidden = true; if (e.key==='Enter') { const a = $('#found a'); if (a && !$('#found').hidden) a.click() } };
$('#found').onclick = () => { $('#found').hidden = true; $('#q').value = '' };
addEventListener('click', e => { if (!e.target.closest('.search')) $('#found').hidden = true });
const setTheme = t => document.documentElement.dataset.theme = t;
setTheme(store.get('theme','dark'));
$('#theme').onclick = () => { const t = document.documentElement.dataset.theme==='dark' ? 'light' : 'dark'; setTheme(t); store.set('theme', t) };
addEventListener('hashchange', route); route();
