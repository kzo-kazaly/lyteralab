// Gemini (Google AI) для Мастерской. Ключ хранится только в этом браузере (localStorage).
// Запросы идут напрямую из браузера в generativelanguage.googleapis.com.
const AI = {
  url: 'https://generativelanguage.googleapis.com/v1beta/',
  mem: null,
  cfg() {
    const c = { key:'', model:'gemini-3.6-flash', temp:1, ...(AI.mem || store.get('gemini', {})) };
    if (c.model === 'gemini-flash-latest' || c.model === 'gemini-3.5-flash') c.model = 'gemini-3.6-flash';
    return c;
  },
  save(c) { AI.mem = { ...AI.cfg(), ...c }; store.set('gemini', AI.mem) },
  ready() { return !!AI.cfg().key },
  system: 'Ты — опытный и доброжелательный учитель русского языка и литературы. Отвечай по-русски, ясно и по делу, ' +
    'опирайся на текст произведения, приводи примеры и цитаты, если уверен в них. Если не уверен в факте — так и скажи, не выдумывай. ' +
    'Используй простую разметку Markdown: заголовки ###, **жирный**, списки.',

  error(status, body) {
    const m = (body && body.error && body.error.message) || '';
    if (/location is not supported/i.test(m)) return 'Google не поддерживает твой регион для Gemini API (нужен VPN).';
    if (/API key/i.test(m)) return 'Ключ Gemini не подходит. Проверь его в настройках ИИ.';
    if (status === 403) return 'Доступ запрещён (403). Проверь, что ключ активен и Gemini API включён. ' + m;
    if (status === 404) return 'Модель не найдена. Выбери другую модель в настройках ИИ (кнопка «Проверить ключ» покажет список).';
    if (status === 429) return 'Лимит запросов исчерпан (429). Подожди минуту или выбери другую модель.';
    if (status >= 500) return 'Сервер Gemini временно недоступен (' + status + '). Попробуй ещё раз.';
    return 'Ошибка ' + status + (m ? ': ' + m : '');
  },

  // Потоковый ответ: onText(весь текст на данный момент). Возвращает итоговый текст.
  async ask({ contents, system = AI.system, json = false, onText, signal }) {
    const c = AI.cfg();
    if (!c.key) throw new Error('Сначала введи ключ Gemini API в настройках ИИ.');
    const body = { contents, system_instruction: { parts: [{ text: system }] }, generationConfig: {} };
    if (+c.temp !== 1) body.generationConfig.temperature = +c.temp;
    if (json) body.generationConfig.responseMimeType = 'application/json';
    let stream = !!onText && !json && !AI.noStream;
    const go = st => fetch(`${AI.url}models/${encodeURIComponent(c.model || 'gemini-3.6-flash')}:${st ? 'streamGenerateContent?alt=sse' : 'generateContent'}`, {
      method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key }, body: JSON.stringify(body)
    });
    let res;
    try { res = await go(stream) }
    catch (e) {
      if (e.name === 'AbortError') throw e;
      if (!stream) throw new Error('Нет связи с Gemini. Проверь интернет, VPN и ключ.');
      AI.noStream = true; stream = false;   // ағынды режим өтпесе — бір жолғы жауапқа ауысамыз
      try { res = await go(false) } catch (e2) { if (e2.name === 'AbortError') throw e2; throw new Error('Нет связи с Gemini. Проверь интернет, VPN и ключ.') }
    }
    if (!res.ok) { let b = null; try { b = await res.json() } catch {} throw new Error(AI.error(res.status, b)) }
    const pick = d => (d.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
    const blocked = d => d.promptFeedback?.blockReason || (d.candidates?.[0]?.finishReason === 'SAFETY' ? 'SAFETY' : '');
    if (!stream) {
      const d = await res.json(); const t = pick(d).trim();
      if (!t) throw new Error('Gemini не дал ответа (' + (blocked(d) || d.candidates?.[0]?.finishReason || 'причина неизвестна') + '). Измени запрос или модель.');
      if (onText) onText(t);
      return t;
    }
    const reader = res.body.getReader(), dec = new TextDecoder();
    let buf = '', text = '', why = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        try { const d = JSON.parse(line.slice(5)); text += pick(d); why = why || blocked(d); onText(text) } catch {}
      }
    }
    if (!text) throw new Error('Gemini не дал ответа (' + (why || 'пустой ответ') + '). Измени запрос или модель.');
    return text;
  },

  async models(key) {
    let res;
    try { res = await fetch(AI.url + 'models?pageSize=1000', { headers: { 'x-goog-api-key': key } }) }
    catch { throw new Error('Нет связи с Gemini. Проверь интернет, VPN и ключ.') }
    if (!res.ok) { let b = null; try { b = await res.json() } catch {} throw new Error(AI.error(res.status, b)) }
    const d = await res.json();
    return (d.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') )
      .map(m => ({ id: m.name.replace('models/', ''), name: m.displayName || m.name }));
  }
};

