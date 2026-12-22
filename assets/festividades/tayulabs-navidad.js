/* TAYULABS · Navidad del 1 al 31 de diciembre en Ecuador continental. */
(function () {
  "use strict";

  const ID = "tayu-navidad";
  if (window.__tayuNavidadLoaded) return;
  window.__tayuNavidadLoaded = true;

  const stylesheet = document.currentScript.src.replace(/\.js(?=\?|$)/, ".css");
  const month = new Intl.DateTimeFormat("en-US", { timeZone: "America/Guayaquil", month: "numeric" });
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const small = window.matchMedia("(max-width: 767px)");

  function inSeason() {
    const query = new URLSearchParams(location.search);
    const mode = query.get("tayu_navidad");
    if (mode === "off" || query.get("tayu_halloween") === "preview") return false;
    return mode === "preview" || month.format(new Date()) === "12";
  }

  // Sprites locales. Ningún texto de la URL se incluye en el dibujo.
  const glint = '<path d="M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10Z"/>';
  const snowflake = Array.from({length: 6}, (_, n) =>
    `<path transform="rotate(${60 * n})" d="M0 0V-10M-3.1-7.7 0-5 3.1-7.7M-2-4 0-2 2-4"/>`
  ).join("");

  // Las agujas forman una ramita que se repite en varias capas y tonos.
  function greenery(inset) {
    let needles = '<path stroke="currentColor" stroke-width="2" d="M-4 0H94"/>';
    for (let i = 0; i < 18; i++) {
      const x = i * 4.8, length = 21 - i * 0.6;
      const y = (1 - i / 23) * (14 + 4 * Math.sin(i * 2));
      needles += `<path d="M${x} 0 q5 -7 ${length} ${-y} q-7 10 ${-length} ${y}
        m2 0 q8 2 ${length} ${y} q-14 -3 ${-length} ${-y}" opacity="${i%3 ? 1 : 0.75}"/>`;
    }
    const twigs = [
      [-5, -4, 68, 0.88], [0, 1, 31, 0.76], [14, -6, 15, 1], [77, -7, 14, 1.04],
      [144, -4, 8, 1], [216, -5, 5, 1], [277, -3, 7, 0.73], [1, 0, 48, 0.85],
      [48, 1, 13, 0.94], [115, 1, 8, 0.92], [186, 0, 7, 0.74], [250, 0, 5, 0.84],
      [-8, 0, 77, 1.15], [3, 1, 28, 0.92], [10, 4, 4, 0.85], [73, 1, 0, 1],
      [132, -4, 9, 1], [192, -2, 2, 0.95], [262, 1, 1, 0.7]
    ].map(([x,y,angle,scale],i) =>
      `<use href="#tn-twig" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"
        color="${i < 7 ? '#0a4035' : i < 13 ? '#09614a' : '#218055'}"/>`
    ).join("");
    return `<svg viewBox="0 0 350 112" class="tn-pine tn-left">
      <defs>
        <g id="tn-twig" fill="currentColor">${needles}</g>
        <radialGradient id="tn-ruby" cx=".31" cy=".23" r=".78">
          <stop stop-color="#ffaca0"/><stop offset=".32" stop-color="#fa3a3b"/>
          <stop offset=".77" stop-color="#be0926"/><stop offset="1" stop-color="#780d28"/>
        </radialGradient>
        <radialGradient id="tn-gold" cx=".3" cy=".22" r=".8">
          <stop stop-color="#fffdd7"/><stop offset=".40" stop-color="#ffd66a"/>
          <stop offset=".86" stop-color="#df871a"/><stop offset="1" stop-color="#a54a10"/>
        </radialGradient>
        <g id="tn-berries" fill="url(#tn-ruby)">
          <circle cx="-5" cy="0" r="5"/><circle cx="2" cy="6" r="5.4"/><circle cx="6" cy="-4" r="5"/>
        </g>
        <g id="tn-corner">
          <g transform="translate(${inset ? -74 : 0} 0)">
            ${twigs}
            <use href="#tn-berries" x="22" y="34"/><use href="#tn-berries" x="76" y="13"/>
            <use href="#tn-berries" transform="translate(175 8) scale(.84)"/>
            <use href="#tn-berries" transform="translate(248 6) scale(.6)"/>
            <g fill="#ffeab0">
              <g transform="translate(7 66) scale(.68)">${glint}</g>
              <g transform="translate(111 15) scale(.75)">${glint}</g>
              <g transform="translate(211 8) scale(.55)">${glint}</g>
            </g>
          </g>
          <path stroke="#efbf63" stroke-width="1.4" d="M134 10V22"/>
          <g transform="translate(${inset ? 192 : 0} 0)">
            <path stroke="#efbf63" stroke-width="1.4" d="${inset ? 'M21 9V71M50 6V41' : 'M21 42V71M50 21V41'}"/>
            <path fill="#ecac3d" d="M16 76V69H26V76M46 41V37H54V41Z"/>
            <circle cx="21" cy="89" r="15" fill="url(#tn-ruby)"/>
            <path fill="none" stroke="#ffdd89" stroke-width="1.7" d="M6 87 Q21 99 36 87 M8 94 Q21 103 34 94"/>
            <ellipse cx="15.5" cy="82" rx="3.3" ry="2.2" fill="#fff" opacity=".72" transform="rotate(-35 15.5 82)"/>
            <circle cx="50" cy="50" r="10.6" fill="url(#tn-gold)"/>
          </g>
          <path d="M134 19l3.4 6.4 7.2 1.1-5.2 5 .9 7.3-6.3-3.4-6.5 3.4 1.1-7.3-5.3-5 7.3-1.1Z" fill="url(#tn-gold)"/>
        </g>
      </defs>
      <use href="#tn-corner"/>
    </svg>
    <svg viewBox="0 0 350 112" class="tn-pine tn-right"><use href="#tn-corner"/></svg>`;
  }

  function lights(width) {
    const scale = small.matches ? 0.62 : 1;
    const size = width / scale, sections = Math.max(2, Math.round(size / 220));
    const span = size / sections;
    const colors = ["#ffe286","#ff6560","#ffda70","#62e6af","#fff4b1"];
    let wire = "M0 0", bulbs = "";
    for (let i = 0; i < sections; i++) {
      wire += `q${span / 2} 21 ${span} 0`;
      colors.forEach((color, j) => {
        const t = (j + .5) / colors.length;
        bulbs += `<g transform="translate(${(i + t) * span} ${42 * t * (1-t)}) rotate(${t * 32 - 16})">
          <path d="M-2.3 0h4.6v5h-4.6Z" fill="#214e3a"/>
          <g class="tn-bulb" style="animation-delay:-${(i * 2 + j) % 7 * .57}s">
            <circle cy="8" r="14" fill="url(#tn-halo)"/>
            <ellipse cy="8" rx="3.6" ry="5.4" fill="${color}" stroke="#c88424" stroke-width=".55"/>
            <ellipse cx="-1" cy="7" rx="1.1" ry="2.5" fill="white" opacity=".86"/>
          </g></g>`;
      });
    }
    return `<svg class="tn-lights" viewBox="0 0 ${size} 34">
      <defs><radialGradient id="tn-halo"><stop stop-color="#fff3a3" stop-opacity=".92"/>
        <stop offset="1" stop-color="#ffce61" stop-opacity="0"/></radialGradient></defs>
      <path d="${wire}" stroke="#214e3a" stroke-width="1.55" fill="none"/>${bulbs}</svg>`;
  }

  function deer(x, y, lead) {
    return `<g transform="translate(${x} ${y})">
      <g class="tn-deer${lead ? ' tn-lead' : ''}" stroke-linejoin="round" stroke-linecap="round">
        <g stroke="#77412d" stroke-width="7" fill="none">
          <path class="tn-stride" d="M30 67L24 83 9 92M59 68 73 83 84 79"/>
          <path class="tn-kick" d="M26 62 14 73 3 69M61 62 84 65 98 56" stroke="#b86937"/>
        </g>
        <g class="tn-stride" fill="#49242b">
          <path d="m6 89 6 5-6 5-5-6ZM80 77l7-3 4 7-6 4Z"/>
        </g>
        <g class="tn-kick" fill="#49242b">
          <path d="m1 63 6 4-3 8-7-5ZM94 55l6-5 6 6-7 5Z"/>
        </g>
        <path d="M23 57Q6 42 3 49Q4 62 23 65" fill="#fff2cb" stroke="#a85f35" stroke-width="2.5"/>
        <path d="M71 36Q62 53 46 50C5 40 2 78 39 78Q71 80 84 44Z"
          fill="#b66831" stroke="#793d2c" stroke-width="1.8"/>
        <path d="M75 40Q64 72 31 74Q68 87 83 45Z" fill="#ffddab"/>
        <path d="M26 58 Q37 53 47 56" fill="none" stroke="#e9944a" stroke-width="4"/>
        <path d="M69 41L84 50" stroke="#ce1737" stroke-width="8"/>
        <circle cx="78" cy="53" r="5.5" fill="url(#tn-gold)"/>
        <g fill="none" stroke="#733b24" stroke-width="5">
          <path d="M83 32Q96 21 87 5M89 19Q101 14 99 6M77 30Q51 20 54 4M62 21Q49 25 42 14M73 26Q63 18 68 7"/>
          <path d="M61 19L54 8M72 24L67 14" stroke="#e6ac5b" stroke-width="1.5"/>
        </g>
        <path d="M75 35Q47 19 57 36Q61 43 76 40" fill="#ca7b42" stroke="#7b3923" stroke-width="2"/>
        <path d="M96 29C88 15 64 24 71 40Q77 55 99 47Q114 39 96 29Z" fill="#c77a40" stroke="#854126" stroke-width="2"/>
        <ellipse cx="96" cy="40" rx="13" ry="9" fill="#ffe3ba"/>
        <ellipse cx="84" cy="33" rx="3.4" ry="4.3" fill="#281f22"/>
        <circle cx="85" cy="31.5" r="1.2" fill="white"/>
        <path d="M89 41q5 5 10 1" fill="none" stroke="#602e27" stroke-width="1.7"/>
        ${lead ? '<circle cx="105" cy="34" r="17" fill="url(#tn-halo)"/>' : ''}
        <circle cx="105" cy="34" r="${lead ? 7.2 : 5}" fill="${lead ? 'url(#tn-ruby)' : '#41242b'}"/>
        <circle cx="104" cy="32" r="1.7" fill="white"/>
      </g></g>`;
  }

  function sleigh() {
    const sparks = [[5,115,4],[20,85,7],[27,126,5],[38,105,11],[52,79,5],[57,131,9],[14,102,3],[49,95,3]];
    return `<svg class="tn-sleigh" viewBox="-6 0 464 154" stroke-linecap="round" stroke-linejoin="round">
      <defs>
        <linearGradient id="tn-paint" x2="0" y2="1">
          <stop stop-color="#ff4640"/><stop offset=".52" stop-color="#da102e"/><stop offset="1" stop-color="#8f102e"/>
        </linearGradient>
      </defs>
      ${sparks.map(([x,y,s],i) => `<g transform="translate(${x} ${y}) scale(${s/10})">
        <g class="tn-spark" style="animation-delay:-${i*.23}s" fill="#ffe399">${glint}</g></g>`).join("")}
      <g fill="none" stroke="#ffce63" stroke-width="3">
        <path d="M166 78 Q246 109 286 62 Q357 76 408 42"/>
        <path d="M167 80 Q229 125 286 65 Q348 90 408 44" stroke-width="1.7"/>
      </g>
      ${deer(209,21,false)}${deer(339,3,true)}
      <g class="tn-carriage">
        <path d="M77 96Q51 58 89 47L80 35Q94 28 109 33L103 48Q135 50 130 89Z" fill="#975031"/>
        <g transform="rotate(-15 86 69)">
          <path fill="#009267" d="M65 49h39v38H65Z"/>
          <path stroke="#ffd878" stroke-width="6" d="M85 49v36M65 56h39"/>
          <path d="M85 50C57 41 76 26 85 50C92 26 111 40 85 50Z" fill="none" stroke="#ffd878" stroke-width="4"/>
        </g>
        <path fill="#f1a032" d="M99 59h30v30H99Z"/>
        <path d="M112 60v28M100 65h27" stroke="#a6142f" stroke-width="5"/>
        <path d="M106 108Q100 65 133 62Q172 58 178 108" fill="url(#tn-paint)" stroke="#9b1028" stroke-width="2"/>
        <g class="tn-wave">
          <path d="M152 77Q171 79 181 50" stroke="#c5112a" stroke-width="18" fill="none"/>
          <path d="M174 51C165 39 170 33 176 39C177 20 196 29 187 49Z" fill="#08734e" stroke="#064e39" stroke-width="2"/>
          <path d="M171 48L188 53" stroke="white" stroke-width="9"/>
        </g>
        <path d="M116 49Q114 23 144 29Q165 33 161 58Q155 83 136 79Q113 77 116 49" fill="#ffbf94"/>
        <path d="M119 42C104 48 114 78 129 82Q153 94 164 65L163 52Q145 66 127 54L124 40" fill="#f4fbff" stroke="#d2e6e7" stroke-width="2"/>
        <path d="M112 32Q130 -4 154 18L161 34Q146 26 122 38L103 27Z" fill="url(#tn-paint)"/>
        <path d="M101 30Q119 12 139 15L119 35Z" fill="#ec2236"/>
        <circle cx="102" cy="30" r="9.5" fill="white" stroke="#e2f2ed" stroke-width="2"/>
        <path d="M116 38Q139 25 160 35" stroke="white" stroke-width="12" fill="none"/>
        <circle cx="136" cy="46" r="2.6" fill="#402c28"/><circle cx="155" cy="44" r="2.6" fill="#402c28"/>
        <ellipse cx="131" cy="53" rx="5" ry="3.3" fill="#ff8581"/>
        <path d="M141 61Q149 73 157 59" fill="#952337"/>
        <path d="M149 53Q139 50 129 61Q139 66 149 59Q162 62 166 55Q160 57 149 53" fill="white"/>
        <ellipse cx="148" cy="51" rx="6" ry="4.7" fill="#ef7861"/>
        <path d="M89 133l8-14M162 133l-9-14M64 134H181Q203 134 202 118Q201 110 193 114"
          fill="none" stroke="#ffcd60" stroke-width="5.5"/>
        <path d="M61 67Q70 77 72 102Q76 124 105 124H163Q187 124 188 94L196 84Q182 78 163 91H131Q102 91 93 74Q87 62 61 67Z"
          fill="url(#tn-paint)" stroke="#ffcc64" stroke-width="3.6"/>
        <path d="M68 74Q85 67 94 84Q104 100 131 100H168Q179 84 192 90" fill="none" stroke="#ffc05c" stroke-width="3.4"/>
        <path d="M86 111Q105 122 168 116" stroke="#fb4950" stroke-width="2.5" fill="none"/>
        <g transform="translate(129 106) scale(1.27)" fill="#fff1ba">${glint}</g>
        <path d="M143 81l11-1" stroke="white" stroke-width="12"/>
        <ellipse cx="164" cy="80" rx="11.3" ry="8.6" fill="#107348"/>
      </g></svg>`;
  }

  function snow(width) {
    // Distribución escalonada para que ya haya nieve al entrar en la página.
    const count = Math.min(64, Math.max(21, Math.round(width / 22)));
    let flakes = `<svg width="0" height="0" style="position:absolute">
      <defs><g id="tn-ice" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round">${snowflake}</g></defs>
    </svg>`;
    for (let i = 0; i < count; i++) {
      const crystal = i % 3 === 0;
      const size = crystal ? 12 + i % 11 : 2 + i % 4;
      const duration = 11 + (i * 7 % 12);
      const phase = (i * .618 + .21) % 1;
      const drift = (i % 2 ? 1 : -1) * (12 + i % 29);
      const shape = crystal ? '<svg viewBox="-12 -12 24 24"><use href="#tn-ice"/></svg>' : "";
      flakes += `<span class="${crystal ? 'tn-crystal' : 'tn-dust'}" style="
        left:${((i + .2) * 100 / count).toFixed(2)}%;width:${size}px;height:${size}px;
        --drift:${drift}px;--alpha:${.43 + (i % 5) * .1};
        animation-duration:${duration}s;animation-delay:-${(phase * duration).toFixed(2)}s">${shape}</span>`;
    }
    return flakes;
  }

  let root, width, frame;

  function fit() {
    const next = document.documentElement.clientWidth;
    if (!root || width === next) return;
    width = next;
    // Cuando la barra ocupa todo el ancho, dejar libres el logotipo y el botón Cloud.
    const bar = document.querySelector(".navbar > .container")?.getBoundingClientRect();
    const inset = !small.matches && bar && Math.min(bar.left, width - bar.right) < 70;
    root.classList.toggle("tn-inset", Boolean(inset));
    root.querySelector(".tn-green").innerHTML = greenery(inset);
    root.querySelector(".tn-wire").innerHTML = lights(width);
    root.querySelector(".tn-snow").innerHTML = reduced.matches ? "" : snow(width);
  }

  // En páginas con poco margen, el trineo se reduce o se retira antes de tapar el título.
  function placeSleigh() {
    if (!root) return;
    const nav = document.querySelector(".navbar > .container");
    const title = document.querySelector("section:not(.menu) :is(h1,h2,h3,h4,h5,p,.tw-kicker,.tb-label)");
    if (!nav || !title) return;
    const top = Math.ceil(nav.getBoundingClientRect().bottom);
    const gap = Math.floor(title.getBoundingClientRect().top + window.scrollY - top);
    const flight = root.querySelector(".tn-flight");
    flight.style.display = gap < 62 ? "none" : "";
    flight.style.maxWidth = Math.max(0, (gap - 8) * 2.25) + "px";
    flight.style.top = (top + Math.min(80, Math.round(gap * .15))) + "px";
  }

  function resize() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      fit();
      placeSleigh();
    });
  }

  function scroll() {
    root.classList.toggle("tn-reading", window.scrollY > 8);
  }

  function refresh() {
    if (!document.body) return;
    if (!inSeason()) {
      if (!root) return;
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", resize);
      reduced.removeEventListener("change", rebuild);
      root.remove();
      root = null;
      return;
    }
    if (root) return;
    if (!document.getElementById(ID + "-style")) {
      const link = document.createElement("link");
      link.id = ID + "-style";
      link.rel = "stylesheet";
      link.href = stylesheet;
      document.head.appendChild(link);
    }
    root = document.createElement("div");
    root.id = ID;
    root.style.display = "none"; // El CSS lo muestra solo cuando esté listo.
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = `<div class="tn-snow"></div>
      <div class="tn-wire"></div><div class="tn-green"></div>
      <div class="tn-flight">${sleigh()}</div>`;
    document.body.appendChild(root);
    scroll();
    rebuild();
    placeSleigh();
    if (document.fonts) document.fonts.ready.then(placeSleigh);
    window.addEventListener("scroll", scroll, {passive: true});
    window.addEventListener("resize", resize);
    reduced.addEventListener("change", rebuild);
  }

  function rebuild() {
    width = 0;
    fit();
  }

  function init() {
    refresh();
    window.addEventListener("pageshow", () => {
      refresh();
      if (root) {
        scroll();
        placeSleigh();
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) refresh();
    });
    window.setInterval(refresh, 60000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, {once: true});
  } else {
    init();
  }
})();
