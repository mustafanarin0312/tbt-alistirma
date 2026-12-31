import {post} from './post'
export function mountQuiz(app,WEEKS,scores,account){

let S = null;

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids.filter(k => k !== null && k !== false));
  return e;
};
const btn = (text, onclick, cls = '') => el('button', {type: 'button', className: cls, onclick}, text);
const shuffle = a => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const best = (key,value) => {
  if(value!==undefined) scores[key]=Math.max(scores[key]??0,value);
  return scores[key]??null;
};
const show = (...nodes) => { app.replaceChildren(...nodes); window.scrollTo(0, 0); };
const all = () => WEEKS.flatMap(w => w.qs.map(q => ({w, q})));

function home() {
  S=null;
  const grid = el('div', {className: 'weeks'});
  for (const w of WEEKS) {
    const b = best(w.n);
    grid.append(el('button', {type: 'button', onclick: () => start(w.n + '. hafta', w.qs.map(q => ({w, q})), w.n)},
      el('b', {}, w.n + '. Hafta'), w.title, el('small', {}, b === null ? '20 soru' : 'En iyi sonucun: ' + b + ' / 20')));
  }
  show(el('h1', {}, 'Temel Bilgi Teknolojileri · Alıştırma'),
    el('p', {className: 'soft'}, 'Bir hafta seç. Her cevaptan sonra açıklamasını görürsün; istediğin kadar tekrar çözebilirsin.'),
    grid,
    el('div', {className: 'row'}, btn('Tüm haftalardan karışık 20 soru', () => start('Karışık', shuffle(all()).slice(0, 20), null), 'go')));
}

function start(name, items, key) {
  S = {id: crypto.randomUUID(), name, items, key, list: shuffle(items), i: 0, wrong: []};
  question();
}

function tableOf(w) {
  const head = el('tr', {}, el('th'), ...w.table[0].map((_, i) => el('th', {}, String.fromCharCode(65 + i))));
  const rows = w.table.map((r, i) => el('tr', {}, el('th', {}, String(i + 1)), ...r.map(c => el('td', {}, c))));
  return el('div', {className: 'tbl'}, el('div', {}, w.caption), el('table', {}, head, ...rows));
}

function question() {
  const {w, q} = S.list[S.i];
  const order = shuffle([0, 1, 2, 3, 4]);
  const labels = [];
  let picked = null;
  const status = el('p',{role:'alert'});
  const check = btn('Cevabımı kontrol et', async () => {
    const attempt=S;
    check.disabled=true;
    labels.forEach(({input})=>input.disabled=true);
    status.textContent='Kaydediliyor…';
    const plan=S.list.map(({w,q})=>w.n+'-'+(w.qs.indexOf(q)+1));
    try {
      await post('answer',{account,id:S.id,week:S.key??0,mode:S.key?'weekly':S.name==='Karışık'?'mixed':'review',plan,index:S.i,picked});
    } catch(e){
      status.textContent='Cevap kaydedilemedi. Bağlantını kontrol edip tekrar dene.';
      check.disabled=false;
      return;
    }
    if(S!==attempt || !card.isConnected)return;
    status.remove();
    const ok = picked === q.a;
    if (!ok) S.wrong.push({w, q, picked});
    labels.forEach(({label, input, idx}) => {
      input.disabled = true;
      if (idx === q.a) label.classList.add('right');
      else if (idx === picked) label.classList.add('wrong');
    });
    const fb = ok
      ? el('div', {className: 'fb ok'}, el('strong', {}, '✓ Tebrikler, doğru cevap!'), el('p', {}, q.w))
      : el('div', {className: 'fb bad'}, el('strong', {}, '✗ Bu cevap doğru değil.'),
          el('p', {}, el('b', {}, 'Seçtiğin “' + q.o[picked] + '” neden yanlış: '), q.x[picked]),
          el('p', {}, el('b', {}, 'Doğru cevap: ' + q.o[q.a] + '. '), q.w));
    const next = btn(S.i + 1 < S.list.length ? 'Sonraki soru' : 'Sonucu gör',
      () => { S.i++; S.i < S.list.length ? question() : result(); }, 'go');
    check.replaceWith(next);
    card.append(fb);
    next.focus({preventScroll: true});
    fb.scrollIntoView({block: 'nearest'});
  }, 'go');
  check.disabled = true;

  const card = el('div', {className: 'card'}, q.t && tableOf(w), el('h2', {}, q.s));
  order.forEach((idx, pos) => {
    const input = el('input', {type: 'radio', name: 'c', onchange: () => { picked = idx; check.disabled = false; }});
    const label = el('label', {className: 'opt'}, input, el('span', {}, 'ABCDE'[pos] + ') ' + q.o[idx]));
    labels.push({label, input, idx});
    card.append(label);
  });

  const bar = el('i');
  bar.style.width = (100 * S.i / S.list.length) + '%';
  show(el('p', {className: 'soft'}, S.name + ' · Soru ' + (S.i + 1) + ' / ' + S.list.length),
    el('div', {className: 'bar'}, bar), card,
    el('div', {className: 'row'}, check, btn('Ana sayfa', home)),status);
}

function result() {
  const total = S.list.length, right = total - S.wrong.length;
  const full = S.list.length === S.items.length;
  if (S.key !== null && full && total === 20) best(S.key, right);
  const msg = right === total ? 'Tebrikler, hepsini doğru yaptın!'
    : right >= total * 0.7 ? 'Tebrikler, iyi bir sonuç. Yanlışlarını da gözden geçir.'
    : 'Açıklamaları inceleyip bir kez daha dene.';
  const list = S.wrong.map(({q, picked}) => el('div', {className: 'card', style: 'margin-top:10px'},
    el('h2', {}, q.s),
    el('p', {}, el('b', {}, 'Senin cevabın: ' + q.o[picked] + '. '), q.x[picked]),
    el('p', {}, el('b', {}, 'Doğru cevap: ' + q.o[q.a] + '. '), q.w)));
  const wrongItems = S.wrong.map(({w, q}) => ({w, q}));
  const {name, items, key} = S;
  show(el('p', {className: 'soft'}, name + ' · Sonuç'),
    el('p', {className: 'score'}, right + ' / ' + total),
    el('h2', {}, msg),
    el('div', {className: 'row'},
      btn('Tekrar çöz', () => start(name, items, key), 'go'),
      wrongItems.length > 0 && btn('Yalnızca yanlışlarımı çöz', () => start(name.replace(' (yanlışlar)', '') + ' (yanlışlar)', wrongItems, null)),
      btn('Ana sayfa', home)),
    ...list);
}

home();
}
