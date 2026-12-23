/* Contenido local de TAYULABS. El español se conserva siempre en el HTML original. */
(() => {
  'use strict';
  if (document.getElementById('tayu-language')) return;
  const source = document.currentScript;
  const catalog = new URL(source.dataset.catalog + '.json', source.src);
  catalog.search = new URL(source.src).search;
  const key = 'tayulabs.language';
  const names = {es:'Español', en:'English', 'pt-BR':'Português (Brasil)'};
  const labels = {es:'Idioma', en:'Language', 'pt-BR':'Idioma'};
  const normalize = text => text.trim().replace(/\s+/g, ' ');
  const code = value => ({es:'es', en:'en', pt:'pt-BR', 'pt-br':'pt-BR'})[value?.toLowerCase()];
  const mark = document.querySelector('.navbar-brand .navbar-logo, .tb-sitebar .tb-wrap > a:first-child, .hero > img.brandLogo');
  if (!mark) return;
  if (mark.classList.contains('brandLogo')) {
    const group = document.createElement('div');
    group.className = 'tayu-language-brand';
    mark.before(group);
    group.append(mark);
  }
  const picker = document.createElement('label');
  picker.id = 'tayu-language';
  picker.translate = false;
  picker.innerHTML = `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">
    <circle cx="12" cy="12" r="9.6"/><ellipse cx="12" cy="12" rx="4.35" ry="9.6"/><path d="M2.4 12h19.2"/></svg>
    <b aria-hidden="true">ES</b>
    <svg aria-hidden="true" width="9" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6"><path d="M1 1l4 4 4-4"/></svg>
    <select aria-label="Idioma"></select>`;
  const select = picker.querySelector('select');
  for (const [lang, name] of Object.entries(names)) {
    const option = new Option(name, lang);
    option.lang = lang;
    select.add(option);
  }
  mark.after(picker);

  let current = 'es', request = 0, ready;
  let entries = {};
  const backup = new WeakMap();
  const ignore = 'script,style,noscript,template,svg,textarea,[translate="no"],[contenteditable="true"],.tayu-typewriter,#tayu-navidad,#tayu-halloween-overlay';
  const attrs = ['alt','placeholder','aria-label','title','data-form-title'];
  const tr = raw => {
    if (current === 'es' || !raw) return raw;
    const text = normalize(raw);
    const translation = Object.hasOwn(entries, text) && entries[text][current === 'en' ? 0 : 1];
    if (translation) return raw.slice(0,raw.indexOf(raw.trim())) + translation + raw.slice(raw.trimEnd().length);
    const summary = text.match(/^Se identificaron (\d+) soluciones, (\d+) sensores\/equipos y (\d+) tecnologías aplicables para mejorar sus procesos\.$/);
    if (summary) {
      const [,solutions,equipment,technologies] = summary;
      return current === 'en'
        ? `Recommendations for your processes — solutions: ${solutions}, sensors/equipment: ${equipment}, technologies: ${technologies}.`
        : `Recomendações para seus processos — soluções: ${solutions}, sensores/equipamentos: ${equipment}, tecnologias: ${technologies}.`;
    }
    return raw;
  };

  // Se conserva cada nodo para no perder campos editados, eventos ni la posición de lectura.
  function update(node, attr, fn) {
    const value = attr ? node.getAttribute(attr) : node.data;
    if (!value) return;
    const prev = backup.get(node)?.get(attr);
    const original = prev && prev.last === value ? prev.original : value;
    const next = fn(original);
    if (next === value) return;
    if (!backup.has(node)) backup.set(node,new Map());
    backup.get(node).set(attr, {original, last: next});
    if (attr) node.setAttribute(attr,next);
    else node.data = next;
  }

  function links(href) {
    if (current === 'es' || href.startsWith('#') || !/^(https?:|\/|\.|[a-z0-9-]+(\.html|\/))/i.test(href)) return href;
    let url;
    try { url = new URL(href,document.baseURI); } catch { return href; }
    const local = u => (u.origin === location.origin || u.hostname === 'tayulabs.com') &&
      /^\/(?:blog\/)?(?!cloud-|google)[a-z0-9-]*?(?:\.html)?$/i.test(u.pathname);
    const withLang = target => {
      target.searchParams.set('lang',current);
      return target.href;
    };
    if (local(url)) return withLang(url);
    if (['wa.me','api.whatsapp.com'].includes(url.hostname) && url.searchParams.has('text')) {
      const msg = tr(url.searchParams.get('text')).replace(/https:\/\/tayulabs\.com\/blog\/[\w-]+\.html$/, s => withLang(new URL(s)));
      url.searchParams.set('text',msg);
      return url.href;
    }
    if (url.hostname.endsWith('.linkedin.com') && url.searchParams.has('url')) {
      try {
        const target = new URL(url.searchParams.get('url'));
        if (local(target)) {
          url.searchParams.set('url',withLang(target));
          return url.href;
        }
      } catch { return href; }
    }
    return href;
  }

  function apply(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.data.trim()) update(node,'',tr);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches(ignore)) return;
    for (const attr of attrs) if (node.hasAttribute(attr)) update(node,attr,tr);
    if (node.matches('meta[name="description"],meta[property="og:title"],meta[property="og:description"],meta[name="twitter:title"],meta[name="twitter:description"]')) update(node,'content',tr);
    if (node.matches('a[href]:not(#wa)')) update(node,'href',links);
    if (node.hasAttribute('data-share')) update(node,'data-share',links);
    if (node.matches('.tb-date[data-iso]')) {
      const date = new Date(node.dataset.iso+'T12:00:00');
      if (Number.isFinite(date.getTime())) {
        const label = date.toLocaleDateString(current === 'es' ? 'es-EC' : current,{day:'numeric',month:'short',year:'numeric'});
        if (node.textContent !== label) node.textContent = label;
      }
      return;
    }
    for (const child of node.childNodes) apply(child);
  }

  // Las tarjetas del blog, el consentimiento y los resultados del diagnóstico se insertan después.
  const observer = new MutationObserver(records => {
    for (const change of records) {
      const parent = change.target.nodeType === 1 ? change.target : change.target.parentElement;
      if (!parent || parent.closest(ignore)) continue;
      if (change.type === 'attributes' || parent.classList.contains('tb-date')) apply(parent);
      else for (const node of change.addedNodes) apply(node);
    }
  });
  function render(lang) {
    observer.disconnect();
    current = lang;
    document.documentElement.lang = lang;
    select.value = lang;
    select.setAttribute('aria-label',labels[lang]);
    picker.title = labels[lang] + ' · ' + names[lang];
    picker.querySelector('b').textContent = lang.slice(0,2).toUpperCase();
    apply(document.head);
    apply(document.body);
    if (lang !== 'es') observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['alt']});
    document.dispatchEvent(new CustomEvent('tayu:language',{detail:{lang,t:tr}}));
    const search = document.getElementById('tb-search');
    if (search?.value) search.dispatchEvent(new Event('input'));
  }
  // Otros componentes pueden localizar también las cadenas que generan fuera del DOM.
  window.tayuI18n = Object.freeze({t:tr, get lang(){ return current; }});
  const selected = () => {
    const explicit = code(new URL(location.href).searchParams.get('lang'));
    if (Object.hasOwn(names,explicit)) return explicit;
    try { return code(localStorage.getItem(key)) || 'es'; } catch { return 'es'; }
  };
  async function change(lang, user = false) {
    if (!Object.hasOwn(names,lang)) lang = 'es';
    const turn = ++request;
    document.getElementById('tayu-language-error')?.remove();
    picker.setAttribute('aria-busy','true');
    if (lang !== 'es') {
      try {
        ready ??= fetch(catalog).then(r => {
          if (!r.ok) throw Error('Missing catalog');
          return r.json();
        });
        entries = await ready;
      } catch {
        ready = null;
        if (turn !== request) return;
        const message = document.createElement('div');
        message.id = 'tayu-language-error';
        message.setAttribute('role','alert');
        message.lang = lang;
        message.textContent = lang === 'en' ? 'English could not load. Please try again.' : 'Não foi possível carregar o português. Tente de novo.';
        document.body.append(message);
        select.value = current;
        picker.removeAttribute('aria-busy');
        return;
      }
    }
    if (turn !== request) return;
    render(lang);
    picker.removeAttribute('aria-busy');
    if (user || new URL(location.href).searchParams.has('lang')) {
      try { localStorage.setItem(key,lang); } catch { /* Se conserva el idioma en los enlaces. */ }
    }
    if (user) {
      const url = new URL(location.href);
      url.searchParams.set('lang',lang);
      history.replaceState(history.state,'',url);
    }
  }
  select.addEventListener('change',() => change(select.value,true));
  window.addEventListener('pageshow', e => { if (e.persisted) change(selected()); });
  window.addEventListener('popstate', () => { if (selected() !== current) change(selected()); });
  change(selected());
})();
