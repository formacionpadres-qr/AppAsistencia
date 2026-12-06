// reporte.js — diseño del reporte para familias (Node y navegador)
(function (root) {
  const C = { td: [0, 96, 127], cy: [34, 196, 228], vd: [18, 162, 68], am: [245, 163, 26], tx: [51, 51, 51], gr: [105, 112, 120], ln: [181, 211, 223] };
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const MES3 = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
  const W = 612, H = 792, M = 38, CW = 536, LIM = 742;
  const CONTACTO = "formacionpadres@campogrande.edu.mx";

  function fechaLarga(f) { const p = String(f).split("-").map(Number); return p[2] + " de " + MESES[p[1] - 1] + " de " + p[0]; }

  // ---------- lógica ----------
  function grupos(g) {
    const r = { y: false, o: false, c4: false };
    String(g || "").split(";").forEach(function (t) {
      t = t.trim().toUpperCase();
      if (!t) return;
      if (t.indexOf("FS") === 0 || t.charAt(0) === "K") { r.y = true; return; }
      const m = /^(\d+)/.exec(t);
      if (!m) return;
      const n = parseInt(m[1], 10);
      if (n <= 5) r.y = true; else r.o = true;
      if (n === 4) r.c4 = true;
    });
    r.n = [];
    String(g || "").split(";").forEach(function (t) {
      t = t.trim().toUpperCase();
      if (!t) return;
      if (t.indexOf("FS") === 0 || t.charAt(0) === "K") { r.n.push(0); return; }
      const m = /^(\d+)/.exec(t);
      if (m) r.n.push(parseInt(m[1], 10));
    });
    return r;
  }
  function tiene(g, a, b) { return g.n.some(function (x) { return x >= a && x <= b; }); }
  // Las sesiones de Thezia para un grado concreto (Primaria, Preescolar) se ofrecen solo a familias de ambos colegios,
  // porque los grados que se tienen son los de los hijos de Campogrande.
  function aplica(ev, g, fam) {
    const d = String(ev.dirigido || "Todos");
    if (/^todos/i.test(d)) return true;
    if (/^apa/i.test(d)) return (fam.asistidas || []).indexOf("E20") !== -1;
    if (/^preschool/i.test(d)) return tiene(g, 0, 0);
    if (/preescolar/i.test(d)) return !!fam && fam.c === "Campogrande y Thezia" && tiene(g, 0, 0);
    if (/primaria/i.test(d)) return !!fam && fam.c === "Campogrande y Thezia" && tiene(g, 1, 6);
    if (/^hijas/i.test(d)) return !!fam && fam.c === "Campogrande y Thezia";
    if (/^9/.test(d)) return tiene(g, 9, 12);
    if (/FS/i.test(d)) return g.y;
    if (/^6/.test(d)) return g.o;
    if (ev.colegio === "Thezia") return !!fam && fam.c === "Campogrande y Thezia";
    return true;
  }
  function clasificar(fam, eventos, hoy) {
    const g = grupos(fam.g), asis = {};
    (fam.asistidas || []).forEach(function (id) { asis[id] = true; });
    const evs = eventos.slice().sort(function (a, b) { return String(a.fecha).localeCompare(String(b.fecha)); });
    const asistidas = evs.filter(function (e) { return asis[e.id] && e.fecha <= hoy; });
    const perdidas = evs.filter(function (e) { return !asis[e.id] && e.fecha < hoy && e.colegio !== "Thezia" && aplica(e, g, fam); });
    const proximas = evs.filter(function (e) { return !asis[e.id] && e.fecha >= hoy && aplica(e, g, fam); });
    const recon = fam.recon || [];
    return { asistidas: asistidas, perdidas: perdidas, proximas: proximas, recon: recon, participa: asistidas.length > 0 || recon.length > 0 };
  }

  // ---------- dibujo ----------
  const K = 0.5523;
  // Modos de densidad: si el contenido no cabe en una página, se prueba el siguiente.
  const MODOS = [
    { rh: 38, col: false, top: 216, dy: 0,   sec: 20, sub: true,  cpad: 0 },
    { rh: 34, col: false, top: 206, dy: -4,  sec: 17, sub: false, cpad: 0 },
    { rh: 32, col: true,  top: 196, dy: -10, sec: 15, sub: false, cpad: 1 },
    { rh: 30, col: true,  top: 188, dy: -12, sec: 13, sub: false, cpad: 2 }
  ];
  let PM = MODOS[0];
  function registrar(doc, fuentes) {
    [["Montserrat-Regular.ttf", "Montserrat", "normal", "mr"], ["Montserrat-Medium.ttf", "MontserratMD", "normal", "mm"],
     ["Montserrat-SemiBold.ttf", "MontserratSB", "normal", "ms"], ["Montserrat-Bold.ttf", "Montserrat", "bold", "mb"]]
      .forEach(function (f) { doc.addFileToVFS(f[0], fuentes[f[3]]); doc.addFont(f[0], f[1], f[2]); });
  }
  function T(doc, txt, x, y, fam, st, size, col, opt) {
    doc.setFont(fam, st); doc.setFontSize(size); doc.setTextColor(col[0], col[1], col[2]);
    doc.text(String(txt), x, y, opt || {});
  }
  function ancho(doc, txt, fam, st, size) { doc.setFont(fam, st); doc.setFontSize(size); return doc.getTextWidth(txt); }
  function lineas(doc, txt, w, fam, st, size) { doc.setFont(fam, st); doc.setFontSize(size); return doc.splitTextToSize(txt, w); }
  function parrafo(doc, txt, x, y, w, size, col, lh) {
    const ls = lineas(doc, txt, w, "Montserrat", "normal", size);
    doc.setTextColor(col[0], col[1], col[2]);
    ls.forEach(function (l, i) { doc.text(l, x, y + i * lh); });
    return y + ls.length * lh;
  }
  function logoAt(doc, ctx, x, y, w) { doc.addImage(ctx.logo, "PNG", x, y, w, w * ctx.logoRatio); }

  // pestaña: rectángulo con la esquina inferior derecha redondeada
  function tab(doc, txt, x, y, color, h, size) {
    const w = ancho(doc, txt, "Montserrat", "bold", size) + 26, r = h * 0.62;
    doc.setFillColor(color[0], color[1], color[2]);
    doc.lines([[w, 0], [0, h - r], [0, K * r, -r + K * r, r, -r, r], [-(w - r), 0]], x, y, [1, 1], "F", true);
    T(doc, txt, x + 13, y + h * 0.5 + size * 0.35, "Montserrat", "bold", size, [255, 255, 255]);
    return w;
  }
  function seccion(doc, titulo, y, color, sub) {
    tab(doc, titulo, M, y, color, 28, 11.5);
    y += 28 + PM.sec;
    if (sub && PM.sub) { y = parrafo(doc, sub, M, y - 4, CW, 9, C.gr, 13) + 8; }
    return y;
  }
  function bloque(doc, titulo, texto, y) {
    T(doc, titulo, M, y + 12, "MontserratMD", "normal", 17, C.td);
    return parrafo(doc, texto, M, y + 34, CW, 10.5, C.tx, 16) + 4;
  }
  function icono(doc, cx, cy, tipo) {
    const col = tipo === "recon" ? C.am : C.vd;
    if (tipo === "ring") {
      doc.setDrawColor(C.cy[0], C.cy[1], C.cy[2]); doc.setLineWidth(1.6); doc.circle(cx, cy, 7.4, "S");
      return;
    }
    doc.setFillColor(col[0], col[1], col[2]); doc.circle(cx, cy, 8.5, "F");
    doc.setDrawColor(255, 255, 255); doc.setLineWidth(1.9); doc.setLineCap("round"); doc.setLineJoin("round");
    doc.line(cx - 4.2, cy + 0.3, cx - 1.2, cy + 3.3); doc.line(cx - 1.2, cy + 3.3, cx + 4.4, cy - 3.2);
  }
  function fila(doc, titulo, sub, y, tipo, x, w) {
    x = x === undefined ? M : x; w = w || CW;
    const chico = w < CW;
    icono(doc, x + 9, y + 11, tipo);
    let sz = chico ? 11 : 12.5;
    while (sz > 8.5 && ancho(doc, titulo, "MontserratMD", "normal", sz) > w - 30) sz -= 0.5;
    T(doc, titulo, x + 28, y + 9, "MontserratMD", "normal", sz, C.td);
    if (sub) T(doc, sub, x + 28, y + 22, "Montserrat", "normal", chico ? 8 : 8.8, C.gr);
    doc.setDrawColor(C.ln[0], C.ln[1], C.ln[2]); doc.setLineWidth(0.8); doc.line(x, y + PM.rh - 6, x + w, y + PM.rh - 6);
    return y + PM.rh;
  }
  function meta(ev) {
    if (ev.detalle) return ev.detalle;
    const p = [fechaLarga(ev.fecha)];
    if (ev.hora) p.push(ev.hora + " h");
    if (ev.lugar) p.push(ev.lugar);
    return p.join("  ·  ");
  }
  function dirigidoTxt(ev) {
    const d = String(ev.dirigido || "Todos");
    if (/^todos/i.test(d) || /^hijas/i.test(d) || /^apa/i.test(d)) return "";
    if (/^preschool/i.test(d)) return "Para familias con hijos en Preschool";
    if (/primaria|preescolar/i.test(d)) return "Para familias con hijas en " + d.replace(/\s*\(Thezia\)/i, "");
    return "Para familias con hijos de " + d;
  }
  function metaCorta(ev) {
    if (ev.detalle) return ev.detalle;
    const p = String(ev.fecha).split("-").map(Number);
    return [p[2] + " " + mes(p[1]) + " " + p[0], ev.hora ? ev.hora + " h" : "", ev.lugar || ""].filter(Boolean).join("  ·  ");
  }
  function mes(n) { return MES3[n - 1].toLowerCase(); }
  function fechaCorta(ev) {
    const p = String(ev.fecha).split("-").map(Number), q = ev.fechaFin ? String(ev.fechaFin).split("-").map(Number) : null;
    if (q && (q[2] !== p[2] || q[1] !== p[1])) return q[1] === p[1] ? p[2] + "–" + q[2] + " " + mes(p[1]) : p[2] + " " + mes(p[1]) + " – " + q[2] + " " + mes(q[1]);
    return p[2] + " " + mes(p[1]) + (ev.hora ? " | " + ev.hora + " h" : "");
  }

  // ---------- tarjetas de próximas sesiones ----------
  const GAP = 10, CWD = (CW - 3 * GAP) / 4;
  function datosTarjeta(doc, ev) {
    const t = lineas(doc, ev.nombre, CWD - 18, "Montserrat", "bold", 10.5);
    const ex = [];
    if (ev.detalle) String(ev.detalle).split("·").forEach(function (s) { lineas(doc, s.trim(), CWD - 16, "Montserrat", "normal", 7.6).forEach(function (l) { ex.push(l); }); });
    const d = dirigidoTxt(ev);
    if (d) lineas(doc, d, CWD - 16, "Montserrat", "normal", 7.6).forEach(function (l) { ex.push(l); });
    const prep = /^hijas/i.test(String(ev.dirigido || ""));
    const h = 12 - PM.cpad * 2 + t.length * 13 + 8 + 12 - PM.cpad + 14 + (ev.lugar ? 14 : 0) + (ex.length ? 4 + ex.length * 10 : 0) + (prep ? 22 - PM.cpad * 2 : 0) + 8 - PM.cpad * 2;
    return { t: t, ex: ex, prep: prep, h: h };
  }
  function tarjeta(doc, ev, dt, x, y, h) {
    doc.setDrawColor(C.td[0], C.td[1], C.td[2]); doc.setLineWidth(1); doc.roundedRect(x, y, CWD, h, 9, 9, "S");
    const cx = x + CWD / 2; let yy = y + 22 - PM.cpad * 2;
    dt.t.forEach(function (l, i) { T(doc, l, cx, yy + i * 13, "Montserrat", "bold", 10.5, C.td, { align: "center" }); });
    yy += (dt.t.length - 1) * 13 + 9;
    doc.setDrawColor(C.td[0], C.td[1], C.td[2]); doc.setLineWidth(0.9); doc.line(cx - CWD * 0.32, yy, cx + CWD * 0.32, yy);
    yy += 16 - PM.cpad;
    T(doc, fechaCorta(ev), cx, yy, "Montserrat", "normal", 9.5, C.tx, { align: "center" }); yy += 14;
    if (ev.lugar) { T(doc, ev.lugar, cx, yy, "Montserrat", "normal", 9.5, C.tx, { align: "center" }); } else yy -= 14;
    yy += 4;
    if (dt.ex.length) { yy += 8; dt.ex.forEach(function (l, i) { T(doc, l, cx, yy + i * 10, "Montserrat", "normal", 7.6, C.gr, { align: "center" }); }); yy += dt.ex.length * 10 - 2; }
    if (dt.prep) {
      const w = 84; doc.setFillColor(C.cy[0], C.cy[1], C.cy[2]); doc.roundedRect(cx - w / 2, yy + 6, w, 14, 7, 7, "F");
      T(doc, "PREPARATORIA", cx, yy + 15.6, "Montserrat", "bold", 7, [255, 255, 255], { align: "center", charSpace: 0.6 });
    }
  }

  function decor(doc, ctx) {
    if (!ctx.icon) return;
    doc.setGState(new doc.GState({ opacity: 0.22 }));
    doc.addImage(ctx.icon, "PNG", 586, 62, 80, 101);
    doc.addImage(ctx.icon, "PNG", -48, 520, 84, 106);
    doc.setGState(new doc.GState({ opacity: 1 }));
  }
  function cabeceraCompacta(doc, ctx, fam) {
    logoAt(doc, ctx, M, 22, 70);
    T(doc, "Familia " + fam.a, W - M, 44, "MontserratSB", "normal", 9.5, C.td, { align: "right" });
    doc.setDrawColor(C.ln[0], C.ln[1], C.ln[2]); doc.setLineWidth(0.8); doc.line(M, 66, W - M, 66);
    return 92;
  }
  function pie(doc, ctx, desde) {
    desde = desde || 1;
    const total = doc.getNumberOfPages(), n = total - desde + 1;
    for (let i = 1; i <= n; i++) {
      doc.setPage(desde + i - 1);
      if (ctx.icon) doc.addImage(ctx.icon, "PNG", W - M - 20, 746, 20, 25);
      T(doc, CONTACTO + (n > 1 ? "   ·   Página " + i + " de " + n : ""), M, 764, "Montserrat", "normal", 7.5, C.gr);
    }
  }

  function dibujar(doc, fam, ctx, modo) {
    PM = MODOS[modo || 0];
    const dy = PM.dy;
    const cls = clasificar(fam, ctx.eventos, ctx.hoy);
    decor(doc, ctx);
    logoAt(doc, ctx, M, 30, 116);
    tab(doc, "REPORTE DE PARTICIPACIÓN", M, 96 + dy, C.td, 32, 13);
    // nombre y contador
    const nombre = "Familia " + fam.a, n = cls.asistidas.length;
    const suf = n ? "  -  " + n + (n === 1 ? " SESIÓN" : " SESIONES") : "";
    let size = 28;
    while (size > 16 && ancho(doc, nombre, "MontserratMD", "normal", size) + (suf ? ancho(doc, suf, "Montserrat", "bold", size * 0.72) : 0) > CW) size -= 1;
    const wN = ancho(doc, nombre, "MontserratMD", "normal", size);
    T(doc, nombre, M, 172 + dy, "MontserratMD", "normal", size, C.td);
    if (suf) T(doc, suf, M + wN, 172 + dy, "Montserrat", "bold", size * 0.72, C.am);
    doc.setDrawColor(C.td[0], C.td[1], C.td[2]); doc.setLineWidth(1); doc.line(M, 186 + dy, M + wN + 6, 186 + dy);
    let y = PM.top, cont = null;
    function ensure(h) { if (y + h > LIM) { doc.addPage(); y = cabeceraCompacta(doc, ctx, fam); if (cont) y = cont(y); } }
    function listado(items, fn) {
      if (PM.col && items.length > 2) {
        const w = CW / 2 - 10;
        for (let i = 0; i < items.length; i += 2) {
          ensure(PM.rh + 4);
          fn(items[i], y, M, w, true);
          if (items[i + 1]) fn(items[i + 1], y, M + CW / 2 + 10, w, true);
          y += PM.rh;
        }
      } else items.forEach(function (e) { ensure(PM.rh + 4); y = fn(e, y, M, CW, false); });
    }
    function proximas(sub) {
      if (!cls.proximas.length) { ensure(60); y = seccion(doc, "PRÓXIMAS SESIONES", y, C.vd, "Muy pronto les compartiremos las fechas de las siguientes sesiones."); return; }
      const d0 = cls.proximas.slice(0, 4).map(function (e) { return datosTarjeta(doc, e).h; });
      ensure(52 + Math.max.apply(null, d0) + (sub ? 20 : 0)); y = seccion(doc, "PRÓXIMAS SESIONES", y, C.vd, sub);
      cont = function (yy) { return seccion(doc, "PRÓXIMAS SESIONES", yy, C.vd); };
      for (let i = 0; i < cls.proximas.length; i += 4) {
        const grupo = cls.proximas.slice(i, i + 4), dts = grupo.map(function (e) { return datosTarjeta(doc, e); });
        const h = Math.max.apply(null, dts.map(function (d) { return d.h; }));
        ensure(h);
        grupo.forEach(function (e, j) { tarjeta(doc, e, dts[j], M + j * (CWD + GAP), y, h); });
        y += h + GAP;
      }
      cont = null;
    }

    if (cls.participa) {
      y = bloque(doc, "¡Gracias por acompañarnos!", n
        ? "Familia " + fam.a + ", gracias por su presencia en este ciclo de formación. Su participación fortalece la alianza entre la familia y el colegio en la hermosa tarea de educar a sus hijos."
        : "Familia " + fam.a + ", gracias por su compromiso con la formación de sus hijos durante este ciclo.", y - 8) + 4;
      if (n) {
        ensure(120); y = seccion(doc, n === 1 ? "SESIÓN A LA QUE ASISTIERON" : "SESIONES A LAS QUE ASISTIERON", y, C.cy);
        listado(cls.asistidas, function (e, yy, x, w, c) { return fila(doc, e.nombre, c ? metaCorta(e) : meta(e), yy, "ok", x, w); });
        y += 14 - PM.cpad * 3;
      }
      if (cls.recon.length) {
        ensure(120); y = seccion(doc, "AGRADECIMIENTO ESPECIAL", y, C.am);
        cls.recon.forEach(function (r) {
          ensure(PM.rh + 4);
          y = /comuni/i.test(r.concepto)
            ? fila(doc, "Preparación para la Primera Comunión", "Gracias por acompañar y ser quienes forman a su hijo en este momento tan importante para él", y, "recon")
            : fila(doc, r.concepto, "Agradecemos su participación y compromiso", y, "recon");
        });
        y += 14 - PM.cpad * 3;
      }
      const meta1 = ctx.metaSesiones || 1;
      ensure(110);
      y = bloque(doc, "Sigamos formándonos",
        (n >= meta1 ? "Aunque ya cumplieron con la meta de este ciclo, los invitamos a seguir formándose el próximo semestre. " : "Los invitamos a seguir formándose el próximo semestre. ") +
        "Ser padres es un camino que no termina. Estas son las sesiones que hemos preparado para seguir creciendo juntos.", y);
      proximas();
    } else {
      y = bloque(doc, "Nos encantaría contar con ustedes",
        "Familia " + fam.a + ", este ciclo preparamos sesiones para acompañarlos en la educación de sus hijos. Aún no tenemos registro de su asistencia; si ya asistieron a alguna y no aparece aquí, escríbannos y lo corregimos.", y - 8) + 4;
      if (cls.perdidas.length) {
        ensure(120); y = seccion(doc, "SESIONES QUE YA SE REALIZARON", y, C.cy, "Pensadas para su familia; si alguna les interesa, con gusto les compartimos el material.");
        listado(cls.perdidas, function (e, yy, x, w, c) {
          const d = dirigidoTxt(e);
          return fila(doc, e.nombre, c ? metaCorta(e) : meta(e) + (d ? "  ·  " + d : ""), yy, "ring", x, w);
        });
        y += 14 - PM.cpad * 3;
      }
      ensure(110);
      y = bloque(doc, "La formación de los padres importa",
        "Les recordamos la importancia de formarnos como educadores de nuestros hijos, como esposos y como personas. ¡Los esperamos en las próximas sesiones!", y);
      proximas();
    }
    return cls;
  }

  // crea el PDF de una familia intentando que quepa en una sola página
  function generar(crear, fam, ctx) {
    let doc, cls, m;
    for (m = 0; m < MODOS.length; m++) {
      doc = crear(); cls = dibujar(doc, fam, ctx, m);
      if (doc.getNumberOfPages() === 1) break;
    }
    if (m === MODOS.length) m = MODOS.length - 1;
    pie(doc, ctx);
    return { doc: doc, cls: cls, paginas: doc.getNumberOfPages(), modo: m };
  }
  // dibuja una familia a continuación de lo que ya tenga el documento (PDF combinado)
  function agregar(doc, fam, ctx, modo, primera) {
    if (!primera) doc.addPage();
    const desde = doc.getNumberOfPages();
    const cls = dibujar(doc, fam, ctx, modo);
    pie(doc, ctx, desde);
    return cls;
  }
  const API = { generar: generar, agregar: agregar, dibujar: dibujar, registrar: registrar, pie: pie, clasificar: clasificar, grupos: grupos, fechaLarga: fechaLarga };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Reporte = API;
})(typeof window !== "undefined" ? window : this);