// Маленький и безопасный Markdown → HTML (сначала экранируем всё)
function md(src) {
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const out = []; let list = null;
  const close = () => { if (list) { out.push(`</${list}>`); list = null } };
  for (const raw of String(src).split('\n')) {
    const l = raw.trimEnd(); let m;
    if (!l.trim()) { close(); continue }
    if ((m = l.match(/^#{1,6}\s+(.*)/))) { close(); out.push(`<h4>${inline(m[1])}</h4>`); continue }
    if ((m = l.match(/^\s*[-*•]\s+(.*)/))) { if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul' } out.push(`<li>${inline(m[1])}</li>`); continue }
    if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol' } out.push(`<li>${inline(m[1])}</li>`); continue }
    if ((m = l.match(/^>\s?(.*)/))) { close(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue }
    close(); out.push(`<p>${inline(l)}</p>`);
  }
  close();
  return out.join('');
}

// Сведения о произведении для ИИ
function bookInfo(b) {
  if (!b) return '';
  const c = CONTENT[b.id] || {};
  return `Произведение: «${b.title}», автор: ${b.author}, изучается в ${b.grade} классе.` + (c.d ? `\nКратко: ${c.d}` : '');
}

// Панель настроек ключа
function aiSettings(open) {
  const c = AI.cfg();
  return `<details class="box ai-set noprint" id="aiset" ${open || !c.key ? 'open' : ''}>
  <summary><span class="ai-dot ${c.key ? 'ok' : ''}"></span><b>ИИ-помощник Gemini</b> <small>${c.key ? 'ключ сохранён · ' + esc(c.model) : 'введи API-ключ, чтобы включить ИИ'}</small></summary>
  <div class="ai-grid">
    <label>Ключ Gemini API<span class="ai-key"><input type="password" id="aikey" value="${esc(c.key)}" placeholder="AIza…" autocomplete="off" spellcheck="false"><button class="mini" id="aieye" type="button" aria-label="Показать ключ">👁</button></span></label>
    <label>Модель<input type="text" id="aimodel" list="aimodels" value="${esc(c.model)}" spellcheck="false"><datalist id="aimodels"><option value="gemini-3.6-flash"><option value="gemini-3.5-flash"><option value="gemini-3.5-flash-lite"><option value="gemini-2.5-flash"></datalist></label>
    <label>Творчество ответа: <span id="aitv">${c.temp}</span><input type="range" id="aitemp" min="0" max="1.5" step="0.1" value="${c.temp}"></label>
  </div>
  <div class="row"><button class="btn blue" id="aisave" type="button">Сохранить и проверить ключ</button><button class="btn" id="aidel" type="button">Удалить ключ</button>
  <a class="btn sun" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Получить ключ ↗</a></div>
  <p class="hint">Ключ хранится только в этом браузере и отправляется только в Google. Не показывай его другим.</p><p id="aimsg" role="status"></p></details>`;
}
function bindAiSettings(after) {
  const msg = t => $('#aimsg').textContent = t;
  $('#aieye').onclick = () => { const k = $('#aikey'); k.type = k.type === 'password' ? 'text' : 'password' };
  $('#aitemp').oninput = e => { $('#aitv').textContent = e.target.value; AI.save({ temp: +e.target.value }) };
  $('#aikey').oninput = e => AI.save({ key: e.target.value.trim() });
  $('#aimodel').oninput = e => AI.save({ model: e.target.value.trim() });
  $('#aisave').onclick = async () => {
    const key = $('#aikey').value.trim(), model = $('#aimodel').value.trim() || 'gemini-3.6-flash';
    if (!key) { msg('Вставь ключ.'); return }
    AI.save({ key, model, temp: +$('#aitemp').value });
    msg('Проверяем ключ…');
    try {
      const list = await AI.models(key);
      $('#aimodels').innerHTML = list.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
      const known = /latest$/.test(model) || list.some(m => m.id === model);
      AI.save({ key, model, temp: +$('#aitemp').value });
      store.set('gemini_models', list);
      msg(known ? `Ключ работает ✓ Доступно моделей: ${list.length}.` : `Ключ работает ✓, но модели «${model}» нет в списке — выбери другую в поле «Модель».`);
      if (known) setTimeout(after, 1200);
    } catch (e) { msg(e.message) }
  };
  $('#aidel').onclick = () => { AI.save({ key: '' }); after() };
  const saved = store.get('gemini_models', []);
  if (saved.length) $('#aimodels').innerHTML = saved.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
}

// Блок с ответом ИИ: run(prompt) показывает поток в #aiout
function aiOutput() { return `<div class="ai-out" id="aiout" hidden><div class="ai-text" id="aitext"></div><div class="row noprint"><button class="btn" id="aicopy" type="button">Скопировать ответ</button><button class="btn" id="aitalk" type="button">Обсудить ответ →</button><button class="btn" id="aistop" type="button" hidden>Остановить</button></div></div>` }
let aiCtl = null;
async function aiRun(contents, opts = {}) {
  const out = $('#aiout'), box = $('#aitext');
  if (!AI.ready()) { const s = $('#aiset'); if (s) { s.open = true; s.scrollIntoView({ behavior: 'smooth' }) } if ($('#aimsg')) $('#aimsg').textContent = 'Вставь ключ Gemini API сюда.'; return null }
  if (aiCtl) aiCtl.abort();
  const ctl = aiCtl = new AbortController();
  out.hidden = false; box.innerHTML = '<p class="ai-wait">Gemini думает…</p>'; $('#aistop').hidden = false;
  app.querySelectorAll('[data-ai]').forEach(b => b.disabled = true);
  try {
    const t = await AI.ask({ contents, signal: ctl.signal, json: opts.json, onText: opts.json ? null : x => box.innerHTML = md(x) });
    if (!opts.json) box.innerHTML = md(t) || '<p>Пустой ответ.</p>';
    out.dataset.text = t;
    return t;
  } catch (e) {
    if (e.name === 'AbortError') { box.insertAdjacentHTML('beforeend', '<p class="ai-wait">Остановлено.</p>'); return null }
    box.innerHTML = `<p class="ai-err">${esc(e.message)}</p>`; return null;
  } finally {
    if (aiCtl === ctl) aiCtl = null;
    if ($('#aistop')) $('#aistop').hidden = true;
    app.querySelectorAll('[data-ai]').forEach(b => b.disabled = false);
  }
}
function bindAiOutput(context) {
  $('#aistop').onclick = () => aiCtl && aiCtl.abort();
  $('#aicopy').onclick = () => navigator.clipboard.writeText($('#aiout').dataset.text || '').then(() => $('#aicopy').textContent = 'Скопировано ✓');
  // Переносим работу и ответ ИИ в обсуждение, чтобы продолжить разговор
  $('#aitalk').onclick = () => {
    const ans = $('#aiout').dataset.text; if (!ans) return;
    const { work, ask } = context();
    const b = BOOKS.find(x => x.title === work);
    const chat = store.get('chat', {}), key = b ? b.id : '_';
    chat[key] = [...(chat[key] || []), { role: 'user', text: ask }, { role: 'model', text: ans }];
    store.set('chat', chat);
    talkBook = key; tool = 'talk'; workshop();
  };
}

// Вкладка «Обсуждение с ИИ»
let talkBook = '_';
const TALK_CHIPS = ['О чём это произведение и в чём его главная мысль?', 'Опиши главного героя: характер, поступки, как он меняется', 'В чём главный конфликт?', 'Какие художественные средства использует автор? Приведи примеры', 'Задай мне 5 вопросов по произведению и проверь мои ответы', 'Поспорь со мной: предложи спорный тезис о произведении'];
function talkView() {
  const chat = store.get('chat', {})[talkBook] || [];
  const opts = `<option value="_">Свободная тема (без книги)</option>` + [5,6,7,8,9,10,11].map(g => `<optgroup label="${g} класс">${BOOKS.filter(b => b.grade === g).map(b => `<option value="${b.id}" ${b.id === talkBook ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</optgroup>`).join('');
  return `<section class="box talk">
  <div class="row" style="align-items:flex-end"><label style="flex:1 1 280px">Произведение для обсуждения<select id="tbook">${opts}</select></label><button class="btn" id="tnew" type="button">Новый разговор</button><button class="btn" id="tdl" type="button">Скачать (.txt)</button></div>
  <div class="msgs" id="msgs">${chat.length ? chat.map(m => `<div class="m ${m.role}">${m.role === 'user' ? esc(m.text).replace(/\n/g, '<br>') : md(m.text)}</div>`).join('') : `<p class="hint">Задай вопрос о произведении, поспорь с ИИ или попроси проверить твоё понимание.</p><div class="chips">${TALK_CHIPS.map((c, i) => `<button class="chip" data-chip="${i}" type="button">${esc(c)}</button>`).join('')}</div>`}</div>
  <form class="ask" id="tform"><textarea id="tq" placeholder="Напиши сообщение… (Enter — отправить, Shift+Enter — новая строка)" rows="2"></textarea><button class="btn blue" id="tsend" data-ai type="submit">Отправить</button></form>
  <p id="tmsg" class="ai-err" role="status"></p></section>`;
}
function bindTalk() {
  const all = () => store.get('chat', {});
  const list = () => all()[talkBook] || [];
  const put = l => { const c = all(); c[talkBook] = l; store.set('chat', c) };
  const scroll = () => { const m = $('#msgs'); m.scrollTop = m.scrollHeight };
  scroll();
  $('#tbook').onchange = e => { talkBook = e.target.value; workshop() };
  $('#tnew').onclick = () => { put([]); workshop() };
  $('#tdl').onclick = () => { const b = book(talkBook); download('obsuzhdenie.txt', (b ? `Обсуждение: ${b.title} (${b.author})\n\n` : '') + list().map(m => (m.role === 'user' ? 'Я: ' : 'Gemini: ') + m.text).join('\n\n')) };
  const send = async text => {
    text = text.trim(); if (!text) return;
    if (!AI.ready()) { $('#aiset').open = true; $('#tmsg').textContent = 'Сначала введи ключ Gemini API выше.'; return }
    $('#tmsg').textContent = '';
    const hist = [...list(), { role: 'user', text }]; put(hist);
    const box = $('#msgs');
    if (hist.length === 1) box.innerHTML = '';
    box.insertAdjacentHTML('beforeend', `<div class="m user">${esc(text).replace(/\n/g, '<br>')}</div><div class="m model" id="live"><p class="ai-wait">Gemini думает…</p></div>`);
    $('#tq').value = ''; scroll();
    const live = $('#live'); $('#tsend').disabled = true;
    const b = book(talkBook);
    try {
      const t = await AI.ask({
        system: AI.system + (b ? '\n\nТема разговора — ' + bookInfo(b) + '\nУчитывай возраст и класс ученика. Веди живое обсуждение: задавай встречные вопросы, если это помогает думать.' : ''),
        contents: hist.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
        onText: x => { live.innerHTML = md(x); scroll() }
      });
      put([...hist, { role: 'model', text: t }]);
      live.innerHTML = md(t); live.removeAttribute('id');
    } catch (e) { live.remove(); put(hist.slice(0, -1)); $('#tq').value = text; $('#tmsg').textContent = e.message }
    finally { if ($('#tsend')) $('#tsend').disabled = false; scroll() }
  };
  $('#tform').onsubmit = e => { e.preventDefault(); send($('#tq').value) };
  $('#tq').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send($('#tq').value) } };
  app.querySelectorAll('[data-chip]').forEach(el => el.onclick = () => send(TALK_CHIPS[+el.dataset.chip]));
}
