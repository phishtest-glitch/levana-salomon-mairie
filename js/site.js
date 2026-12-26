(() => {
  'use strict';
  const $ = id => document.getElementById(id), racine = document.documentElement;

  /* ── Compte à rebours ── */
  const but = new Date(DATE_COMPTE).getTime(), cases = { j: [], h: [], m: [], s: [] };
  document.querySelectorAll('[data-c]').forEach(e => cases[e.dataset.c].push(e));
  function tic() {
    const r = Math.max(0, Math.floor((but - Date.now()) / 1000));
    const v = { j: Math.floor(r / 86400), h: Math.floor(r / 3600) % 24, m: Math.floor(r / 60) % 60, s: r % 60 };
    for (const k in cases) for (const e of cases[k]) if (e.textContent !== String(v[k])) e.textContent = v[k];
  }
  tic(); setInterval(tic, 1000);

  /* ── Musique : lancée dans le clic lui-même, sinon le téléphone la bloque ── */
  const son = $('musique'), bSon = $('son'); son.src = MUSIQUE;
  let absente = false; son.addEventListener('error', () => { absente = true; bSon.hidden = true; });
  const etat = () => { bSon.classList.toggle('muet', son.paused); bSon.setAttribute('aria-label', son.paused ? 'Lancer la musique' : 'Couper la musique'); };
  son.addEventListener('play', etat); son.addEventListener('pause', etat);
  const joue = () => { const p = son.play(); if (p) p.catch(etat); };
  bSon.addEventListener('click', () => son.paused ? joue() : son.pause());
  let reprendre = false;                                  // silence quand on quitte la page
  document.addEventListener('visibilitychange', () => { if (document.hidden) { reprendre = !son.paused; son.pause(); } else if (reprendre) joue(); });

  /* ── Ouverture ── */
  Enveloppe.prepare();
  let ouvert = false;
  function ouvrir() {
    if (ouvert) return; ouvert = true;
    joue(); window.scrollTo(0, 0);
    Enveloppe.ouvre(() => { racine.classList.remove('ferme'); if (!absente) bSon.hidden = false; etat(); petales(); }, () => { observe(); });
  }
  $('enveloppe').addEventListener('click', ouvrir);

  function petales() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const z = document.querySelector('.petales'), petit = innerWidth < 700, a = Math.random;
    const seme = (n, retard, sansFin) => { for (let i = 0; i < n; i++) {
      const p = document.createElement('i'), h = a(), or = !sansFin && h > .85;
      p.className = (or ? 'or' : h > .64 ? 'feuille' : h > .34 ? 'blanc' : '') + (sansFin ? ' sans-fin' : '');
      p.style.cssText = `left:${a() * 100}%;width:${or ? 5 + a() * 5 : 13 + a() * 15}px;--d:${(sansFin ? 10 : 5) + a() * 6}s;--r:${a() * retard}s;--x:${(a() - .5) * 260}px;--a:${(a() - .5) * 700}deg`;
      if (!sansFin) p.addEventListener('animationend', () => p.remove()); z.append(p);
    } };
    seme(petit ? 26 : 46, 1.2); seme(petit ? 14 : 24, 6); seme(petit ? 5 : 9, 14, true);   // la pluie, puis quelques pétales qui continuent
  }

  /* ── Broderies qui se dévoilent, barre du haut ── */
  function observe() {
    const v = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('cousu'); v.unobserve(e.target); } }), { threshold: .22 });
    document.querySelectorAll('.broderie').forEach(e => v.observe(e));
  }
  new IntersectionObserver(l => $('barre').classList.toggle('vue', !l[0].isIntersecting), { rootMargin: '-45% 0px 0px 0px' }).observe($('accueil'));

  /* ── Menu ── */
  const menu = $('menu'), bMenu = $('ouvre-menu');
  function bascule(o) { racine.classList.toggle('menu-ouvert', o); menu.inert = !o; menu.setAttribute('aria-hidden', !o); bMenu.setAttribute('aria-expanded', o); (o ? $('ferme-menu') : bMenu).focus({ preventScroll: true }); }
  bMenu.addEventListener('click', () => bascule(true)); $('ferme-menu').addEventListener('click', () => bascule(false));
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => bascule(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && racine.classList.contains('menu-ouvert')) bascule(false); });

  /* ── Calendrier : fichier .ics (iPhone, Mac, Outlook), Google Agenda sur Android ── */
  const AGENDA = {
    mairie: ['Mairie – Levana & Salomon', '20270218T130000Z/20270218T140000Z', 'Mairie du 19e arrondissement, 5-7 place Roger Madec, 75019 Paris'],
  };
  if (/Android/i.test(navigator.userAgent) || self !== top) document.querySelectorAll('[data-cal]').forEach(a => {
    const [t, d, l] = AGENDA[a.dataset.cal];
    a.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(t) + '&dates=' + d + '&location=' + encodeURIComponent(l); a.target = '_blank'; a.rel = 'noopener';
  });

  /* ── Confettis : pétales verts, blancs et éclats dorés, quand l'invité vient ── */
  function fete() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas'), x = c.getContext('2d'), e = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, a = Math.random;
    c.id = 'fete'; c.width = W * e; c.height = H * e; document.body.append(c); x.scale(e, e);
    const tons = ['#7e9470', '#c6cfa9', '#ffffff', '#9fae80', '#e3ebcd', '#dba95c', '#fffbf0', '#a5b286'], v = Math.sqrt(H) * .62;
    const g = Array.from({ length: W < 700 ? 130 : 220 }, (_, i) => { const d = i % 2, t = (d ? -1 : 1) * (.25 + a() * .75), f = v * (.62 + a() * .75);
      return { x: d ? W + 8 : -8, y: H * .78, vx: t * W * .0125 * (.5 + a()), vy: -f, r: a() * 6, vr: (a() - .5) * .3, l: 6 + a() * 9, k: a() * 6, c: tons[i % tons.length], or: i % tons.length === 5, dep: a() * 260 }; });
    let t0 = 0, av = 0;
    requestAnimationFrame(function image(n) {
      t0 = t0 || n; const t = n - t0, dt = Math.min(2.2, av ? (n - av) / 16.7 : 1); av = n; x.clearRect(0, 0, W, H);
      for (const p of g) { if (t < p.dep) continue; p.vy += .30 * dt; p.vx *= 1 - .012 * dt; if (p.vy > 3.1) p.vy = 3.1; p.x += (p.vx + Math.sin(t / 420 + p.k) * .9) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        x.save(); x.globalAlpha = Math.max(0, Math.min(1, (5600 - t) / 900)); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, .35 + .65 * Math.abs(Math.cos(t / 260 + p.k))); x.fillStyle = p.c; x.shadowColor = 'rgba(84,84,52,.28)'; x.shadowBlur = 2;
        x.beginPath(); if (p.or) x.rect(-p.l * .3, -p.l * .3, p.l * .6, p.l * .6); else { x.moveTo(0, p.l * .7); x.bezierCurveTo(-p.l, 0, -p.l * .55, -p.l * .9, 0, -p.l * .62); x.bezierCurveTo(p.l * .55, -p.l * .9, p.l, 0, 0, p.l * .7); } x.fill(); x.restore(); }
      if (t < 5600) requestAnimationFrame(image); else c.remove();
    });
  }

  /* ── Numéros de téléphone ── */
  for (const [nom, numero] of TELEPHONES) {
    const a = document.createElement('a'), t = document.createElement('span'); a.className = 'bouton clair'; a.href = 'tel:' + numero.replace(/[^+\d]/g, '');
    a.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6.500 3.500h3l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200Z"/></svg>';
    t.textContent = [nom, numero].filter(Boolean).join(' : '); a.append(t); $('numeros').append(a); $('contact').hidden = false;
  }

  /* ── Réponse ── */
  const f = $('formulaire'), alerte = $('alerte'), bEnv = $('envoyer');
  document.querySelectorAll('fieldset[data-ev]').forEach(b => {
    const k = b.dataset.ev;
    const options = Array.from({ length: 15 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
    b.insertAdjacentHTML('beforeend', `<div class="choix"><label><input type="radio" name="${k}" id="${k}-oui" value="oui">Oui</label><label><input type="radio" name="${k}" id="${k}-non" value="non">Non</label></div>
      <label class="combien" for="${k}-nb">Nombre de personnes<select id="${k}-nb">${options}</select></label>`);
    b.addEventListener('change', () => { b.classList.remove('manque'); b.classList.toggle('oui-la', $(k + '-oui').checked); });
  });
  const nb = k => $(k + '-oui') && $(k + '-oui').checked ? +$(k + '-nb').value : 0;
  const dis = m => { alerte.textContent = m; alerte.hidden = !m; };
  f.addEventListener('input', e => { e.target.classList.remove('faux'); dis(''); });

  f.addEventListener('submit', async e => {
    e.preventDefault(); dis('');
    let premier = null;
    for (const c of [$('f-nom'), $('f-prenom')]) if (!c.value.trim()) { c.classList.add('faux'); premier = premier || c; }
    for (const b of f.querySelectorAll('fieldset[data-ev]')) if (!b.querySelector('input:checked')) { b.classList.add('manque'); premier = premier || b.querySelector('input'); }
    if (premier) { dis('Indiquez votre nom, votre prénom et une réponse pour chaque moment.'); premier.focus(); return; }
    if (!SCRIPT_URL) { dis("Le formulaire n'est pas encore relié à Google Sheet : ajoutez le lien dans js/config.js."); return; }

    bEnv.disabled = true; bEnv.textContent = 'Envoi en cours…';
    const arret = new AbortController(), minuteur = setTimeout(() => arret.abort(), 25000);
    try {
      // text/plain : Google renvoie alors sa réponse, on sait si la ligne est vraiment écrite
      const r = await fetch(SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: arret.signal, body: JSON.stringify({
        site: SITE, nom: $('f-nom').value.trim(), prenom: $('f-prenom').value.trim(), mairie: nb('mairie'), houppa: nb('houppa'), soiree: nb('soiree'), message: $('f-message').value.trim() }) });
      const d = await r.json(); if (d.status !== 'ok') throw new Error(d.detail);
      const vient = nb('mairie') + nb('houppa') + nb('soiree') > 0;
      $('merci').querySelector('p:last-child').textContent = vient ? 'Merci de vous joindre à nous pour célébrer cette belle étape de notre vie, בעזרת השם (Béézrat Hachem) !' : 'Votre réponse est bien enregistrée. Vous allez nous manquer.';
      $('merci-nom').textContent = $('f-prenom').value.trim(); f.hidden = true; $('merci').hidden = false; $('merci').focus({ preventScroll: true }); $('merci').scrollIntoView({ block: 'center' }); if (vient) fete();
    } catch (err) {
      dis("Votre réponse n'a pas pu être envoyée. Vérifiez votre connexion et réessayez.");
    } finally { clearTimeout(minuteur); bEnv.disabled = false; bEnv.textContent = 'Envoyer ma réponse'; }
  });
})();
