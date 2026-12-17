/* Widok 3D „doll house” mieszkania: własny lekki renderer WebGL2 (bez bibliotek).
   Dane: assets/data/3d/<ID>.json – ściany, przeszklenia, posadzki i wyposażenie wyciągnięte z rzutów DWG.
   Użycie: N75Doll.open(id, label) – otwiera okno z modelem (obrót przeciągnięciem, przybliżenie kółkiem/szczypnięciem). */
(function () {
  'use strict';
  var BASE = 'assets/data/3d/';
  var WALL_H = 2.6, GLASS_H = 2.5, LEVEL_DZ = 3.05;   // mieszkania 300 cm netto – ściany przycięte nad obrazami

  /* ---------- paleta quiet luxury (sRGB 0–255) ---------- */
  var C = {
    wall: [237, 231, 219], wallTop: [58, 54, 50], slab: [70, 65, 60], ceil: [242, 240, 236],
    oak: [112, 86, 66], tile: [222, 214, 201], stone: [205, 198, 187],
    linen: [236, 230, 220], linen2: [244, 241, 235], boucle: [232, 226, 215], sand: [214, 200, 179], taupe: [176, 160, 141],
    mocha: [134, 108, 88], walnut: [96, 70, 52], door: [78, 52, 36], onyx: [120, 78, 56], oakLight: [204, 182, 150], travertine: [221, 210, 192], brass: [178, 145, 92],
    veneer: [146, 102, 70], marble: [238, 235, 229], canvas: [234, 222, 201], terra: [184, 98, 62], ochre: [208, 152, 74], umber: [92, 62, 44], sienna: [158, 84, 52], legs: [120, 120, 118], raksa: [226, 213, 192], raksa2: [214, 200, 178], black: [38, 36, 34], white: [247, 246, 242], cabinet: [217, 208, 194], steel: [150, 150, 148], glass: [168, 206, 232], rug: [226, 217, 202],
    green: [110, 124, 92], pot: [196, 184, 166], teak: [168, 134, 98], wpc: [203, 194, 180], teak2: [150, 114, 80], olive: [118, 128, 96], olive2: [134, 144, 110],
    bronze: [120, 96, 70], frame: [190, 164, 120], curtain: [240, 235, 226], rugOut: [214, 205, 190], knit: [196, 182, 160], trousers: [96, 110, 128], skin: [222, 188, 158], hair: [86, 64, 48], book: [150, 70, 52]
  };

  /* ---------- geometria ---------- */
  function Mesh() { this.p = []; this.n = []; this.c = []; this.m = []; }
  Mesh.prototype.tri = function (a, b, c, col, mat) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    for (var i = 0; i < 3; i++) {
      var v = [a, b, c][i];
      this.p.push(v[0], v[1], v[2]); this.n.push(nx, ny, nz); this.c.push(col[0] / 255, col[1] / 255, col[2] / 255); this.m.push(mat || 0);
    }
  };
  function area2(P) { var s = 0; for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  // triangulacja wielokąta prostego (ear clipping); wynik: trójki indeksów
  function earcut(P) {
    var n = P.length, idx = [], out = [];
    if (n < 3) return out;
    for (var i = 0; i < n; i++) idx.push(i);
    if (area2(P) < 0) idx.reverse();
    function inTri(p, a, b, c) {
      var d1 = (p[0] - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (p[1] - b[1]);
      var d2 = (p[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (p[1] - c[1]);
      var d3 = (p[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (p[1] - a[1]);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    }
    var guard = 0;
    while (idx.length > 3 && guard++ < 5000) {
      var found = false;
      for (var k = 0; k < idx.length; k++) {
        var i0 = idx[(k + idx.length - 1) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length];
        var a = P[i0], b = P[i1], c = P[i2];
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 1e-9) continue;
        var ok = true;
        for (var j = 0; j < idx.length; j++) {
          var q = idx[j]; if (q === i0 || q === i1 || q === i2) continue;
          if (inTri(P[q], a, b, c)) { ok = false; break; }
        }
        if (!ok) continue;
        out.push([i0, i1, i2]); idx.splice(k, 1); found = true; break;
      }
      if (!found) break;
    }
    if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
    return out;
  }
  // graniastosłup z obrysu (x,z w planie) od y0 do y1; topCol – kolor wierzchu
  Mesh.prototype.prism = function (P, y0, y1, col, topCol, mat, topMat) {
    if (!P || P.length < 3 || y1 <= y0) return;
    if (area2(P) > 0) P = P.slice().reverse();   // w układzie (x, z) – orientacja dla normalnych na zewnątrz
    var t = earcut(P), self = this;
    t.forEach(function (tr) {
      var a = P[tr[0]], b = P[tr[1]], c = P[tr[2]];
      self.tri([a[0], y1, a[1]], [c[0], y1, c[1]], [b[0], y1, b[1]], topCol || col, topMat === undefined ? mat : topMat);
    });
    for (var i = 0; i < P.length; i++) {
      var p = P[i], q = P[(i + 1) % P.length];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-4) continue;
      this.tri([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], col, mat);
      this.tri([p[0], y0, p[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], col, mat);
    }
  };
  // spodnia, skierowana w dół płaszczyzna obrysu (sufit, oczka)
  Mesh.prototype.under = function (P, y, col, mat) {
    if (!P || P.length < 3) return;
    if (area2(P) > 0) P = P.slice().reverse();
    var self = this; earcut(P).forEach(function (tr) { var a = P[tr[0]], b = P[tr[1]], c = P[tr[2]]; self.tri([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], col, mat); });
  };
  Mesh.prototype.box = function (x0, z0, x1, z1, y0, y1, col, topCol, mat) {
    this.prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, col, topCol, mat);
  };
  Mesh.prototype.cyl = function (cx, cz, r, y0, y1, col, seg) {
    var P = []; seg = seg || 20;
    for (var i = 0; i < seg; i++) { var a = i / seg * Math.PI * 2; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
    this.prism(P, y0, y1, col);
  };

  /* ---------- pomocnicze dla wyposażenia ---------- */
  function bbox(P) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    P.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    return [x0, y0, x1, y1];
  }
  function polyArea(P) { return Math.abs(area2(P)); }
  function inside(p, P) {
    var c = false;
    for (var i = 0, j = P.length - 1; i < P.length; j = i++) {
      var a = P[i], b = P[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function cen(P) { var x = 0, y = 0; P.forEach(function (p) { x += p[0]; y += p[1]; }); return [x / P.length, y / P.length]; }
  // układ lokalny bloku: o = [początek, +100cm x, +100cm y] w metrach planu
  function frame(it) {
    var o = it.o[0], ax = [(it.o[1][0] - o[0]) / 100, (it.o[1][1] - o[1]) / 100], ay = [(it.o[2][0] - o[0]) / 100, (it.o[2][1] - o[1]) / 100];
    return function (lx, ly) { return [o[0] + ax[0] * lx + ay[0] * ly, o[1] + ax[1] * lx + ay[1] * ly]; };
  }
  function rectL(L, x0, y0, x1, y1) { return [L(x0, y0), L(x1, y0), L(x1, y1), L(x0, y1)]; }
  function shrinkL(b, d) { return [b[0] + d, b[1] + d, b[2] - d, b[3] - d]; }

  // loggia: leżaki z teku, stolik i oliwki w donicach
  function loggia(M, P, dy, inner) {
    var b = bbox(P), w = b[2] - b[0], d = b[3] - b[1], horiz = w >= d, L = horiz ? w : d, D = horiz ? d : w;
    var cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2;
    var at = function (u, v) { return horiz ? [cx + u, cz + v] : [cx + v, cz + u]; };
    var ok = function (u, v) { return inside(at(u, v), P); };
    if (D < 0.9 || L < 1.7) return;
    // strona widoku: przeciwna do mieszkania
    var inApt = function (v) { return [-L / 4, 0, L / 4].some(function (u) { var p = at(u, v); return (inner || []).some(function (Q) { return inside(p, Q); }); }); };
    var so = inApt(D / 2 + 0.35) ? -1 : inApt(-D / 2 - 0.35) ? 1 : 1;
    var Fv = horiz ? [0, so] : [so, 0], Su = horiz ? [1, 0] : [0, 1];
    var cu = Math.min(0.62, L / 2 - 0.42), ang = 0.45;               // fotele po skosie do siebie (ok. 26°)
    var v0 = -so * Math.min(0.08, (D - 0.8) / 2);
    var t = at(0, v0 + so * 0.18);
    [-1, 1].forEach(function (k, i) {
      var u = k * cu; if (!ok(u, v0)) return;
      var F = [Fv[0] * Math.cos(ang) - Su[0] * k * Math.sin(ang), Fv[1] * Math.cos(ang) - Su[1] * k * Math.sin(ang)];
      lounger(M, at(u, v0), F, dy, false);
    });
    PEOPLE.loggia = true;
    M.cyl(t[0], t[1], Math.min(0.22, cu - 0.38), dy + 0.42, dy + 0.46, C.travertine, 24); M.cyl(t[0], t[1], 0.05, dy, dy + 0.42, C.bronze, 10);
    if (D > 1.6) { var r = at(0, 0); M.box(r[0] - (horiz ? 1.1 : 0.7), r[1] - (horiz ? 0.7 : 1.1), r[0] + (horiz ? 1.1 : 0.7), r[1] + (horiz ? 0.7 : 1.1), dy, dy + 0.01, C.rugOut); }
  }

  /* ---------- budowa modelu ---------- */
  function buildLevel(M, lv, dx, dz, dy, opaque, glassM) {
    GLASS_M = glassM;
    var X = function (P) { return P.map(function (p) { return [p[0] + dx, p[1] + dz]; }); };
    // posadzki z płytą stropu
    var inner = [];
    lv.floors.forEach(function (f) {
      var n = (f.n || '').toLowerCase();
      var wet = /łazienka|wc|pralnia|sauna/.test(n);
      var out = f.k === 'out' || /loggia|balkon|taras/.test(n);
      var top = wet ? C.tile : out ? C.wpc : C.oak, mat = wet ? 2 : out ? 3 : 1;
      M.prism(X(f.p), dy - 0.22, dy, C.slab, top, 0, mat);
      if (!out) inner.push(X(f.p));
      if (dy === 0) {
        WALK.floors.push({ p: X(f.p), out: out, n: f.n || '' });
        if (!out) {   // sufit nad pomieszczeniem (widoczny tylko w spacerze) + oczka co ok. 1,4 m
          var FP = X(f.p);
          var xs = FP.map(function (q) { return q[0]; }), zs = FP.map(function (q) { return q[1]; });
          var ax = Math.min.apply(null, xs), bx = Math.max.apply(null, xs), az = Math.min.apply(null, zs), bz = Math.max.apply(null, zs);
          var nx = Math.max(1, Math.round((bx - ax) / 1.4)), nz = Math.max(1, Math.round((bz - az) / 1.4));
          for (var i_ = 0; i_ < nx; i_++) for (var j_ = 0; j_ < nz; j_++) {
            var lp = [ax + (i_ + 0.5) * (bx - ax) / nx, az + (j_ + 0.5) * (bz - az) / nz]; if (!inside(lp, FP)) continue;
            var ring = []; for (var a_ = 0; a_ < 16; a_++) ring.push([lp[0] + Math.cos(a_ / 16 * 6.2832) * 0.04, lp[1] + Math.sin(a_ / 16 * 6.2832) * 0.04]);
            WALK.ceil.under(ring, WALL_H - 0.006, [255, 255, 255], 10); WALK.lights.push(lp[0], WALL_H - 0.05, lp[1]);
          }
        }
      }
    });
    lv.floors.forEach(function (f) { if (f.k === 'out' || /loggia|balkon|taras/i.test(f.n || '')) loggia(M, X(f.p), dy, inner); });
    // drzwi: uchylone skrzydło na zawiasie z rzutu (h – zawias, c – koniec w zamknięciu, sw – kierunek otwierania)
    function door(d, entry) {
      var h = [d[0][0] + dx, d[0][1] + dz], c = [d[1][0] + dx, d[1][1] + dz], sw = [d[2][0] + dx, d[2][1] + dz];
      var R = Math.hypot(c[0] - h[0], c[1] - h[1]) || 0.9;
      var ux = (c[0] - h[0]) / R, uz = (c[1] - h[1]) / R, vx = (sw[0] - h[0]) / R, vz = (sw[1] - h[1]) / R;
      var ang = entry ? 0.62 : 0.78, ca = Math.cos(ang), sa = Math.sin(ang);
      var dxl = ux * ca + vx * sa, dzl = uz * ca + vz * sa, nx = -dzl, nz = dxl, t = entry ? 0.035 : 0.022, H2 = WALL_H - 0.02;
      var Q = function (u0, u1, v0, v1) { return [[h[0] + dxl * u0 + nx * v0, h[1] + dzl * u0 + nz * v0], [h[0] + dxl * u1 + nx * v0, h[1] + dzl * u1 + nz * v0], [h[0] + dxl * u1 + nx * v1, h[1] + dzl * u1 + nz * v1], [h[0] + dxl * u0 + nx * v1, h[1] + dzl * u0 + nz * v1]]; };
      var F = function (u0, u1, v0, v1) { return [[h[0] + ux * u0 + vx * v0, h[1] + uz * u0 + vz * v0], [h[0] + ux * u1 + vx * v0, h[1] + uz * u1 + vz * v0], [h[0] + ux * u1 + vx * v1, h[1] + uz * u1 + vz * v1], [h[0] + ux * u0 + vx * v1, h[1] + uz * u0 + vz * v1]]; };
      var L = R - 0.02;
      if (entry) {
        M.prism(Q(0.02, L, -t, t), dy + 0.17, dy + H2, C.door, C.door);            // orzech
        M.prism(Q(0.02, L, -t - 0.004, t + 0.004), dy + 0.01, dy + 0.17, C.brass);  // mosiężny cokół
        [-1, 1].forEach(function (s_) { M.prism(Q(L - 0.13, L - 0.1, s_ * t, s_ * (t + 0.05)), dy + 1.0, dy + 1.05, C.brass); M.prism(Q(L - 0.22, L - 0.1, s_ * (t + 0.03), s_ * (t + 0.05)), dy + 1.0, dy + 1.03, C.brass); });
        // ościeżnica z orzecha i pas onyksu przy drzwiach
        M.prism(F(-0.06, 0, -0.1, 0.1), dy, dy + WALL_H, C.door); M.prism(F(R, R + 0.06, -0.1, 0.1), dy, dy + WALL_H, C.door);
        M.prism(F(-0.26, -0.06, -0.11, -0.07), dy, dy + WALL_H, C.onyx);
      } else {
        M.prism(Q(0.01, L, -t, t), dy + 0.01, dy + H2, C.white, C.white);
        [-1, 1].forEach(function (s_) { M.prism(Q(L - 0.12, L - 0.09, s_ * t, s_ * (t + 0.04)), dy + 1.0, dy + 1.03, C.brass); });
      }
    }
    (lv.doors || []).forEach(function (d) { door(d, true); });
    (lv.idoors || []).forEach(function (d) { door(d, false); });
    // ściany: przekrój ciemny na górze
    // loggie bez ścian zewnętrznych: cienki murek pod balustradą (równoległy do pochwytu) nie jest ścianą – pomijamy go
    var railBy = function (w) {
      var wx = Math.abs(w[2] - w[0]), wz = Math.abs(w[3] - w[1]), horiz = wx >= wz, th = horiz ? wz : wx, len = horiz ? wx : wz;
      if (th > 0.14 || len < 0.3) return false;
      return (lv.rails || []).some(function (r) {
        var rh = Math.abs(r[2] - r[0]) >= Math.abs(r[3] - r[1]); if (rh !== horiz) return false;
        var gap = horiz ? Math.max(r[1], w[1]) - Math.min(r[3], w[3]) : Math.max(r[0], w[0]) - Math.min(r[2], w[2]);
        if (gap > 0.2) return false;
        var ov = horiz ? Math.min(r[2], w[2]) - Math.max(r[0], w[0]) : Math.min(r[3], w[3]) - Math.max(r[1], w[1]);
        return ov > len * 0.5;
      });
    };
    // ścianki i filary stojące przy loggii, które nie oddzielają jej od wnętrza – usuwamy (loggia otwarta na zewnątrz)
    var outs = lv.floors.filter(function (f) { return f.k === 'out'; }).map(function (f) { return { p: f.p, b: bbox(f.p) }; });
    var ins = lv.floors.filter(function (f) { return f.k !== 'out'; });
    var loggiaStub = function (w) {
      if (!outs.length) return false;
      var cx = (w[0] + w[2]) / 2, cz = (w[1] + w[3]) / 2;
      var atL = outs.some(function (o) { return cx > o.b[0] - 0.35 && cx < o.b[2] + 0.35 && cz > o.b[1] - 0.35 && cz < o.b[3] + 0.35; });
      if (!atL) return false;
      var pts = [], e = 0.22;
      [[w[0] - e, cz], [w[2] + e, cz], [cx, w[1] - e], [cx, w[3] + e], [w[0] - e, w[1] - e], [w[2] + e, w[1] - e], [w[0] - e, w[3] + e], [w[2] + e, w[3] + e]].forEach(function (p) { pts.push(p); });
      return !pts.some(function (p) { return ins.some(function (f) { return inside(p, f.p); }); });
    };
    lv.walls.forEach(function (w) { if (railBy(w) || loggiaStub(w)) return; M.box(w[0] + dx, w[1] + dz, w[2] + dx, w[3] + dz, dy - 0.22, dy + WALL_H, C.wall, C.wallTop, 4); });
    // loggie od zewnątrz otwarte: niski murek/obrzeże i smukły brązowy pochwyt na słupkach
    (lv.rails || []).filter(function (r) { return Math.max(r[2] - r[0], r[3] - r[1]) >= 0.6 && !nearGlass(r, mergeGlass(lv.glass)); }).forEach(function (r) {
      var x0 = r[0] + dx, z0 = r[1] + dz, x1 = r[2] + dx, z1 = r[3] + dz, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, horiz = (x1 - x0) >= (z1 - z0);
      var a0 = horiz ? x0 : z0, a1 = horiz ? x1 : z1, c = horiz ? cz : cx;
      var B_ = function (u0, u1, w, y0, y1, col) { M.box(horiz ? u0 : c - w, horiz ? c - w : u0, horiz ? u1 : c + w, horiz ? c + w : u1, y0, y1, col); };
      B_(a0, a1, 0.05, dy - 0.22, dy + 0.06, C.wall);
      B_(a0, a1, 0.02, dy + 1.05, dy + 1.09, C.bronze);
      var n = Math.max(1, Math.round((a1 - a0) / 1.2));
      for (var i = 0; i <= n; i++) { var m = a0 + (a1 - a0) * i / n; B_(m - 0.015, m + 0.015, 0.015, dy + 0.06, dy + 1.05, C.bronze); }
    });
    // okna: w rzucie okno to kilka równoległych linii – scalamy je w jedną taflę (zawsze jedno okno)
    var GL = mergeGlass(lv.glass);
    GLASS_CUR = GL;
    // okna: półprzezroczyste szkło w smukłych ramach
    // pomijamy kawałki linii szkła krótsze niż 30 cm (węgarki, ościeża w DWG) – dawały podwójne profile przy oknach
    var POSTS = [];
    GL.filter(function (g) { return Math.max(g[2] - g[0], g[3] - g[1]) >= 0.3; }).forEach(function (g) {
      var x0 = g[0] + dx, z0 = g[1] + dz, x1 = g[2] + dx, z1 = g[3] + dz, horiz = (x1 - x0) >= (z1 - z0);
      var len = horiz ? x1 - x0 : z1 - z0, c = horiz ? (z0 + z1) / 2 : (x0 + x1) / 2, t = 0.018;
      var seg = function (a, b, y0, y1, th, col, mesh) { (mesh || M).box(horiz ? a : c - th, horiz ? c - th : a, horiz ? b : c + th, horiz ? c + th : b, y0, y1, col, col, mesh ? 9 : 0); };
      seg(horiz ? x0 : z0, horiz ? x1 : z1, dy + 0.06, dy + WALL_H - 0.05, t, C.glass, glassM);
      seg(horiz ? x0 : z0, horiz ? x1 : z1, dy - 0.22, dy + 0.06, 0.045, C.frame);
      seg(horiz ? x0 : z0, horiz ? x1 : z1, dy + WALL_H - 0.05, dy + WALL_H, 0.045, C.frame);
      var n = Math.max(1, Math.round(len / 1.35)), a0 = horiz ? x0 : z0;
      for (var i = 0; i <= n; i++) {
        var m = a0 + len * i / n, pp = horiz ? [m, c] : [c, m];
        // w narożu dwa okna mają wspólny słupek – drugi, stojący tuż obok, pomijamy
        if (POSTS.some(function (q) { return Math.hypot(q[0] - pp[0], q[1] - pp[1]) < 0.2; })) continue;
        POSTS.push(pp); seg(m - 0.025, m + 0.025, dy + 0.06, dy + WALL_H - 0.05, 0.04, C.frame);
      }
      // (bez zasłon – w oknach nie ma pionowych paneli)
      return;
      if (len < 0.9) return;
      var mid = horiz ? [(x0 + x1) / 2, c] : [c, (z0 + z1) / 2], side = 0;
      [0.3, -0.3].forEach(function (o) { var p = horiz ? [mid[0], mid[1] + o] : [mid[0] + o, mid[1]]; if (!side && inner.some(function (P) { return inside(p, P); })) side = o > 0 ? 1 : -1; });
      if (!side) return;
      var cc = c + side * 0.13, pw = Math.min(0.42, len * 0.18);
      [[a0 + 0.04, a0 + 0.04 + pw], [a0 + len - 0.04 - pw, a0 + len - 0.04]].forEach(function (q) {
        M.box(horiz ? q[0] : cc - 0.05, horiz ? cc - 0.05 : q[0], horiz ? q[1] : cc + 0.05, horiz ? cc + 0.05 : q[1], dy + 0.02, dy + WALL_H - 0.08, C.curtain);
      });
    });
    TV_SPOTS = []; TV_TAKEN = [];
    CUR_WALLS = lv.walls.map(function (w) { return [w[0] + dx, w[1] + dz, w[2] + dx, w[3] + dz]; });
    // spacer: przeszkody = ściany, okna (pełna długość) i balustrady
    if (dy === 0) {
      CUR_WALLS.forEach(function (w) { WALK.block.push(w); });
      GL.forEach(function (g) { WALK.block.push([g[0] + dx - 0.04, g[1] + dz - 0.04, g[2] + dx + 0.04, g[3] + dz + 0.04]); });
      (lv.rails || []).forEach(function (r) { WALK.block.push([r[0] + dx - 0.03, r[1] + dz - 0.03, r[2] + dx + 0.03, r[3] + dz + 0.03]); });
    }
    lv.items.forEach(function (it) { try { furnish(M, it, dx, dz, dy); } catch (e) { /* pojedynczy mebel nie blokuje modelu */ } });
    try { painting(M, lv, dx, dz, dy); } catch (e) { /* obraz opcjonalny */ }
    try { singleBeds(M, lv, dx, dz, dy, X); } catch (e) { /* łóżko opcjonalne */ }
  }


  // ciepła, geometryczna kompozycja 1×1 m na najlepszej ścianie salonu (najchętniej nad sofą)
  function painting(M, lv, dx, dz, dy) {
    var sal = lv.floors.filter(function (f) { return /salon/i.test(f.n); })[0] || lv.floors.filter(function (f) { return f.k === 'in'; }).sort(function (a, b) { return b.a - a.a; })[0];
    if (!sal) return;
    var bad = lv.items.filter(function (it) { return /counter|appl|sink|hob|fridge|wardrobe|tv|island/.test(it.t); }).map(function (it) { return bbox(it.q); });
    var tvs = lv.items.filter(function (it) { return it.t === 'tv'; }).map(function (it) { return bbox(it.q); });
    var sofas = lv.items.filter(function (it) { return it.t === 'sofa'; }).map(function (it) { return bbox(it.q); });
    var near = function (p, b, d) { return p[0] > b[0] - d && p[0] < b[2] + d && p[1] > b[1] - d && p[1] < b[3] + d; };
    var best = null;
    lv.walls.forEach(function (w) {
      var hz = (w[2] - w[0]) >= (w[3] - w[1]), len = hz ? w[2] - w[0] : w[3] - w[1];
      if (len < 1.3) return;
      var a0 = hz ? w[0] : w[1];
      [-1, 1].forEach(function (s) {
        var c = hz ? (s > 0 ? w[3] : w[1]) : (s > 0 ? w[2] : w[0]);
        var pr = function (along, off) { return hz ? [along, c + s * off] : [c + s * off, along]; };
        for (var m = a0 + 0.65; m <= a0 + len - 0.65 + 1e-6; m += 0.25) {
          if (![-0.5, 0, 0.5].every(function (o) { return inside(pr(m + o, 0.3), sal.p); })) continue;
          if (tvs.some(function (b) { return near(pr(m, 0.3), b, 1.4); })) continue;
          if (TV_SPOTS.some(function (t) { var q = pr(m, 0); return Math.hypot(q[0] + dx - t[0], q[1] + dz - t[1]) < 1.9; })) continue;
          if (bad.some(function (b) { return near(pr(m, 0.3), b, 0.55) || near(pr(m - 0.5, 0.3), b, 0.3) || near(pr(m + 0.5, 0.3), b, 0.3); })) continue;
          var glassy = (lv.glass || []).some(function (g) { var gh = (g[2] - g[0]) >= (g[3] - g[1]); if (gh !== hz) return false; var gc = hz ? (g[1] + g[3]) / 2 : (g[0] + g[2]) / 2; if (Math.abs(gc - c) > 0.45) return false; var g0 = hz ? g[0] : g[1], g1 = hz ? g[2] : g[3]; return g1 > m - 0.6 && g0 < m + 0.6; });
          if (glassy) continue;
          var sc = len - Math.abs(m - (a0 + len / 2)) * 0.5 + (sofas.some(function (b) { return near(pr(m, 0.5), b, 0.4); }) ? 6 : 0);
          if (!best || sc > best.sc) best = { sc: sc, hz: hz, s: s, c: c, m: m };
        }
      });
    });
    if (!best) return;
    var B = best, y0 = 1.5;   // obraz zaczyna się 150 cm nad podłogą
    // prostokąt w płaszczyźnie ściany: u – wzdłuż ściany (0..1 m), v – wysokość, d – odsunięcie od ściany
    var rect = function (u0, u1, v0, v1, d0, d1, col) {
      var a = B.m - 0.5 + u0, b = B.m - 0.5 + u1, p0 = B.c + B.s * d0, p1 = B.c + B.s * d1;
      if (B.hz) M.box(a + dx, Math.min(p0, p1) + dz, b + dx, Math.max(p0, p1) + dz, dy + y0 + v0, dy + y0 + v1, col);
      else M.box(Math.min(p0, p1) + dx, a + dz, Math.max(p0, p1) + dx, b + dz, dy + y0 + v0, dy + y0 + v1, col);
    };
    var disc = function (cu, cv, r, d, col, half) {                 // koło z poziomych pasków (half: tylko górna połowa)
      var n = 22;
      for (var i = 0; i < n; i++) {
        var v0 = -r + 2 * r * i / n, v1 = -r + 2 * r * (i + 1) / n; if (half && v1 <= 0) continue;
        var vm = (v0 + v1) / 2, hw = Math.sqrt(Math.max(0, r * r - vm * vm));
        rect(cu - hw, cu + hw, cv + Math.max(half ? 0 : -9, v0), cv + v1, d, d + 0.006, col);
      }
    };
    rect(-0.02, 1.02, -0.02, 1.02, 0, 0.03, C.brass);                 // cienka mosiężna rama
    rect(0, 1, 0, 1, 0.03, 0.036, C.canvas);                           // płótno
    rect(0.56, 0.9, 0.1, 0.62, 0.036, 0.042, C.ochre);                 // ochrowy prostokąt
    disc(0.38, 0.58, 0.27, 0.042, C.terra);                            // terakotowe koło
    disc(0.3, 0.1, 0.2, 0.048, C.umber, true);                          // półkole w umbrze
    rect(0.1, 0.92, 0.43, 0.445, 0.054, 0.058, C.umber);               // cienka linia
    disc(0.73, 0.78, 0.07, 0.054, C.sienna);                           // małe słońce
  }

  var WALK = { floors: [], block: [], ceil: null, lights: [] }, CUR_WALLS = [], TV_SPOTS = [], TV_TAKEN = [], GLASS_M = null, GLASS_CUR = [], PEOPLE = {};
  // równoległe, nakładające się linie szkła w odległości < 50 cm to jedno okno (rama ma kilka linii w DWG)
  function mergeGlass(G) {
    var A = G.map(function (g) { return g.slice(); }), ch = true;
    var hz = function (g) { return (g[2] - g[0]) >= (g[3] - g[1]); };
    while (ch) {
      ch = false;
      for (var i = 0; i < A.length && !ch; i++) for (var j = i + 1; j < A.length && !ch; j++) {
        var a = A[i], b = A[j]; if (hz(a) !== hz(b)) continue;
        var h = hz(a), ca = h ? (a[1] + a[3]) / 2 : (a[0] + a[2]) / 2, cb = h ? (b[1] + b[3]) / 2 : (b[0] + b[2]) / 2;
        var ov = h ? Math.min(a[2], b[2]) - Math.max(a[0], b[0]) : Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
        var la = h ? a[2] - a[0] : a[3] - a[1], lb_ = h ? b[2] - b[0] : b[3] - b[1];
        if (Math.abs(ca - cb) < 0.5 && ov > Math.min(la, lb_) * 0.5 - 0.01) {
          A[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
          if (h) { var cm = (la >= lb_ ? ca : cb); A[i][1] = cm - 0.03; A[i][3] = cm + 0.03; } else { var cm2 = (la >= lb_ ? ca : cb); A[i][0] = cm2 - 0.03; A[i][2] = cm2 + 0.03; }
          A.splice(j, 1); ch = true;
        }
      }
    }
    return A;
  }
  function nearGlass(r, G) {
    var hr = (r[2] - r[0]) >= (r[3] - r[1]);
    return G.some(function (g) {
      var hg = (g[2] - g[0]) >= (g[3] - g[1]); if (hr !== hg) return false;
      var dc = hr ? Math.abs((r[1] + r[3]) / 2 - (g[1] + g[3]) / 2) : Math.abs((r[0] + r[2]) / 2 - (g[0] + g[2]) / 2);
      var ov = hr ? Math.min(r[2], g[2]) - Math.max(r[0], g[0]) : Math.min(r[3], g[3]) - Math.max(r[1], g[1]);
      return dc < 0.6 && ov > 0.3;
    });
  }
  // prostokąt obrócony: środek c, kierunek „do przodu” F (jednostkowy), półgłębokość hf, półszerokość hs
  function orect(c, F, hf, hs) { var S = [-F[1], F[0]]; return [[c[0] + F[0] * hf + S[0] * hs, c[1] + F[1] * hf + S[1] * hs], [c[0] - F[0] * hf + S[0] * hs, c[1] - F[1] * hf + S[1] * hs], [c[0] - F[0] * hf - S[0] * hs, c[1] - F[1] * hf - S[1] * hs], [c[0] + F[0] * hf - S[0] * hs, c[1] + F[1] * hf - S[1] * hs]]; }
  function add(c, F, k) { return [c[0] + F[0] * k, c[1] + F[1] * k]; }
  // leżak tarasowy zwrócony w stronę F; opcjonalnie z siedzącą osobą
  function lounger(M, c, F, dy, person) {
    M.prism(orect(c, F, 0.36, 0.33), dy + 0.05, dy + 0.3, C.teak2);
    M.prism(orect(add(c, F, 0.03), F, 0.32, 0.29), dy + 0.3, dy + 0.42, C.linen);
    M.prism(orect(add(c, F, -0.31), F, 0.05, 0.31), dy + 0.3, dy + 0.8, C.teak2);
    M.prism(orect(add(c, F, -0.24), F, 0.04, 0.28), dy + 0.42, dy + 0.78, C.linen);
    if (!person) return;
    var S = [-F[1], F[0]];
    M.prism(orect(add(c, F, -0.12), F, 0.1, 0.17), dy + 0.42, dy + 0.93, C.knit);                       // tułów
    var hd = add(c, F, -0.13); M.cyl(hd[0], hd[1], 0.05, dy + 0.9, dy + 0.98, C.skin, 10); M.cyl(hd[0], hd[1], 0.095, dy + 0.98, dy + 1.18, C.skin, 16); M.cyl(hd[0], hd[1], 0.1, dy + 1.08, dy + 1.2, C.hair, 16);
    M.prism(orect(add(c, F, 0.1), F, 0.2, 0.15), dy + 0.42, dy + 0.56, C.trousers);                    // uda
    M.prism(orect(add(c, F, 0.33), F, 0.05, 0.13), dy + 0.04, dy + 0.54, C.trousers);                  // łydki
    M.prism(orect(add(c, F, 0.38), F, 0.08, 0.12), dy, dy + 0.06, C.umber);                           // buty
    [-1, 1].forEach(function (s) { var a = [c[0] + S[0] * s * 0.21 + F[0] * 0.0, c[1] + S[1] * s * 0.21 + F[1] * 0.0]; M.prism(orect(a, F, 0.17, 0.04), dy + 0.56, dy + 0.66, C.knit); });   // ręce
  }
  // brakujące łóżka pojedyncze w pokojach bez łóżka
  function singleBeds(M, lv, dx, dz, dy, X) {
    var occ = lv.items.map(function (it) { var b = bbox(it.q); return [b[0] + dx, b[1] + dz, b[2] + dx, b[3] + dz, it.t]; });
    var doors = (lv.idoors || []).concat(lv.doors || []).map(function (d) { return [d[0][0] + dx, d[0][1] + dz, d[1][0] + dx, d[1][1] + dz]; });
    var GW = GLASS_CUR.map(function (g) { return [g[0] + dx, g[1] + dz, g[2] + dx, g[3] + dz]; });
    lv.floors.forEach(function (f) {
      if (f.k === 'out' || !/pokój|sypialnia/i.test(f.n || '') || f.a < 6) return;
      var P = X(f.p);
      if (occ.some(function (o) { return /bed/.test(o[4]) && inside([(o[0] + o[2]) / 2, (o[1] + o[3]) / 2], P); })) return;
      var b = bbox(P), BW = 0.92, BL = 2.06, best = null;
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (cr) {
        [true, false].forEach(function (alongX) {
          var w = alongX ? BL : BW, d = alongX ? BW : BL;
          var x0 = cr[0] ? b[2] - 0.02 - w : b[0] + 0.02, z0 = cr[1] ? b[3] - 0.02 - d : b[1] + 0.02, x1 = x0 + w, z1 = z0 + d;
          var pts = [[x0 + 0.03, z0 + 0.03], [x1 - 0.03, z0 + 0.03], [x1 - 0.03, z1 - 0.03], [x0 + 0.03, z1 - 0.03], [(x0 + x1) / 2, (z0 + z1) / 2]];
          if (!pts.every(function (p) { return inside(p, P); })) return;
          if (occ.some(function (o) { return o[0] < x1 + 0.05 && o[2] > x0 - 0.05 && o[1] < z1 + 0.05 && o[3] > z0 - 0.05; })) return;
          if (doors.some(function (dd) { return [[dd[0], dd[1]], [dd[2], dd[3]]].some(function (p) { return p[0] > x0 - 0.85 && p[0] < x1 + 0.85 && p[1] > z0 - 0.85 && p[1] < z1 + 0.85; }); })) return;
          // zagłówek przy krótszym boku, od strony narożnika
          var head = alongX ? (cr[0] ? [x1, z0, x1 + 0.12, z1] : [x0 - 0.12, z0, x0, z1]) : (cr[1] ? [x0, z1, x1, z1 + 0.12] : [x0, z0 - 0.12, x1, z0]);
          var glassy = GW.some(function (g) { return g[0] < head[2] + 0.15 && g[2] > head[0] - 0.15 && g[1] < head[3] + 0.15 && g[3] > head[1] - 0.15; });
          var sc = glassy ? 0 : 2;
          if (!best || sc > best.sc) best = { sc: sc, r: [x0, z0, x1, z1], alongX: alongX, cr: cr };
        });
      });
      if (!best) return;
      var r = best.r, ax = best.alongX, hs = ax ? (best.cr[0] ? 1 : -1) : (best.cr[1] ? 1 : -1);   // strona zagłówka (+ = koniec osi)
      M.box(r[0] + 0.01, r[1] + 0.01, r[2] - 0.01, r[3] - 0.01, dy + 0.06, dy + 0.3, C.taupe);
      M.box(r[0] + 0.02, r[1] + 0.02, r[2] - 0.02, r[3] - 0.02, dy + 0.3, dy + 0.5, C.linen2);
      var dl = (ax ? r[2] - r[0] : r[3] - r[1]) * 0.3;
      if (ax) { var fx0 = hs > 0 ? r[0] : r[2] - dl; M.box(fx0 - 0.01, r[1] - 0.01, fx0 + dl + 0.01, r[3] + 0.01, dy + 0.3, dy + 0.52, C.mocha); var hx = hs > 0 ? r[2] : r[0]; M.box(Math.min(hx, hx + hs * 0.08), r[1] - 0.03, Math.max(hx, hx + hs * 0.08), r[3] + 0.03, dy + 0.06, dy + 1.0, C.sand); var px0 = hs > 0 ? r[2] - 0.45 : r[0] + 0.06; M.box(px0, r[1] + 0.06, px0 + 0.39, r[3] - 0.06, dy + 0.5, dy + 0.61, C.white); }
      else { var fz0 = hs > 0 ? r[1] : r[3] - dl; M.box(r[0] - 0.01, fz0 - 0.01, r[2] + 0.01, fz0 + dl + 0.01, dy + 0.3, dy + 0.52, C.mocha); var hz_ = hs > 0 ? r[3] : r[1]; M.box(r[0] - 0.03, Math.min(hz_, hz_ + hs * 0.08), r[2] + 0.03, Math.max(hz_, hz_ + hs * 0.08), dy + 0.06, dy + 1.0, C.sand); var pz0 = hs > 0 ? r[3] - 0.45 : r[1] + 0.06; M.box(r[0] + 0.06, pz0, r[2] - 0.06, pz0 + 0.39, dy + 0.5, dy + 0.61, C.white); }
    });
  }
  // czy za blokiem (strona y=0) stoi ściana – inaczej to wyspa i nie wieszamy szafek ani okapu
  function againstWall(pts) { return pts.every(function (p) { return CUR_WALLS.some(function (w) { return p[0] > w[0] - 0.12 && p[0] < w[2] + 0.12 && p[1] > w[1] - 0.12 && p[1] < w[3] + 0.12; }); }); }
  function furnish(M, it, dx, dz, dy) {
    var Lw = frame(it), L = function (x, y) { var p = Lw(x, y); return [p[0] + dx, p[1] + dz]; };
    var regs = it.l.map(function (P, i) { var b = bbox(P); return { P: P, W: it.r[i], b: b, w: b[2] - b[0], d: b[3] - b[1], A: polyArea(P) / 1e4 }; })
      .filter(function (r) { return r.A > 0.004; });
    var bb = it.bb;   // [x0,x1,y0,y1] cm lokalnie
    var sgn = Math.abs(bb[3]) > Math.abs(bb[2]) ? 1 : -1;          // kierunek „od ściany” (oś y bloku)
    var P = function (r) { return r.P.map(function (p) { return L(p[0], p[1]); }); };
    var R = function (b) { return rectL(L, b[0], b[1], b[2], b[3]); };
    var big = regs.slice().sort(function (a, b) { return b.A - a.A; });
    var Y = function (v) { return dy + v; };
    var q = it.q.map(function (p) { return [p[0] + dx, p[1] + dz]; });
    var lb = [bb[0], bb[2], bb[1], bb[3]];   // bbox lokalny jako [x0,y0,x1,y1]
    // obszar zawierający inne = rama (pierścień) -> pasy wokół wnętrza
    function strips(r, inner, y0, y1, col) {
      var o = r.b, i = inner;
      [[o[0], o[1], o[2], i[1]], [o[0], i[3], o[2], o[3]], [o[0], i[1], i[0], i[3]], [i[2], i[1], o[2], i[3]]].forEach(function (s) {
        if (s[2] - s[0] > 2 && s[3] - s[1] > 2) M.prism(R(s), Y(y0), Y(y1), col);
      });
    }
    function contained(r) {
      var c = regs.filter(function (s) { return s !== r && inside(cen(s.P), r.P) && s.A < r.A; });
      return c.length ? bbox([].concat.apply([], c.map(function (s) { return [[s.b[0], s.b[1]], [s.b[2], s.b[3]]]; }))) : null;
    }
    switch (it.t) {
      case 'bed2': case 'bed1': {
        var mains = big[0]; if (!mains) return;
        var mb = mains.b;
        var headY = Math.abs(mb[1]) < Math.abs(mb[3]) ? mb[1] : mb[3], footY = headY === mb[1] ? mb[3] : mb[1], dir = footY > headY ? 1 : -1;
        (function () {                                                       // zagłówek przy ścianie: dosuń łóżko, jeśli w rzucie stoi z odstępem
          var mx = (mb[0] + mb[2]) / 2, h0 = L(mx, headY - dir * 9), f0 = L(mx, footY), vx = h0[0] - f0[0], vz = h0[1] - f0[1], vl = Math.hypot(vx, vz); vx /= vl; vz /= vl;
          for (var d = 0; d < 0.8; d += 0.01) { var p = [h0[0] + vx * d, h0[1] + vz * d]; if (CUR_WALLS.some(function (w) { return p[0] > w[0] && p[0] < w[2] && p[1] > w[1] && p[1] < w[3]; })) { if (d > 0.02) { var L0 = L, sx = vx * (d - 0.005), sz = vz * (d - 0.005); L = function (x, y) { var q = L0(x, y); return [q[0] + sx, q[1] + sz]; }; } return; } }
        })();
        M.prism(R(shrinkL(mb, 1)), Y(0.06), Y(0.3), C.taupe);                                   // podstawa
        M.prism(R([mb[0] + 2, Math.min(headY, footY) + 2, mb[2] - 2, Math.max(headY, footY) - 2]), Y(0.3), Y(0.5), C.linen2);   // materac i pościel
        var fy0 = footY - dir * Math.abs(footY - headY) * 0.28;
        M.prism(R([mb[0] - 1, Math.min(fy0, footY), mb[2] + 1, Math.max(fy0, footY) + (dir > 0 ? 1 : -1)]), Y(0.3), Y(0.52), C.mocha);   // narzuta
        M.prism(R([mb[0] - 4, Math.min(headY, headY - dir * 9), mb[2] + 4, Math.max(headY, headY - dir * 9)]), Y(0.06), Y(1.1), C.sand);   // zagłówek tapicerowany
        var pw = (mb[2] - mb[0] - 12) / (it.t === 'bed2' ? 2 : 1);
        for (var k = 0; k < (it.t === 'bed2' ? 2 : 1); k++) {
          var px0 = mb[0] + 4 + k * (pw + 4);
          M.prism(R([px0, Math.min(headY + dir * 6, headY + dir * 42), px0 + pw, Math.max(headY + dir * 6, headY + dir * 42)]), Y(0.5), Y(0.62), C.white);
        }
        regs.forEach(function (r) {                                                              // szafki nocne
          if (r === mains || inside(cen(r.P), mains.P) || r.A > 0.4) return;
          M.prism(P(r), Y(0), Y(0.5), C.walnut, C.travertine);
          var c = cen(r.P), cc = L(c[0], c[1]); M.cyl(cc[0], cc[1], 0.07, Y(0.5), Y(0.56), C.brass, 14);
        });
        // dywan pod łóżkiem
        M.prism(R([mb[0] - 45, Math.min(fy0, footY) - (dir > 0 ? 0 : 55), mb[2] + 45, Math.max(fy0, footY) + (dir > 0 ? 55 : 0)].map(function (v, i) { return v; })), Y(0), Y(0.012), C.rug);
        break;
      }
      case 'sofa': {
        var s0 = big[0]; if (!s0) return;
        // części sofy: obszary przylegające do największego (odstęp < 6 cm), reszta to stolik/konsola
        var near = function (a, b) { return !(a.b[0] > b.b[2] + 6 || b.b[0] > a.b[2] + 6 || a.b[1] > b.b[3] + 6 || b.b[1] > a.b[3] + 6); };
        // sofa = największa (łączną powierzchnią) grupa stykających się elementów; osobny prostokąt obok to stolik/puf
        var grow = function (seed) { var g = [seed], ch = true; while (ch) { ch = false; regs.forEach(function (r) { if (g.indexOf(r) < 0 && g.some(function (p) { return near(p, r); }) && r.A < 1.6) { g.push(r); ch = true; } }); } return g; };
        var part = [s0], best = 0;
        regs.forEach(function (r) { var g = grow(r), a = g.reduce(function (s, x) { return s + x.A; }, 0); if (a > best + 1e-6) { best = a; part = g; } });
        var sb = bbox([].concat.apply([], part.map(function (r) { return [[r.b[0], r.b[1]], [r.b[2], r.b[3]]]; })));
        // Raksa (NOBONOBO, proj. T. Rygalik): tapicerowana rama na smukłych metalowych nóżkach 13 cm, grube siedziska, duże luźne poduchy oparcia
        var LEG = 0.13, sbx = (sb[0] + sb[2]) / 2, sby = (sb[1] + sb[3]) / 2;
        [[sb[0] + 8, sb[1] + 8], [sb[2] - 8, sb[1] + 8], [sb[0] + 8, sb[3] - 8], [sb[2] - 8, sb[3] - 8], [sbx, sb[1] + 8], [sbx, sb[3] - 8]].forEach(function (l) { var c = L(l[0], l[1]); M.cyl(c[0], c[1], 0.018, Y(0), Y(LEG), C.legs, 8); });
        var cushions = function (b, along, y0, y1, col, gap) {          // podział na poduchy z widoczną szczeliną
          var len = along ? b[2] - b[0] : b[3] - b[1], n = Math.max(1, Math.round(len / 92)), st = len / n;
          for (var k = 0; k < n; k++) {
            var s = (along ? b[0] : b[1]) + k * st + gap, e = (along ? b[0] : b[1]) + (k + 1) * st - gap;
            M.prism(R(along ? [s, b[1], e, b[3]] : [b[0], s, b[2], e]), Y(y0), Y(y1), col, col, 7, 7);
            M.prism(R(along ? [s + 2, b[1] + 2, e - 2, b[3] - 2] : [b[0] + 2, s + 2, b[2] - 2, e - 2]), Y(y1), Y(y1 + 0.025), col, col, 7, 7);   // zaokrąglenie
          }
        };
        // krawędź oparcia: ta, wzdłuż której leży najwięcej cienkich elementów (reszta to podłokietniki)
        var edgeLen = [0, 0, 0, 0];   // 0: y-min, 1: y-max, 2: x-min, 3: x-max
        part.forEach(function (r) {
          if (Math.min(r.w, r.d) >= 28) return;
          if (r.w >= r.d) { if (Math.abs(r.b[1] - sb[1]) < 4) edgeLen[0] += r.w; if (Math.abs(r.b[3] - sb[3]) < 4) edgeLen[1] += r.w; }
          else { if (Math.abs(r.b[0] - sb[0]) < 4) edgeLen[2] += r.d; if (Math.abs(r.b[2] - sb[2]) < 4) edgeLen[3] += r.d; }
        });
        var backE = edgeLen.indexOf(Math.max.apply(null, edgeLen));
        // telewizor naprzeciwko sofy: szukamy ściany przed siedziskiem i wieszamy ekran nad niską szafką RTV
        (function () {
          var fx = backE === 0 ? 0 : backE === 1 ? 0 : backE === 2 ? 1 : -1, fy = backE === 0 ? 1 : backE === 1 ? -1 : 0;
          var c0 = L(sbx, sby), c1 = L(sbx + fx * 100, sby + fy * 100), dX = c1[0] - c0[0], dZ = c1[1] - c0[1];
          var hit = null;
          for (var d = 0.8; d < 6; d += 0.05) { var p = [c0[0] + dX * d, c0[1] + dZ * d]; if (CUR_WALLS.some(function (w) { return p[0] > w[0] && p[0] < w[2] && p[1] > w[1] && p[1] < w[3]; })) { hit = d; break; } }
          if (!hit || TV_TAKEN.some(function (t) { return Math.hypot(t[0] - c0[0], t[1] - c0[1]) < 0.5; })) return;
          var wx = c0[0] + dX * (hit - 0.02), wz = c0[1] + dZ * (hit - 0.02), px = -dZ, pz = dX;
          var Q = function (a, b, u0, u1) { return [[wx + px * a - dX * u0, wz + pz * a - dZ * u0], [wx + px * b - dX * u0, wz + pz * b - dZ * u0], [wx + px * b - dX * u1, wz + pz * b - dZ * u1], [wx + px * a - dX * u1, wz + pz * a - dZ * u1]]; };
          M.prism(Q(-0.9, 0.9, 0, 0.4), Y(0.12), Y(0.46), C.veneer, C.veneer, 5);                 // szafka RTV z forniru
          M.prism(Q(-0.86, 0.86, 0.02, 0.38), Y(0), Y(0.12), C.black);
          M.prism(Q(-0.66, 0.66, 0, 0.035), Y(0.875), Y(1.525), C.black);                        // ekran 65", środek 120 cm nad podłogą
          TV_SPOTS.push([wx, wz]); TV_TAKEN.push(c0);
        })();
        var isBack = function (r) {
          if (Math.min(r.w, r.d) >= 28) return false;
          return backE === 0 ? r.w >= r.d && Math.abs(r.b[1] - sb[1]) < 4 : backE === 1 ? r.w >= r.d && Math.abs(r.b[3] - sb[3]) < 4 : backE === 2 ? r.d > r.w && Math.abs(r.b[0] - sb[0]) < 4 : r.d > r.w && Math.abs(r.b[2] - sb[2]) < 4;
        };
        part.forEach(function (r) {
          var thin = Math.min(r.w, r.d) < 28, horiz = r.w >= r.d, len = Math.max(r.w, r.d);
          if (thin) {
            M.prism(P(r), Y(LEG), Y(0.61), C.raksa2, C.raksa2, 7, 7);                             // oparcie / podłokietnik (rama)
            M.prism(R(shrinkL(r.b, 2)), Y(0.61), Y(0.635), C.raksa2, C.raksa2, 7, 7);
            if (isBack(r) && len > 40) {                                                      // duże luźne poduchy oparcia od strony siedziska
              var b = r.b, cb;
              if (horiz) cb = backE === 0 ? [b[0] + 1, b[3], b[2] - 1, b[3] + 22] : [b[0] + 1, b[1] - 22, b[2] - 1, b[1]];
              else cb = backE === 2 ? [b[2], b[1] + 1, b[2] + 22, b[3] - 1] : [b[0] - 22, b[1] + 1, b[0], b[3] - 1];
              cushions(cb, horiz, 0.43, 0.9, C.raksa, 1.5);
            }
          } else {
            var inn = contained(r);
            if (inn) { strips(r, inn, LEG, 0.61, C.raksa2); M.prism(R(inn), Y(LEG), Y(0.3), C.raksa2, C.raksa2, 7, 7); cushions(shrinkL(inn, 1), (inn[2] - inn[0]) >= (inn[3] - inn[1]), 0.3, 0.43, C.raksa, 1.2); }
            else { M.prism(P(r), Y(LEG), Y(0.3), C.raksa2, C.raksa2, 7, 7); cushions(shrinkL(r.b, 1), r.w >= r.d, 0.3, 0.43, C.raksa, 1.2); }
          }
        });
        PEOPLE.sofa = true;   // bez figur ludzi (wyglądały sztucznie)
        function reader() {                                                    // leżąca osoba z książką na siedzisku
          var seats = part.filter(function (r) { return Math.min(r.w, r.d) >= 28; }); if (!seats.length) return;
          var sS = bbox([].concat.apply([], seats.map(function (r) { return [[r.b[0], r.b[1]], [r.b[2], r.b[3]]]; })));
          var alongX = (sS[2] - sS[0]) >= (sS[3] - sS[1]), len = alongX ? sS[2] - sS[0] : sS[3] - sS[1];
          if (len < 150) return;
          var e = (alongX ? sS[0] : sS[1]) + 6, c = alongX ? (sS[1] + sS[3]) / 2 : (sS[0] + sS[2]) / 2, k = Math.min(1, (len - 12) / 178);
          var B = function (a0, a1, c0, c1, y0, y1, col) { M.prism(R(alongX ? [e + a0 * k, c + c0, e + a1 * k, c + c1] : [c + c0, e + a0 * k, c + c1, e + a1 * k]), Y(y0), Y(y1), col); };
          var P2 = function (a, cc) { return alongX ? L(e + a * k, c + cc) : L(c + cc, e + a * k); };
          B(0, 40, -26, 26, 0.43, 0.55, C.white);                              // poduszka pod głowę
          var hp = P2(18, 0); M.cyl(hp[0], hp[1], 0.095, Y(0.55), Y(0.73), C.skin, 16); M.cyl(hp[0], hp[1], 0.1, Y(0.66), Y(0.75), C.hair, 16);
          B(32, 96, -19, 19, 0.45, 0.68, C.knit);                              // tułów w swetrze
          B(96, 168, -15, 15, 0.45, 0.6, C.trousers);                          // nogi
          B(166, 178, -14, 14, 0.45, 0.6, C.trousers);
          B(52, 82, -21, -14, 0.66, 0.8, C.knit); B(52, 82, 14, 21, 0.66, 0.8, C.knit);   // ręce trzymające książkę
          B(70, 90, -13, 13, 0.8, 0.825, C.book); B(71, 89, -12, 12, 0.825, 0.83, C.white);
        }
        // poduszki dekoracyjne na grzbiecie
        regs.forEach(function (r) {
          if (part.indexOf(r) >= 0) return;
          if (Math.min(r.w, r.d) < 30 && Math.max(r.w, r.d) > 90) {        // konsola RTV
            /* konsola z bloku pomijana – szafka RTV dodawana przy ścianie naprzeciw sofy */
          } else if (r.A > 0.15 && r.A < 1.4) {                                // stolik kawowy (trawertyn)
            M.prism(P(r), Y(0.0), Y(0.32), C.travertine);
            M.prism(P(r), Y(0.32), Y(0.38), C.travertine);
            var c = cen(r.P), cc = L(c[0], c[1]);
            M.cyl(cc[0], cc[1], 0.08, Y(0.38), Y(0.47), C.travertine, 16);
            var rb = r.b; M.prism(R([Math.min(rb[0], sb[0]) - 30, Math.min(rb[1], sb[1]) - 10, Math.max(rb[2], sb[2]) + 30, Math.max(rb[3], sb[3]) + 10]), Y(0), Y(0.012), C.rug);
          }
        });
        break;
      }
      case 'ctable': { var r = big[0]; if (r) { M.prism(P(r), Y(0), Y(0.38), C.travertine); } break; }
      case 'armchair': {
        var a0 = big[0]; if (!a0) return; var inn = contained(a0);
        M.prism(P(a0), Y(0.02), Y(0.2), C.walnut);
        if (inn) { strips(a0, inn, 0.2, 0.68, C.sand); M.prism(R(inn), Y(0.2), Y(0.44), C.sand); } else M.prism(P(a0), Y(0.2), Y(0.44), C.sand);
        break;
      }
      case 'table': case 'rtable': {
        var chairs = [], tops = [];
        regs.forEach(function (r) { if (r.w < 66 && r.d < 66 && r.A < 0.34) chairs.push(r); else tops.push(r); });
        if (!tops.length && big[0]) { tops = [big[0]]; chairs = chairs.filter(function (c) { return c !== big[0]; }); }
        var tb = bbox([].concat.apply([], tops.map(function (r) { return [[r.b[0], r.b[1]], [r.b[2], r.b[3]]]; })));
        if (it.t === 'rtable') {
          var c = L((tb[0] + tb[2]) / 2, (tb[1] + tb[3]) / 2), rr = Math.min(tb[2] - tb[0], tb[3] - tb[1]) / 200;
          M.cyl(c[0], c[1], rr, Y(0.72), Y(0.76), C.walnut, 32); M.cyl(c[0], c[1], 0.06, Y(0.04), Y(0.72), C.walnut, 12); M.cyl(c[0], c[1], 0.25, Y(0), Y(0.04), C.walnut, 20);
        } else {
          M.prism(R(tb), Y(0.72), Y(0.76), C.walnut);
          [[tb[0] + 4, tb[1] + 4], [tb[2] - 9, tb[1] + 4], [tb[0] + 4, tb[3] - 9], [tb[2] - 9, tb[3] - 9]].forEach(function (l) { M.prism(R([l[0], l[1], l[0] + 5, l[1] + 5]), Y(0), Y(0.72), C.walnut); });
          var tc = L((tb[0] + tb[2]) / 2, (tb[1] + tb[3]) / 2);
          M.cyl(tc[0], tc[1], 0.07, Y(0.76), Y(0.98), C.travertine, 16);
        }
        chairs.forEach(function (r) {
          if (Math.min(r.w, r.d) < 12) { M.prism(P(r), Y(0.46), Y(0.86), C.mocha); return; }
          M.prism(P(r), Y(0.4), Y(0.47), C.sand); M.prism(R(shrinkL(r.b, Math.min(r.w, r.d) / 2 - 2)), Y(0), Y(0.4), C.walnut);
        });
        break;
      }
      case 'desk': {
        var d0 = big[0]; if (!d0) return;
        M.prism(P(d0), Y(0.72), Y(0.75), C.oakLight); M.prism(R([d0.b[0] + 2, d0.b[1] + 2, d0.b[0] + 6, d0.b[3] - 2]), Y(0), Y(0.72), C.oakLight); M.prism(R([d0.b[2] - 6, d0.b[1] + 2, d0.b[2] - 2, d0.b[3] - 2]), Y(0), Y(0.72), C.oakLight);
        regs.forEach(function (r) { if (r !== d0) { M.prism(P(r), Y(0.42), Y(0.48), C.mocha); M.prism(R(shrinkL(r.b, Math.min(r.w, r.d) / 2 - 3)), Y(0), Y(0.42), C.black); } });
        break;
      }
      case 'island': {
        var i0 = big[0]; if (!i0) return;
        // wyspa = prostokąt (obrys bez wcięć po hokerach z rysunku), blat marmurowy z nawisem 25 cm od strony hokerów
        var ib = i0.b, st = regs.filter(function (r) { return r !== i0 && r.A < 0.2; }).map(function (r) { return cen(r.P); });
        var side = -1, sd = [0, 0, 0, 0];   // 0: y-min, 1: y-max, 2: x-min, 3: x-max – po której stronie są hokery
        st.forEach(function (c) { var d = [c[1] - ib[1], ib[3] - c[1], c[0] - ib[0], ib[2] - c[0]]; sd[d.indexOf(Math.min.apply(null, d))]++; });
        if (st.length) side = sd.indexOf(Math.max.apply(null, sd));
        var body = ib.slice(), OV = 25;
        if (side === 0) body[1] += OV; if (side === 1) body[3] -= OV; if (side === 2) body[0] += OV; if (side === 3) body[2] -= OV;
        M.prism(R([body[0] + 2, body[1] + 2, body[2] - 2, body[3] - 2]), Y(0), Y(0.06), C.black);
        M.prism(R(body), Y(0.06), Y(0.88), C.veneer, C.veneer, 5);
        M.prism(R([ib[0] - 1, ib[1] - 1, ib[2] + 1, ib[3] + 1]), Y(0.88), Y(0.92), C.marble, C.marble, 6);
        st.forEach(function (c) {                                             // hoker: okrągłe siedzisko 65 cm, mosiężna kolumna, stopka
          var x = c[0], y = c[1];
          if (side === 0) y = ib[1] + 6; if (side === 1) y = ib[3] - 6; if (side === 2) x = ib[0] + 6; if (side === 3) x = ib[2] - 6;
          if (side === 0) y -= 18; if (side === 1) y += 18; if (side === 2) x -= 18; if (side === 3) x += 18;
          var cc = L(x, y);
          M.cyl(cc[0], cc[1], 0.2, Y(0), Y(0.015), C.brass, 20);
          M.cyl(cc[0], cc[1], 0.025, Y(0.015), Y(0.6), C.brass, 8);
          M.cyl(cc[0], cc[1], 0.19, Y(0.6), Y(0.66), C.mocha, 24);
        });
        break;
      }
      case 'counter': case 'appl': case 'sink': case 'hob': {
        M.prism(q, Y(0.08), Y(0.88), C.veneer, C.veneer, 5); M.prism(q, Y(0), Y(0.08), C.black);
        M.prism(q, Y(0.88), Y(0.92), C.marble, C.marble, 6);
        // ściana po stronie y=0 bloku; front po przeciwnej
        var fw = lb[2] - lb[0], probe = function (yy, s) { return againstWall([L(lb[0] + fw * .25, yy + s * 8), L(lb[0] + fw * .75, yy + s * 8)]); };
        var wA = probe(lb[1], -1), wB = probe(lb[3], 1), ksg = wA ? 1 : wB ? -1 : sgn;   // strona ściany sprawdzana geometrią
        var wallY = ksg > 0 ? lb[1] : lb[3], frontY = ksg > 0 ? lb[3] : lb[1]; sgn = ksg;
        var nF = Math.max(1, Math.round(fw / 60)), fs = fw / nF;
        for (var k = 0; k < nF; k++) {                                       // uchwyty: smukłe mosiężne listwy na frontach
          var a0 = lb[0] + k * fs + 12, a1 = lb[0] + (k + 1) * fs - 12;
          if (a1 - a0 > 6) M.prism(R([a0, Math.min(frontY, frontY + sgn * 2.5), a1, Math.max(frontY, frontY + sgn * 2.5)]), Y(0.78), Y(0.795), C.brass);
        }
        if (!wA && !wB) break;
        if (it.t === 'appl') {} else if (it.t !== 'hob') {                    // szafki górne z forniru
          M.prism(R([lb[0] + 1, Math.min(wallY, wallY + sgn * 35), lb[2] - 1, Math.max(wallY, wallY + sgn * 35)]), Y(1.42), Y(WALL_H - 0.02), C.veneer, C.veneer, 5);
          for (var k2 = 0; k2 < nF; k2++) { var b0 = lb[0] + k2 * fs + 12, b1 = lb[0] + (k2 + 1) * fs - 12, fy = wallY + sgn * 35; if (b1 - b0 > 6) M.prism(R([b0, Math.min(fy, fy + sgn * 2.5), b1, Math.max(fy, fy + sgn * 2.5)]), Y(1.45), Y(1.465), C.brass); }
        } else {                                                              // okap nad płytą
          M.prism(R([lb[0] + 8, Math.min(wallY, wallY + sgn * 40), lb[2] - 8, Math.max(wallY, wallY + sgn * 40)]), Y(1.55), Y(WALL_H - 0.02), C.veneer, C.veneer, 5);
        }
        if (it.t === 'hob') { M.prism(R([lb[0] + 8, lb[1] + 8, lb[2] - 8, lb[3] - 8]), Y(0.92), Y(0.925), C.black); }
        if (it.t === 'sink') { M.prism(R([lb[0] + 10, lb[1] + 10, lb[2] - 10, lb[3] - 10]), Y(0.92), Y(0.924), C.steel); var c2 = L((lb[0] + lb[2]) / 2, sgn > 0 ? lb[1] + 6 : lb[3] - 6); M.cyl(c2[0], c2[1], 0.015, Y(0.92), Y(1.2), C.brass, 8); }
        break;
      }
      case 'fridge': { M.prism(q, Y(0), Y(2.2), C.veneer, C.veneer, 5); break; }
      case 'wardrobe': {
        M.prism(q, Y(0), Y(2.3), C.oakLight, C.oakLight);
        var ww = lb[2] - lb[0], wd = lb[3] - lb[1], wx = ww >= wd;              // fronty wzdłuż dłuższego boku
        var wl = wx ? ww : wd, side = function (v, s) { return wx ? againstWall([L(lb[0] + ww * .25, v + s * 8), L(lb[0] + ww * .75, v + s * 8)]) : againstWall([L(v + s * 8, lb[1] + wd * .25), L(v + s * 8, lb[1] + wd * .75)]); };
        var lo = wx ? lb[1] : lb[0], hi = wx ? lb[3] : lb[2], bA = side(lo, -1), bB = side(hi, 1), fs_ = bA ? 1 : bB ? -1 : sgn, fr = fs_ > 0 ? hi : lo;
        var A0 = wx ? lb[0] : lb[1], nD = Math.max(1, Math.round(wl / 60)), dw = wl / nD;
        var WR = function (a0, a1, d0, d1, y0, y1, col) { M.prism(R(wx ? [a0, Math.min(d0, d1), a1, Math.max(d0, d1)] : [Math.min(d0, d1), a0, Math.max(d0, d1), a1]), Y(y0), Y(y1), col); };
        for (var k = 1; k < nD; k++) { var g = A0 + k * dw; WR(g - 0.4, g + 0.4, fr, fr + fs_ * 0.4, 0.02, 2.28, C.umber); }   // szczeliny między drzwiami
        for (var k3 = 0; k3 < nD; k3++) { var hx = A0 + k3 * dw + (k3 % 2 ? 5 : dw - 5); WR(hx - 0.8, hx + 0.8, fr, fr + fs_ * 2.5, 0.95, 1.4, C.brass); }   // pionowe mosiężne uchwyty
        break;
      }
      case 'tv': {
        M.prism(q, Y(0.05), Y(0.42), C.walnut);
        var ty = sgn > 0 ? lb[1] : lb[3] - 4; M.prism(R([lb[0] + 8, Math.min(ty, ty + 4), lb[2] - 8, Math.max(ty, ty + 4)]), Y(0.9), Y(1.5), C.black);   // środek ekranu 120 cm
        break;
      }
      case 'bath': {
        var b0 = big[0]; if (!b0) return; var inn = contained(b0);
        if (inn) { strips(b0, inn, 0, 0.56, C.white); M.prism(R(inn), Y(0), Y(0.4), [214, 222, 224]); } else M.prism(P(b0), Y(0), Y(0.56), C.white);
        break;
      }
      case 'shower': {
        var s1 = big[0]; if (!s1) break; M.prism(P(s1), Y(0), Y(0.03), C.travertine, C.travertine, 2, 2);
        var sb_ = s1.b, sw_ = sb_[2] - sb_[0], sd_ = sb_[3] - sb_[1];
        var edges = [[sb_[0], sb_[1], sb_[2], sb_[1], 0, -1], [sb_[0], sb_[3], sb_[2], sb_[3], 0, 1], [sb_[0], sb_[1], sb_[0], sb_[3], -1, 0], [sb_[2], sb_[1], sb_[2], sb_[3], 1, 0]];
        var wallE = null;
        edges.forEach(function (e) {
          var hz = e[1] === e[3], ln = hz ? sw_ : sd_; if (ln < 30) return;
          var w_ = againstWall([L(e[0] + (e[2] - e[0]) * .3 + e[4] * 8, e[1] + (e[3] - e[1]) * .3 + e[5] * 8), L(e[0] + (e[2] - e[0]) * .7 + e[4] * 8, e[1] + (e[3] - e[1]) * .7 + e[5] * 8)]);
          if (w_) { if (!wallE) wallE = e; return; }
          var gq = hz ? [e[0] + 2, e[1] - 0.6, e[2] - 2, e[1] + 0.6] : [e[0] - 0.6, e[1] + 2, e[0] + 0.6, e[3] - 2];
          if (GLASS_M) GLASS_M.prism(R(gq), Y(0.03), Y(2.0), C.glass, C.glass, 9, 9);
          M.prism(R(hz ? [e[0] + 1, e[1] - 1, e[2] - 1, e[1] + 1] : [e[0] - 1, e[1] + 1, e[0] + 1, e[3] - 1]), Y(1.99), Y(2.01), C.brass);   // mosiężny profil
        });
        if (wallE) { var hc = L((wallE[0] + wallE[2]) / 2 - wallE[4] * 22, (wallE[1] + wallE[3]) / 2 - wallE[5] * 22); M.cyl(hc[0], hc[1], 0.12, Y(2.05), Y(2.07), C.brass, 20); var hw = L((wallE[0] + wallE[2]) / 2, (wallE[1] + wallE[3]) / 2); M.cyl(hw[0], hw[1], 0.015, Y(0.9), Y(2.07), C.brass, 8); }
        var dc = L((sb_[0] + sb_[2]) / 2, (sb_[1] + sb_[3]) / 2); M.cyl(dc[0], dc[1], 0.05, Y(0.03), Y(0.034), C.steel, 12);
        break;
      }
      case 'wc': {
        regs.forEach(function (r) {
          if (r.A > 0.5) return;
          if (r.A < 0.2 && Math.min(r.w, r.d) > 25) M.prism(P(r), Y(0), Y(0.4), C.white);
          else M.prism(P(r), Y(0), Y(1.05), C.travertine);
        });
        break;
      }
      case 'basin': {
        var v0 = big[0]; if (!v0) return; M.prism(P(v0), Y(0.35), Y(0.82), C.walnut); M.prism(P(v0), Y(0.82), Y(0.86), C.travertine);
        var vc = cen(v0.P), vcc = L(vc[0], vc[1]); M.cyl(vcc[0], vcc[1], Math.min(v0.w, v0.d) / 260, Y(0.86), Y(0.95), C.white, 20);
        break;
      }
      default: { var g0 = big[0]; if (g0) M.prism(P(g0), Y(0), Y(0.45), C.sand); }
    }
  }

  /* ---------- WebGL ---------- */
  var VS = '#version 300 es\nlayout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 c;layout(location=3) in float m;' +
    'uniform mat4 uVP,uL;out vec3 vP,vN,vC;out float vM;out vec4 vL;void main(){vP=p;vN=n;vC=c;vM=m;vL=uL*vec4(p,1.);gl_Position=uVP*vec4(p,1.);}';
  var FS = '#version 300 es\nprecision highp float;in vec3 vP,vN,vC;in float vM;in vec4 vL;uniform sampler2D uS;uniform highp sampler2DArray uK;uniform mat4 uKM[8];uniform vec3 uKD[8];uniform vec3 uSun,uEye;uniform float uA;uniform vec3 uT;uniform vec2 uDh;uniform float uF;uniform int uPass;uniform float uNight;uniform int uNL;uniform vec3 uLP[24];out vec4 o;' +
    'vec3 lin(vec3 c){return pow(c,vec3(2.2));}' +
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float sh(){vec3 q=vL.xyz/vL.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;float s=0.;vec2 t=1./vec2(textureSize(uS,0));' +
    'for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){float d=texture(uS,q.xy+vec2(x,y)*t*4.).r;s+=q.z-.0022>d?0.:1.;}return smoothstep(0.,1.,s/25.);}' +
    // światło nieba: 8 map głębokości z różnych kierunków półsfery = miękka okluzja (pod meblami, w narożach, przy ścianach)
    'float skyV(vec3 N){float a=0.,w=0.;vec2 t=1./vec2(textureSize(uK,0).xy);for(int k=0;k<8;k++){float c=dot(N,uKD[k]);if(c<=0.)continue;vec4 l=uKM[k]*vec4(vP+N*.03,1.);vec3 q=l.xyz/l.w*.5+.5;float s=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float d=texture(uK,vec3(q.xy+vec2(x,y)*t*2.,float(k))).r;s+=q.z-.002>d?0.:1.;}a+=c*s/9.;w+=c;}return w>0.?a/w:1.;}' +
    'void main(){vec3 N=normalize(vN);vec3 col=lin(vC);int M=int(vM+.5);' +
    // przenikanie ścian: ściany (materiał 4) między kamerą a oglądanym miejscem robią się półprzezroczyste,
    // dolne 30 cm zostaje pełne, żeby był widoczny obrys pomieszczeń. Przebieg 0 – pełne, przebieg 1 – półprzezroczyste.
    'float fk=0.;if(M==4&&uF>0.){float sd=dot(vP.xz-uT.xz,uDh);float yw=vP.y-floor(vP.y/3.05)*3.05;float rd=distance(vP,uEye)/max(distance(uT,uEye),.01);fk=uF*smoothstep(.25,1.1,sd)*(1.-smoothstep(.55,.8,rd))*smoothstep(.26,.5,yw);}' +
    'if(uPass==0&&fk>.02)discard;if(uPass==1&&fk<=.02)discard;' +
    // oczko w suficie: świecące, ciepłe (wieczorem mocniej)
    'if(M==10){o=vec4(mix(vec3(.93,.92,.9),vec3(1.,.93,.8),uNight),1.);return;}' +
    'if(M==1&&N.y>.5){float cw=.42,bw=.12;float cx=vP.x/cw;float ci=floor(cx);float lx=fract(cx)*cw;float sg=mod(ci,2.)<1.?1.:-1.;' +
    'float u=(vP.z+sg*lx)*.7071;float ri=floor(u/bw);float fu=fract(u/bw);float v=h(vec2(ri,ci));' +
    // klepka: własny odcień każdej deski, słoje biegnące wzdłuż deski, lekkie przebarwienia
    'float t=(vP.z-sg*lx)*.7071;float gr=h(vec2(floor(fu*22.),ri*3.1+ci*7.3));float gw=.5+.5*sin(t*2.6+gr*6.283+fu*3.);' +
    'col*=.8+.34*v;col*=.93+.1*gr*(.55+.45*gw);col*=.97+.06*h(vec2(floor(t*9.),ri+ci));' +
    'float e=min(fu,1.-fu);float ec=min(fract(cx),1.-fract(cx))*cw;col*=mix(.8,1.,smoothstep(0.,.035,e))*mix(.78,1.,smoothstep(0.,.006,ec));}' +
    'if(M==2&&N.y>.5){vec2 g=fract(vP.xz/.6);float e=min(min(g.x,1.-g.x),min(g.y,1.-g.y));col*=mix(.9,1.,smoothstep(0.,.02,e));col*=.97+.05*h(floor(vP.xz/.6));}' +
    'if(M==3&&N.y>.5){float g=fract(vP.x*6.9);float bi=floor(vP.x*6.9);float v=h(vec2(bi,floor(vP.z*.45+h(vec2(bi,3.))*3.)));col*=.95+.06*v;col*=1.-.025*sin(vP.z*190.+bi*7.);col*=mix(.72,1.,smoothstep(0.,.06,min(g,1.-g)));}' +
    'if(M==5){float yl=vP.y-floor(vP.y/3.05)*3.05;float u=N.y>.5?vP.x:(abs(N.x)>abs(N.z)?vP.z:vP.x);float pw=.6,pi=floor(u/pw),fu=fract(u/pw);float m2=mod(pi,2.)<1.?fu:1.-fu;' +
    'float w=m2*pw*34.+sin(yl*2.3+pi*1.7)*1.4+sin(m2*9.+yl*.9)*.5;float g=.5+.5*sin(w*6.283*1.4);col*=.86+.1*g+.05*h(vec2(floor(m2*pw*240.),pi));' +
    'if(N.y<.5){float e=min(fu,1.-fu)*pw;col*=mix(.55,1.,smoothstep(0.,.004,e));float hy=abs(yl-.5);col*=mix(.6,1.,smoothstep(0.,.004,hy));}}' +
    'if(M==6){vec2 q=vP.xz*1.7+vec2(vP.y*.7);float n=sin(q.x*2.1+sin(q.y*1.3+q.x*.7)*2.4+sin(q.y*3.7)*.6);float v=smoothstep(.93,1.,abs(n));float n2=sin(q.y*5.3+sin(q.x*4.1)*1.6);float v2=smoothstep(.97,1.,abs(n2));col=mix(col,col*vec3(.62,.6,.6),v*.55+v2*.3);col*=.97+.03*h(floor(vP.xz*40.));}' +
    'if(M==7){vec3 q=vP*140.;float b=h(floor(q.xz)+floor(q.y)*vec2(1.7,2.3));float b2=h(floor(q.xz*.5+q.y*.3));col*=.86+.12*b+.06*b2;}' +
    'if(M==9){vec3 V=normalize(uEye-vP);float fr=pow(1.-abs(dot(N,V)),3.);o=vec4(mix(vC,vec3(.9,.95,1.),fr*.15),uA+fr*.05);return;}' +
    // ściany: listwa przypodłogowa z cieniem fugi i bardzo delikatna faktura tynku
    'if(M==0&&abs(N.y)<.5&&distance(vC,vec3(.929,.906,.859))<.01){float yw=vP.y-floor(vP.y/3.05)*3.05;if(yw<.08){col*=.97;col*=mix(.78,1.,smoothstep(0.,.006,.08-yw));}col*=.985+.03*h(floor(vP.xz*60.+vP.y*37.));}' +
    'float ndl=max(dot(N,uSun),0.);float s=sh();vec3 V=normalize(uEye-vP);float yl=vP.y-floor(vP.y/3.05)*3.05+.02;' +
    // światło nieba (chłodniejsze) + odbicie od podłogi z orzecha (ciepłe), miękka okluzja przy podłodze i w narożach
    'vec3 sky=vec3(.86,.9,1.),bounce=vec3(.76,.66,.56);float kv=skyV(N);float kv2=kv*kv*(3.-2.*kv);vec3 amb=mix(bounce*.5,sky*.7,N.y*.5+.5)*mix(.2,1.08,kv2);' +
    'float ao=mix(.7,1.,smoothstep(0.,.6,yl))*mix(.88,1.,smoothstep(0.,.25,yl));if(N.y>.5)ao=1.;' +
    'vec3 sunC=vec3(1.,.9,.76)*1.15;vec3 shC=mix(vec3(.62,.68,.8),vec3(1.),s);' +
    // wieczór: słońce gaśnie, niebo przygasa, świecą oczka (stożek w dół, zanik z odległością)
    'sunC*=1.-uNight;amb*=mix(1.,.1,uNight);vec3 pl=vec3(0.);for(int i=0;i<24;i++){if(i>=uNL)break;vec3 d=uLP[i]-vP;float r2=dot(d,d);vec3 dl=d*inversesqrt(r2);' +
    'float cone=smoothstep(.15,.75,dl.y);pl+=vec3(1.,.8,.58)*max(dot(N,dl),0.)*cone*1.25/(r2+.35);}' +
    'vec3 L=col*(amb*ao+sunC*ndl*shC*mix(.18,1.,s)+pl*uNight);' +
    // połysk zależny od materiału: lakierowany parkiet, polerowany marmur, satynowy fornir, reszta matowa
    'float gs=M==1?.35:M==6?.6:M==5?.18:M==2?.25:.04;float pw=M==6?90.:M==1?60.:30.;' +
    'float fr=.04+.96*pow(1.-max(dot(N,V),0.),5.);vec3 Hh=normalize(uSun+V);' +
    'L+=sunC*pow(max(dot(N,Hh),0.),pw)*gs*s*.9+sky*fr*gs*.35;' +
    // ACES (filmowe) mapowanie tonów
    'L*=.95;L=clamp((L*(2.51*L+.03))/(L*(2.43*L+.59)+.14),0.,1.);L=mix(vec3(dot(L,vec3(.2126,.7152,.0722))),L,.8);o=vec4(pow(L,vec3(1./2.2)),uPass==1?1.-fk*.86:uA);}';
  var SVS = '#version 300 es\nlayout(location=0) in vec3 p;uniform mat4 uL;void main(){gl_Position=uL*vec4(p,1.);}';
  var SFS = '#version 300 es\nprecision mediump float;out vec4 o;void main(){o=vec4(1.);}';

  // pełnoekranowy trójkąt (bez buforów)
  var QVS = '#version 300 es\nout vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
  // kierunek promienia dla piksela: baza kamery (prawo R, góra U, przód F), tan(fov/2), proporcje
  var RAY = 'uniform vec3 uR,uU,uFw;uniform float uTan,uAsp;vec3 ray(vec2 uv){vec2 q=uv*2.-1.;return normalize(uFw+uR*q.x*uTan*uAsp+uU*q.y*uTan);}';
  // niebo i tło miasta za oknami (spacer); wieczorem granat
  var SKYFS = '#version 300 es\nprecision highp float;in vec2 uv;' + RAY + 'uniform float uNight;out vec4 o;void main(){vec3 d=ray(uv);float h=d.y;' +
    'vec3 top=mix(vec3(.42,.6,.86),vec3(.05,.07,.14),uNight),hor=mix(vec3(.86,.89,.9),vec3(.2,.18,.22),uNight),gnd=mix(vec3(.46,.47,.44),vec3(.06,.06,.07),uNight);' +
    'vec3 c=h>0.?mix(hor,top,pow(clamp(h,0.,1.),.55)):mix(hor,gnd,smoothstep(0.,.08,-h));' +
    // Łódź z 4 piętra: płaska, niska zabudowa tuż pod linią horyzontu (prostokątne bryły) i korony drzew; bez gór
    'float a=atan(d.x,d.z)*(36./3.1415927);float id=floor(a),fr=fract(a);float hs=fract(sin(id*91.7)*4375.85);' +
    'float bt=-.02+.032*hs*hs;float gap=step(.08,fr)*step(fr,.92);' +
    'float tr=-.03+.012*sin(a*3.1)+.008*sin(a*9.7+1.3);' +
    'if(h<tr&&h>-.25)c=mix(mix(vec3(.4,.46,.36),hor,.3),vec3(.04,.05,.05),uNight);' +
    'if(gap>.5&&h<bt&&h>tr-.06){vec3 bc=mix(vec3(.78,.76,.72),vec3(.66,.66,.67),hs);float win=step(.5,fract(h*90.))*step(.3,fract(fr*7.));' +
    'vec3 nc=mix(vec3(.08,.08,.1),vec3(.9,.72,.45),win*step(.55,fract(sin(id*12.3+floor(h*90.))*999.)));c=mix(bc,nc,uNight);c=mix(c,hor,mix(.55,.25,uNight));}' +
    'o=vec4(c,1.);}';
  var ACCFS = '#version 300 es\nprecision highp float;in vec2 uv;uniform sampler2D uT;out vec4 o;void main(){o=texture(uT,uv);}';
  // postprodukcja: poświata jasnych miejsc, winieta (spacer), ciepła tonacja, lekkie ziarno
  var POSTFS = '#version 300 es\nprecision highp float;in vec2 uv;uniform sampler2D uT;uniform float uVig,uSeed;uniform vec2 uRes;out vec4 o;' +
    'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
    'void main(){vec4 c=texture(uT,uv);vec3 b=max(textureLod(uT,uv,3.).rgb-.78,0.)*.9+max(textureLod(uT,uv,5.).rgb-.7,0.)*.8;' +
    'vec3 col=c.rgb+b*.45;col=mix(col,col*vec3(1.03,1.,.95),.6);col=col*col*(3.-2.*col)*.25+col*.75;' +
    'float v=smoothstep(.35,1.15,length((uv-.5)*vec2(uRes.x/uRes.y,1.)));col*=mix(1.,.8,v*uVig);' +
    'col+=(h(uv*uRes+uSeed)-.5)*.014*c.a;o=vec4(col,max(c.a,dot(b,vec3(.33))));}';
  // panorama 360° (equirectangular z Blendera): środek obrazu = kierunek -Z, prawo = +X
  var PANOFS = '#version 300 es\nprecision highp float;in vec2 uv;' + RAY + 'uniform sampler2D uP,uQ;uniform float uMix;uniform vec2 uMk[16];uniform int uNM;uniform int uHot;out vec4 o;' +
    'vec3 pano(sampler2D s,vec3 d){vec2 t=vec2(.5+atan(d.x,-d.z)/6.2831853,.5-asin(clamp(d.y,-1.,1.))/3.1415927);return textureGrad(s,t,vec2(0.),vec2(0.)).rgb;}' +
    'void main(){vec3 d=ray(uv);vec3 c=pano(uP,d);if(uMix>0.)c=mix(c,pano(uQ,d),uMix);' +
    'if(d.y<-.06){float tt=1.6/-d.y;vec2 h=d.xz*tt;for(int i=0;i<16;i++){if(i>=uNM)break;float r=length(h-uMk[i]);float ring=(1.-smoothstep(.17,.2,r))*smoothstep(.11,.14,r);float dt=1.-smoothstep(.035,.05,r);' +
    'float a=(ring*.8+dt*.55)*(i==uHot?1.:.6)*(1.-smoothstep(4.,9.,tt));c=mix(c,vec3(1.),a);}}' +
    'o=vec4(c,1.);}';
  function mat4() { return new Float32Array(16); }
  function persp(f, a, n, fa) { var m = mat4(), t = 1 / Math.tan(f / 2); m[0] = t / a; m[5] = t; m[10] = (fa + n) / (n - fa); m[11] = -1; m[14] = 2 * fa * n / (n - fa); return m; }
  function ortho(l, r, b, t, n, f) { var m = mat4(); m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n); m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); m[15] = 1; return m; }
  function look(e, c, u) {
    var z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], l = Math.hypot(z[0], z[1], z[2]); z = z.map(function (v) { return v / l; });
    var x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]; l = Math.hypot(x[0], x[1], x[2]); x = x.map(function (v) { return v / l; });
    var y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    var m = mat4(); m[0] = x[0]; m[4] = x[1]; m[8] = x[2]; m[1] = y[0]; m[5] = y[1]; m[9] = y[2]; m[2] = z[0]; m[6] = z[1]; m[10] = z[2];
    m[12] = -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]); m[13] = -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]); m[14] = -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]); m[15] = 1;
    return m;
  }
  function mul(a, b) { var o = mat4(); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }

  function Viewer(canvas) {
    var gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('webgl2');
    this.gl = gl; this.cv = canvas;
    function prog(vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); });
      gl.linkProgram(p); return p;
    }
    this.P = prog(VS, FS); this.SP = prog(SVS, SFS);
    this.prog = prog; this.qvao = gl.createVertexArray();
    this.night = 0; this.photo = false; this.accN = 0;
    var S = 2048; this.SS = S;
    this.depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, S, S, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // 8 map głębokości „z nieba” (tablica tekstur) – liczone raz po wczytaniu modelu
    var K = 1024; this.KS = K;
    this.kt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.kt);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.DEPTH_COMPONENT24, K, K, 8, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.NEAREST); });
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.kfb = gl.createFramebuffer();
    this.az = -0.62; this.el = 1.0; this.zoom = 1; this.pan = [0, 0]; this.meshes = [];
  }
  Viewer.prototype.upload = function (M) {
    var gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [[M.p, 3], [M.n, 3], [M.c, 3], [M.m, 1]].forEach(function (a, i) {
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a[0]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[1], gl.FLOAT, false, 0, 0);
    });
    gl.bindVertexArray(null);
    return { vao: vao, n: M.p.length / 3 };
  };
  Viewer.prototype.set = function (opaque, glass, box) {
    var gl = this.gl;
    this.meshes.forEach(function (m) { gl.deleteVertexArray(m.vao); });
    this.op = this.upload(opaque); this.gl_ = this.upload(glass); this.meshes = [this.op, this.gl_];
    this.box = box;   // [x0, z0, x1, z1, yTop]
    this.bakeSky();
    this.draw();
  };
  Viewer.prototype.bakeSky = function () {
    var gl = this.gl, b = this.box; if (!b) return;
    var cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, R = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + 0.8;
    var M = new Float32Array(16 * 8), D = new Float32Array(24);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.kfb); gl.viewport(0, 0, this.KS, this.KS);
    gl.enable(gl.DEPTH_TEST); gl.colorMask(false, false, false, false); gl.useProgram(this.SP);
    for (var k = 0; k < 8; k++) {
      var el = k < 6 ? 0.78 : 1.22, az = k < 6 ? k * Math.PI / 3 + 0.3 : (k - 6) * Math.PI + 1.1;   // 6 kierunków nisko + 2 prawie z zenitu
      var d = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
      var e = [cx + d[0] * 30, b[4] * 0.5 + d[1] * 30, cz + d[2] * 30];
      var L = mul(ortho(-R, R, -R, R, 1, 70), look(e, [cx, b[4] * 0.5, cz], Math.abs(d[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0]));
      M.set(L, k * 16); D.set(d, k * 3);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, this.kt, 0, k);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.SP, 'uL'), false, L);
      gl.bindVertexArray(this.op.vao); gl.drawArrays(gl.TRIANGLES, 0, this.op.n);
    }
    gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.kM = M; this.kD = D;
  };
  /* kamera: obrót (az, el), przybliżenie i przesunięcie punktu, na który patrzymy (pan) */
  Viewer.prototype.camera = function () {
    var b = this.box, cv = this.cv, W = cv.clientWidth || 1, H = cv.clientHeight || 1;
    if (this.walk) {   // spacer: kamera na wysokości oczu (160 cm), kierunek patrzenia: yaw / pitch
      var w = this.walk, cp = Math.cos(w.pitch);
      var d = [Math.sin(w.yaw) * cp, Math.sin(w.pitch), Math.cos(w.yaw) * cp];
      var e = [w.x, 1.6, w.z];
      return { cx: (b[0] + b[2]) / 2, cz: (b[1] + b[3]) / 2, R: Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + 0.5, fov: 1.15, dist: 1, eye: e,
        tgt: [e[0] + d[0], e[1] + d[1], e[2] + d[2]], dir: [-d[0], -d[1], -d[2]], W: W, H: H, walk: true };
    }
    var cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, R = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + 0.5;
    var fov = 0.5, dist = R / Math.sin(fov / 2) * 0.8 / this.zoom * Math.max(1, (H / W) * 1.25);   // model wypełnia większą część kadru
    var tgt = [cx + this.pan[0], b[4] * 0.12, cz + this.pan[1]];
    var dir = [Math.cos(this.el) * Math.sin(this.az), Math.sin(this.el), Math.cos(this.el) * Math.cos(this.az)];
    var eye = [tgt[0] + dir[0] * dist, tgt[1] + dir[1] * dist, tgt[2] + dir[2] * dist];
    return { cx: cx, cz: cz, R: R, fov: fov, dist: dist, tgt: tgt, eye: eye, dir: dir, W: W, H: H };
  };
  // punkt podłogi pod danym miejscem ekranu (px względem płótna)
  Viewer.prototype.groundAt = function (px, py) {
    if (!this.box) return null;
    var C = this.camera(), f = C.dir.map(function (v) { return -v; });
    var ra = this.walk ? this.walk.yaw + Math.PI : this.az, r = [Math.cos(ra), 0, -Math.sin(ra)];
    var u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    var t = Math.tan(C.fov / 2), nx = (px / C.W * 2 - 1) * t * C.W / C.H, ny = (1 - py / C.H * 2) * t;
    var d = [f[0] + r[0] * nx + u[0] * ny, f[1] + r[1] * nx + u[1] * ny, f[2] + r[2] * nx + u[2] * ny];
    if (d[1] > -1e-3) return null;
    var k = ((C.walk ? 0 : C.tgt[1]) - C.eye[1]) / d[1];
    return [C.eye[0] + d[0] * k, C.eye[2] + d[2] * k];
  };
  Viewer.prototype.clampPan = function () {
    var b = this.box; if (!b) return;
    // im bardziej oddalony widok, tym mniejsze dopuszczalne przesunięcie – przy widoku startowym bryła zawsze jest na środku kadru
    var k = Math.max(0, Math.min(1, (this.zoom - 1.05) / 1.1));
    var hx = (b[2] - b[0]) / 2 * k, hz = (b[3] - b[1]) / 2 * k;
    this.pan[0] = Math.max(-hx, Math.min(hx, this.pan[0])); this.pan[1] = Math.max(-hz, Math.min(hz, this.pan[1]));
  };
  // przesunięcie widoku o (dx, dy) pikseli ekranu
  Viewer.prototype.panBy = function (dx, dy) {
    var C = this.camera(), wpp = 2 * C.dist * Math.tan(C.fov / 2) / C.H, s = Math.max(0.35, Math.sin(this.el));
    var ca = Math.cos(this.az), sa = Math.sin(this.az);
    this.pan[0] += -ca * dx * wpp - sa * dy * wpp / s;
    this.pan[1] += sa * dx * wpp - ca * dy * wpp / s;
    this.clampPan();
  };
  // przybliżenie do wskazanego miejsca: punkt pod palcami / kursorem zostaje w miejscu
  Viewer.prototype.zoomAt = function (z, px, py) {
    var g0 = px == null ? null : this.groundAt(px, py);
    this.zoom = Math.max(0.7, Math.min(6, z));
    var g1 = g0 ? this.groundAt(px, py) : null;
    if (g0 && g1) { this.pan[0] += g0[0] - g1[0]; this.pan[1] += g0[1] - g1[1]; this.clampPan(); }
  };
  /* ---------- fotorealizm (lokal próbny): bufory, akumulacja, postprodukcja ---------- */
  Viewer.prototype.uq = function (P, n) { return this.gl.getUniformLocation(P, n); };
  Viewer.prototype.quad = function () { var gl = this.gl; gl.bindVertexArray(this.qvao); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  Viewer.prototype.rayU = function (P, C) {   // baza kamery do shaderów ekranowych
    var gl = this.gl, f = C.dir.map(function (v) { return -v; }), up = [0, 1, 0];
    var r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]], rl = Math.hypot(r[0], r[1], r[2]) || 1; r = r.map(function (v) { return v / rl; });
    var u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    gl.uniform3fv(this.uq(P, 'uR'), r); gl.uniform3fv(this.uq(P, 'uU'), u); gl.uniform3fv(this.uq(P, 'uFw'), f);
    gl.uniform1f(this.uq(P, 'uTan'), Math.tan(C.fov / 2)); gl.uniform1f(this.uq(P, 'uAsp'), C.W / C.H);
  };
  Viewer.prototype.ensurePost = function (W, H) {
    var gl = this.gl;
    if (!this.PP) {
      this.PP = this.prog(QVS, POSTFS); this.PA = this.prog(QVS, ACCFS); this.PS = this.prog(QVS, SKYFS); this.PN = this.prog(QVS, PANOFS);
      this.f16 = !!gl.getExtension('EXT_color_buffer_float');
      this.sfb = gl.createFramebuffer(); this.afb = gl.createFramebuffer(); this.stex = gl.createTexture(); this.atex = gl.createTexture(); this.srb = gl.createRenderbuffer();
    }
    if (this.pw === W && this.ph === H) return; this.pw = W; this.ph = H;
    var t = function (tex, f16, mip) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, f16 ? gl.RGBA16F : gl.RGBA8, W, H, 0, gl.RGBA, f16 ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    t(this.stex, false, false); t(this.atex, this.f16, true);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.srb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.stex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.srb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.afb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.atex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  // klatka sceny -> średnia z poprzednimi (wygładzanie krawędzi) -> postprodukcja na ekran
  Viewer.prototype.composite = function (W, H, walk) {
    var gl = this.gl;
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.afb); gl.viewport(0, 0, W, H); gl.useProgram(this.PA);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.stex); gl.uniform1i(this.uq(this.PA, 'uT'), 0);
    if (this.accN > 0) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / (this.accN + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); }
    this.quad(); gl.disable(gl.BLEND);
    gl.bindTexture(gl.TEXTURE_2D, this.atex); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.PP); gl.uniform1i(this.uq(this.PP, 'uT'), 0);
    gl.uniform1f(this.uq(this.PP, 'uVig'), walk ? 1 : 0); gl.uniform1f(this.uq(this.PP, 'uSeed'), (this.accN * 17.3) % 97); gl.uniform2f(this.uq(this.PP, 'uRes'), W, H);
    this.quad(); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  };
  // po zatrzymaniu kamery: kolejne klatki z przesunięciem o ułamek piksela, uśredniane (ok. 0,5 s)
  Viewer.prototype.refineLater = function () {
    var self = this; clearTimeout(this.rt); if (this.rf) cancelAnimationFrame(this.rf);
    if (!this.photo) return;
    this.rt = setTimeout(function () {
      var hal = function (i, b) { var f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
      (function step() {
        if (self.accN >= 24 || self.pano) { self.rf = null; return; }
        self.accN++; self.jit = [hal(self.accN, 2) - 0.5, hal(self.accN, 3) - 0.5];
        self.drawScene(); self.jit = null; self.rf = requestAnimationFrame(step);
      })();
    }, 140);
  };
  // panorama 360°: obraz z Blendera rozpięty na sferze, rozglądanie się przeciąganiem
  Viewer.prototype.drawPano = function () {
    var gl = this.gl, cv = this.cv, p = this.pano;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    this.ensurePost(W, H);
    var cp = Math.cos(p.pitch), d = [Math.sin(p.yaw) * cp, Math.sin(p.pitch), Math.cos(p.yaw) * cp];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.PN); this.rayU(this.PN, { dir: [-d[0], -d[1], -d[2]], fov: p.fov, W: W, H: H });
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.uniform1i(this.uq(this.PN, 'uP'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, p.next || p.tex); gl.uniform1i(this.uq(this.PN, 'uQ'), 1); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(this.uq(this.PN, 'uMix'), p.next ? p.mix : 0);
    var mk = p.marks || [], mf = new Float32Array(32); mk.slice(0, 16).forEach(function (m, i) { mf[i * 2] = m[0]; mf[i * 2 + 1] = m[1]; });
    gl.uniform2fv(this.uq(this.PN, 'uMk[0]'), mf); gl.uniform1i(this.uq(this.PN, 'uNM'), p.next ? 0 : Math.min(16, mk.length)); gl.uniform1i(this.uq(this.PN, 'uHot'), p.hot == null ? -1 : p.hot);
    this.quad(); gl.enable(gl.DEPTH_TEST);
  };
  Viewer.prototype.draw = function () {
    if (this.pano) return this.drawPano();
    if (this.photo) { this.accN = 0; this.jit = null; }
    this.drawScene(); this.refineLater();
  };
  Viewer.prototype.drawScene = function () {
    var gl = this.gl, cv = this.cv, b = this.box; if (!b) return;
    if (!this.walk) this.clampPan();
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    var C = this.camera(), cx = C.cx, cz = C.cz, R = C.R, fov = C.fov, dist = C.dist, eye = C.eye, tgt = C.tgt;
    // bliska płaszczyzna zależna od odległości – przy mocnym przybliżeniu ściany nie są ucinane
    var VP = C.walk ? mul(persp(fov, W / H, 0.05, 80), look(eye, tgt, [0, 1, 0]))
      : mul(persp(fov, W / H, Math.max(0.04, dist * 0.03), dist * 3 + R * 2), look(eye, tgt, [0, 1, 0]));
    if (this.jit) { var jx = this.jit[0] * 2 / W, jy = this.jit[1] * 2 / H; for (var ji = 0; ji < 4; ji++) { VP[ji * 4] += jx * VP[ji * 4 + 3]; VP[ji * 4 + 1] += jy * VP[ji * 4 + 3]; } }
    var ceil = C.walk && this.ce && this.ce.n;
    var sun = [-0.42, 0.82, 0.38], sl = Math.hypot(sun[0], sun[1], sun[2]); sun = sun.map(function (v) { return v / sl; });
    var se = [cx + sun[0] * 30, sun[1] * 30, cz + sun[2] * 30];
    var LM = mul(ortho(-R, R, -R, R, 1, 70), look(se, [cx, 0, cz], [0, 1, 0]));
    // cienie
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.SS, this.SS);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.colorMask(false, false, false, false);
    gl.useProgram(this.SP); gl.uniformMatrix4fv(gl.getUniformLocation(this.SP, 'uL'), false, LM);
    gl.bindVertexArray(this.op.vao); gl.drawArrays(gl.TRIANGLES, 0, this.op.n);
    if (ceil) { gl.bindVertexArray(this.ce.vao); gl.drawArrays(gl.TRIANGLES, 0, this.ce.n); }   // w spacerze sufit rzuca cień – słońce wpada tylko przez okna
    gl.colorMask(true, true, true, true);
    // scena (lokal próbny: do bufora pośredniego, potem wygładzanie i postprodukcja)
    if (this.photo) this.ensurePost(W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.photo ? this.sfb : null);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (C.walk && this.photo) {   // niebo za oknami
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.useProgram(this.PS); this.rayU(this.PS, C); gl.uniform1f(this.uq(this.PS, 'uNight'), this.night);
      this.quad(); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    }
    gl.useProgram(this.P);
    var u = function (n) { return gl.getUniformLocation(this.P, n); }.bind(this);
    gl.uniformMatrix4fv(u('uVP'), false, VP); gl.uniformMatrix4fv(u('uL'), false, LM);
    gl.uniform3fv(u('uSun'), sun); gl.uniform3fv(u('uEye'), eye); gl.uniform1f(u('uA'), 1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.depth); gl.uniform1i(u('uS'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.kt); gl.uniform1i(u('uK'), 1);
    gl.uniformMatrix4fv(u('uKM'), false, this.kM); gl.uniform3fv(u('uKD'), this.kD);
    gl.uniform1f(u('uNight'), this.night); var LP = this.lights || []; gl.uniform1i(u('uNL'), Math.min(24, LP.length / 3)); if (LP.length) gl.uniform3fv(u('uLP[0]'), new Float32Array(LP.slice(0, 72)));
    // przenikanie ścian: siła rośnie przy niskim kącie i przybliżeniu; w widoku z góry ściany nie zasłaniają – brak przenikania
    // tylko po przybliżeniu: w widoku ogólnym ściany pełne; przenikają wyłącznie ściany blisko kamery, zasłaniające oglądane miejsce
    var fade = (1 - Math.min(1, Math.max(0, (this.el - 1.2) / 0.25))) * Math.min(1, Math.max(0, (this.zoom - 1.15) / 1.0));
    var hl = Math.hypot(C.dir[0], C.dir[2]) || 1;
    gl.uniform3fv(u('uT'), tgt); gl.uniform2f(u('uDh'), C.dir[0] / hl, C.dir[2] / hl); gl.uniform1f(u('uF'), this.xray === false || C.walk ? 0 : fade); gl.uniform1i(u('uPass'), 0);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    gl.bindVertexArray(this.op.vao); gl.drawArrays(gl.TRIANGLES, 0, this.op.n);
    if (ceil) { gl.bindVertexArray(this.ce.vao); gl.drawArrays(gl.TRIANGLES, 0, this.ce.n); gl.bindVertexArray(this.op.vao); }
    // półprzezroczyste części ścian – po bryłach, bez zapisu głębi, żeby było widać, co jest za nimi
    if (fade > 0.02 && this.xray !== false && !C.walk) {
      gl.uniform1i(u('uPass'), 1); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, this.op.n);
      gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1i(u('uPass'), 0);
    }
    gl.disable(gl.CULL_FACE);
    // szkło jednolite: najpierw sama głębia szyb, potem kolor tylko najbliższej warstwy (bez sumowania kilku tafli)
    gl.bindVertexArray(this.gl_.vao);
    gl.colorMask(false, false, false, false); gl.depthMask(true); gl.drawArrays(gl.TRIANGLES, 0, this.gl_.n);
    gl.colorMask(true, true, true, true); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(u('uA'), 0.24);
    gl.drawArrays(gl.TRIANGLES, 0, this.gl_.n);
    gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND);
    if (this.photo) this.composite(W, H, C.walk);
  };

  function model(data, which) {
    var M = new Mesh(), G = new Mesh(), lv = data.levels;
    PEOPLE = {}; WALK = { floors: [], block: [], ceil: new Mesh(), lights: [] };
    var base = lv[0], box = [Infinity, Infinity, -Infinity, -Infinity, WALL_H];
    lv.forEach(function (l, i) {
      if (which !== undefined && which !== i) return;
      var dx = l.ox - base.ox, dz = base.oy - l.oy, dy = which === undefined ? i * LEVEL_DZ : 0;
      buildLevel(M, l, dx, dz, dy, M, G);
      box[0] = Math.min(box[0], dx); box[1] = Math.min(box[1], dz); box[2] = Math.max(box[2], dx + l.w); box[3] = Math.max(box[3], dz + l.h);
    });
    // przytnij ramkę do faktycznej geometrii (bez marginesu 60 cm)
    // kadr wg ścian (tarasy mogą wychodzić poza kadr)
    var ext = [Infinity, Infinity, -Infinity, -Infinity];
    lv.forEach(function (l, i) {
      if (which !== undefined && which !== i) return;
      var dx = l.ox - base.ox, dz = base.oy - l.oy;
      l.walls.forEach(function (w) { ext[0] = Math.min(ext[0], w[0] + dx); ext[1] = Math.min(ext[1], w[1] + dz); ext[2] = Math.max(ext[2], w[2] + dx); ext[3] = Math.max(ext[3], w[3] + dz); });
    });
    if (!isFinite(ext[0])) for (var i = 0; i < M.p.length; i += 3) { ext[0] = Math.min(ext[0], M.p[i]); ext[1] = Math.min(ext[1], M.p[i + 2]); ext[2] = Math.max(ext[2], M.p[i]); ext[3] = Math.max(ext[3], M.p[i + 2]); }
    // sufit w spacerze: jedna płyta nad całym mieszkaniem łącznie ze ścianami i linią okien (bez szczeliny przy ramach)
    if (WALK.block.length) {
      var cb = [Infinity, Infinity, -Infinity, -Infinity];
      WALK.block.forEach(function (q) { cb[0] = Math.min(cb[0], q[0]); cb[1] = Math.min(cb[1], q[1]); cb[2] = Math.max(cb[2], q[2]); cb[3] = Math.max(cb[3], q[3]); });
      var CR = [[cb[0] - 0.3, cb[1] - 0.3], [cb[2] + 0.3, cb[1] - 0.3], [cb[2] + 0.3, cb[3] + 0.3], [cb[0] - 0.3, cb[3] + 0.3]];
      WALK.ceil.prism(CR, WALL_H, WALL_H + 0.25, C.ceil, C.ceil, 0); WALK.ceil.under(CR, WALL_H, C.ceil, 0);
    }
    return { M: M, G: G, box: [ext[0], ext[1], ext[2], ext[3], box[4]], walk: WALK };
  }

  /* ---------- okno ---------- */
  var dlg = null, viewer = null, data = null, level = 0;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  function ensure() {
    if (dlg) return;
    dlg = el('div', 'dh', '<div class="dh__in" role="dialog" aria-modal="true" aria-labelledby="dh-t">' +
      '<div class="dh__bar"><div><span class="caps dh__eyebrow">Wersja 3D</span><h3 class="display dh__t" id="dh-t"></h3></div>' +
      '<div class="dh__lv" hidden></div><button type="button" class="dh__x" aria-label="Zamknij">×</button></div>' +
      '<div class="dh__stage"><canvas class="dh__cv" aria-label="Model 3D mieszkania"></canvas><div class="dh__load caps">Ładowanie modelu…</div><div class="dh__tools"><button type="button" class="chip caps" data-cam="top">Widok z góry</button><button type="button" class="chip caps" data-cam="reset">Wyśrodkuj</button><button type="button" class="chip caps chip--walk" data-cam="walk">Spacer</button><a class="chip caps dh__win" href="#" hidden>Widok z okna</a></div>' +
      '<div class="dh__photo" hidden><button type="button" class="chip caps" data-fx="night" aria-pressed="false">Wieczór</button><span class="dh__pano"></span></div></div>' +
      '<div class="dh__foot"><span class="caps dh__hint">Przeciągnij, aby obrócić · dwa palce lub prawy przycisk myszy, aby przesunąć · szczypnij lub kółko, aby przybliżyć · stuknij dwa razy w pokój, aby go przybliżyć, a w tło, aby wyśrodkować</span><span class="dh__note">Wizualizacja poglądowa na podstawie rzutu architektonicznego. Aranżacja i&nbsp;wyposażenie przykładowe.</span></div></div>');
    document.body.appendChild(dlg);
    var cv = dlg.querySelector('canvas');
    try { viewer = new Viewer(cv); } catch (e) { viewer = null; }
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('.dh__x')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dlg.classList.contains('is-open')) close(); });
    /* ---------- fotorealizm – lokal próbny: wieczór i zdjęcia 360° z Blendera ---------- */
    var phBar = dlg.querySelector('.dh__photo'), panoBox = dlg.querySelector('.dh__pano'), panoTex = {};
    function paintPhoto() {
      var on = viewer && viewer.photo; phBar.hidden = !on; if (!on) return;
      var pts = viewer.panos || [];
      var rooms = {}; pts.forEach(function (p, i) { if (!(p.label in rooms)) rooms[p.label] = i; });
      var cur = viewer.pano ? pts[viewer.pano.i].label : null;
      var chips = Object.keys(rooms).map(function (l) { return '<button type="button" class="chip caps" data-fx="pano" data-i="' + rooms[l] + '"' + (l === cur ? ' aria-pressed="true"' : '') + '>' + (viewer.pano ? '' : '360° · ') + l + '</button>'; }).join('');
      panoBox.innerHTML = (viewer.pano ? '<button type="button" class="chip caps chip--walk" data-fx="back">Wróć do modelu</button>' : '') + chips;
      dlg.classList.toggle('is-pano', !!viewer.pano);
    }
    var HINT_PANO = 'Spacer (wizualizacja) · przeciągnij, aby się rozejrzeć · stuknij krąg na podłodze lub W / strzałka, aby przejść · kółko: przybliżenie';
    function texOf(p, cb) {
      if (panoTex[p.src]) return cb(panoTex[p.src]);
      if (p.wait) return p.wait.push(cb); p.wait = [cb];
      var img = new Image(); img.onload = function () {
        var gl = viewer.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        panoTex[p.src] = t; var w = p.wait; p.wait = null; w.forEach(function (f) { f(t); });
      };
      img.onerror = function () { p.wait = null; var l = dlg.querySelector('.dh__load'); l.hidden = false; l.textContent = 'Nie udało się wczytać zdjęcia 360°.'; };
      img.src = p.src;
    }
    // widoczność między punktami: odcinek nie przecina ściany ani okna
    function seen(a, b) {
      var B = (viewer.walkData && viewer.walkData.block) || [];
      for (var k = 1; k < 32; k++) { var t = k / 32, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        if (B.some(function (r) { return x > r[0] && x < r[2] && z > r[1] && z < r[3]; })) return false; }
      return true;
    }
    function neighbors(i) {
      var a = viewer.panos[i]; return viewer.panos.map(function (b, j) { return j; }).filter(function (j) {
        var b = viewer.panos[j]; return j !== i && Math.hypot(b.x - a.x, b.z - a.z) < 6.5 && seen(a, b); });
    }
    function setMarks() {
      var pz = viewer.pano; if (!pz) return; var a = viewer.panos[pz.i];
      pz.nb = neighbors(pz.i); pz.marks = pz.nb.map(function (j) { var b = viewer.panos[j]; return [b.x - a.x, b.z - a.z]; });
      pz.nb.forEach(function (j) { texOf(viewer.panos[j], function () {}); });
    }
    function openPano(i, keepYaw) {
      var p = viewer.panos[i]; if (!p) return;
      var load = dlg.querySelector('.dh__load');
      if (!panoTex[p.src]) { load.hidden = false; load.textContent = 'Ładowanie zdjęcia 360°…'; }
      texOf(p, function (tex) {
        load.hidden = true; stopSpin(); stopAnim();
        var cur = viewer.pano;
        if (cur && cur.tex !== tex) {
          if (cur.next) return; cur.next = tex; cur.mix = 0; var t0 = null;
          var step = function (ts) { if (t0 === null) t0 = ts; var k = Math.min(1, (ts - t0) / 420); cur.mix = k * k * (3 - 2 * k); viewer.draw();
            if (k < 1) requestAnimationFrame(step); else { cur.tex = tex; cur.next = null; cur.i = i; cur.hot = null; setMarks(); paintPhoto(); viewer.draw(); } };
          requestAnimationFrame(step); return;
        }
        viewer.pano = { tex: tex, i: i, yaw: keepYaw != null ? keepYaw : (viewer.walk ? viewer.walk.yaw : Math.PI), pitch: -0.12, fov: cv.clientHeight > cv.clientWidth * 1.1 ? 1.75 : 1.25 };   // pionowy ekran telefonu: szersze pole widzenia
        setMarks(); dlg.querySelector('.dh__hint').textContent = HINT_PANO; paintPhoto(); viewer.draw();
      });
    }
    // kierunek startowy: tam, gdzie najdalej widać (rzut na płasko po ścianach), czyli zwykle w głąb salonu i ku oknom
    function openYaw(p) {
      var B = (viewer.walkData && viewer.walkData.block) || [], D = [];
      for (var k = 0; k < 48; k++) { var a = k / 48 * Math.PI * 2, d = 0.2;
        for (; d < 12; d += 0.1) { var x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (B.some(function (r) { return x > r[0] && x < r[2] && z > r[1] && z < r[3]; })) break; }
        D.push(d); }
      var best = 0, bs = -1; for (k = 0; k < 48; k++) { var sm = 0; for (var j = -5; j <= 5; j++) sm += Math.min(D[(k + j + 48) % 48], 8); if (sm > bs) { bs = sm; best = k; } }
      return best / 48 * Math.PI * 2;
    }
    // krok: najbliższy widoczny punkt w kierunku patrzenia (dir 1) lub za plecami (dir -1)
    function stepPano(dir) {
      var pz = viewer.pano; if (!pz || pz.next) return; var a = viewer.panos[pz.i], best = null, bs = 1e9;
      var fx = Math.sin(pz.yaw) * dir, fz = Math.cos(pz.yaw) * dir;
      (pz.nb || []).forEach(function (j) { var b = viewer.panos[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
        var c = (dx * fx + dz * fz) / d; if (c < 0.55) return; var sc = d * (2.2 - c); if (sc < bs) { bs = sc; best = j; } });
      if (best != null) openPano(best);
    }
    function panoRay(pz, px, py) {   // ten sam układ co Viewer.rayU
      var cp = Math.cos(pz.pitch), f = [Math.sin(pz.yaw) * cp, Math.sin(pz.pitch), Math.cos(pz.yaw) * cp];
      var r = [-f[2], 0, f[0]], rl = Math.hypot(r[0], r[2]) || 1; r = [r[0] / rl, 0, r[2] / rl];
      var u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      var W = cv.clientWidth, H = cv.clientHeight, t = Math.tan(pz.fov / 2), qx = (px / W * 2 - 1) * t * W / H, qy = (1 - py / H * 2) * t;
      return [f[0] + r[0] * qx + u[0] * qy, f[1] + r[1] * qx + u[1] * qy, f[2] + r[2] * qx + u[2] * qy];
    }
    // stuknięcie w panoramie: punkt na podłodze -> najbliższy widoczny punkt spaceru
    function tapPano(px, py) {
      var pz = viewer.pano; if (!pz || pz.next) return;
      var d = panoRay(pz, px, py); if (d[1] > -0.03) return;
      var k = 1.6 / -d[1], h = [d[0] * k, d[2] * k], a = viewer.panos[pz.i], best = null, bs = 1e9;
      (pz.nb || []).forEach(function (j) { var b = viewer.panos[j], e = Math.hypot(b.x - a.x - h[0], b.z - a.z - h[1]); if (e < bs) { bs = e; best = j; } });
      if (best != null && bs < 1.6) openPano(best);
    }
    function closePano() { if (!viewer.pano) return; viewer.pano = null; dlg.querySelector('.dh__hint').textContent = viewer.walk ? HINT_WALK : HINT_ORBIT; paintPhoto(); viewer.draw(); }
    phBar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fx]'); if (!b) return;
      if (b.dataset.fx === 'night') { viewer.night = viewer.night ? 0 : 1; b.setAttribute('aria-pressed', String(!!viewer.night)); viewer.draw(); }
      else if (b.dataset.fx === 'pano') { var pi = +b.dataset.i; if (viewer.pano) viewer.pano.yaw = openYaw(viewer.panos[pi]); openPano(pi, openYaw(viewer.panos[pi])); }
      else if (b.dataset.fx === 'back') closePano();
    });
    dlg.addEventListener('n75:photo', paintPhoto);

    /* ---------- spacer po mieszkaniu ---------- */
    var keys = {}, walkLoop = null, walkGo = null;
    var HINT_ORBIT = dlg.querySelector('.dh__hint').textContent;
    dlg.dataset.hint = HINT_ORBIT;
    var HINT_WALK = 'Przeciągnij, aby się rozejrzeć · stuknij podłogę, aby tam przejść · W A S D lub strzałki, aby iść · kółko: krok do przodu / do tyłu';
    var free = function (x, z) {
      var W_ = viewer.walkData; if (!W_) return true; var rr = 0.22;
      if (W_.block.some(function (b) { return x > b[0] - rr && x < b[2] + rr && z > b[1] - rr && z < b[3] + rr; })) return false;
      return W_.floors.some(function (f) { return inside([x, z], f.p); });
    };
    var area = function (P) { var a = 0; for (var i = 0, j = P.length - 1; i < P.length; j = i++) a += (P[j][0] + P[i][0]) * (P[j][1] - P[i][1]); return Math.abs(a / 2); };
    var moveBy = function (dx_, dz_) {   // ruch z kolizjami: przy ścianie ślizgamy się wzdłuż niej
      var w = viewer.walk; if (!w) return;
      if (free(w.x + dx_, w.z + dz_)) { w.x += dx_; w.z += dz_; }
      else if (free(w.x + dx_, w.z)) w.x += dx_;
      else if (free(w.x, w.z + dz_)) w.z += dz_;
    };
    function startWalk() {
      if (!viewer || !viewer.box) return; stopSpin(); stopAnim();
      var W_ = viewer.walkData || { floors: [] };
      var rooms = W_.floors.filter(function (f) { return !f.out; }).sort(function (a, b) { return area(b.p) - area(a.p); });
      var big = rooms[0], st = null;
      if (big) {   // start: środek największego pokoju (zwykle salon); jeśli tam przeszkoda – najbliższy wolny punkt
        var c = [0, 0]; big.p.forEach(function (p) { c[0] += p[0] / big.p.length; c[1] += p[1] / big.p.length; });
        for (var r_ = 0; r_ < 3 && !st; r_ += 0.1) for (var a_ = 0; a_ < 6.28 && !st; a_ += 0.4) { var q = [c[0] + Math.cos(a_) * r_, c[1] + Math.sin(a_) * r_]; if (free(q[0], q[1])) st = q; }
      }
      if (!st) { var b = viewer.box; st = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
      // patrzymy w stronę, gdzie jest najwięcej wolnej przestrzeni
      var best = 0, by = 0;
      for (var y_ = 0; y_ < 6.28; y_ += 0.2) { var d_ = 0; while (d_ < 8 && free(st[0] + Math.sin(y_) * d_, st[1] + Math.cos(y_) * d_)) d_ += 0.1; if (d_ > best) { best = d_; by = y_; } }
      viewer.walk = { x: st[0], z: st[1], yaw: by, pitch: -0.08 };
      dlg.classList.add('is-walk'); dlg.querySelector('[data-cam="walk"]').textContent = 'Zakończ spacer';
      var wl = dlg.querySelector('.dh__win'); if (wl && CUR_ID) { wl.href = 'makieta.html?okno=' + encodeURIComponent(CUR_ID); wl.hidden = false; }
      dlg.querySelector('.dh__hint').textContent = HINT_WALK; viewer.draw();
    }
    function endWalk() {
      if (!viewer) return; viewer.walk = null; walkGo = null; keys = {};
      dlg.classList.remove('is-walk'); dlg.querySelector('[data-cam="walk"]').textContent = 'Spacer';
      var wl = dlg.querySelector('.dh__win'); if (wl) wl.hidden = true;
      dlg.querySelector('.dh__hint').textContent = HINT_ORBIT;
      viewer.az = -0.62; viewer.el = 1.0; viewer.zoom = 1; viewer.pan = [0, 0]; viewer.draw();
    }
    function tickWalk() {
      if (walkLoop) return;
      var last = performance.now();
      (function step(ts) {
        var w = viewer && viewer.walk; if (!w) { walkLoop = null; return; }
        var dt = Math.min(0.05, (ts - last) / 1000); last = ts;
        var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), sd = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), turn = (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0);
        var moving = f || sd || turn || walkGo;
        if (turn) w.yaw -= turn * 1.6 * dt;
        if (f || sd) { walkGo = null; var sp = 1.4 * dt; moveBy((Math.sin(w.yaw) * f - Math.cos(w.yaw) * sd) * sp, (Math.cos(w.yaw) * f + Math.sin(w.yaw) * sd) * sp); }
        else if (walkGo) {   // przejście do stukniętego miejsca
          var gx = walkGo[0] - w.x, gz = walkGo[1] - w.z, gl_ = Math.hypot(gx, gz);
          var ty = Math.atan2(gx, gz), dy_ = Math.atan2(Math.sin(ty - w.yaw), Math.cos(ty - w.yaw)); w.yaw += dy_ * Math.min(1, dt * 6);
          if (gl_ < 0.05) walkGo = null; else { var st_ = Math.min(gl_, 1.6 * dt), ox = w.x, oz = w.z; moveBy(gx / gl_ * st_, gz / gl_ * st_); if (ox === w.x && oz === w.z) walkGo = null; }
        }
        viewer.draw();
        walkLoop = moving ? requestAnimationFrame(step) : null;
      })(last);
    }
    document.addEventListener('keydown', function (e) {
      if (viewer && viewer.pano && dlg.classList.contains('is-open')) { var kk = e.key.toLowerCase();
        if (kk === 'w' || kk === 'arrowup') { e.preventDefault(); stepPano(1); } else if (kk === 's' || kk === 'arrowdown') { e.preventDefault(); stepPano(-1); }
        else if (kk === 'a' || kk === 'arrowleft') { e.preventDefault(); viewer.pano.yaw += 0.2; viewer.draw(); } else if (kk === 'd' || kk === 'arrowright') { e.preventDefault(); viewer.pano.yaw -= 0.2; viewer.draw(); }
        return; }
      if (!viewer || !viewer.walk || !dlg.classList.contains('is-open')) return;
      var k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) < 0) return;
      e.preventDefault(); keys[k] = true; tickWalk();
    });
    document.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', function () { keys = {}; });

    // obrót, przesunięcie i przybliżenie (mysz, dotyk, rysik)
    var drag = null, pts = {}, lastTap = 0;
    var rel = function (x, y) { var r = cv.getBoundingClientRect(); return [x - r.left, y - r.top]; };
    var base = function (e) {
      var k = Object.keys(pts);
      if (k.length >= 2) {
        var a = pts[k[0]], b = pts[k[1]];
        drag = { two: true, d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: viewer.zoom, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
      } else if (k.length === 1) {
        var p = pts[k[0]];
        drag = { two: false, pan: !!(e && (e.button === 2 || e.button === 1 || e.shiftKey)), az: viewer.az, el: viewer.el, x: p[0], y: p[1], lx: p[0], ly: p[1] };
      } else drag = null;
    };
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    cv.addEventListener('pointerdown', function (e) {
      cv.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; stopSpin(); stopAnim(); base(e);
      // podwójne stuknięcie / kliknięcie: przybliż pokój pod palcem i spójrz z góry
      if (e.pointerType !== 'mouse' && Object.keys(pts).length === 1) {
        var now = Date.now(); if (!viewer.walk && now - lastTap < 320) { var q = rel(e.clientX, e.clientY); focusAt(q[0], q[1]); lastTap = 0; } else lastTap = now;
      }
    });
    cv.addEventListener('dblclick', function (e) { if (viewer.walk) return; var q = rel(e.clientX, e.clientY); focusAt(q[0], q[1]); });
    cv.addEventListener('pointermove', function (e) {
      if (!drag || !pts[e.pointerId]) return; pts[e.pointerId] = [e.clientX, e.clientY];
      var k = Object.keys(pts);
      if (drag.two && k.length >= 2) {
        var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (viewer.pano) { var pz2 = viewer.pano; if (drag.pf == null) { drag.pf = pz2.fov; drag.pd = d; } pz2.fov = Math.max(0.45, Math.min(1.9, drag.pf * drag.pd / d)); drag.pm = 99; req(); return; }   // szczypanie w spacerze 360° = przybliżenie
        viewer.panBy(m[0] - drag.m[0], m[1] - drag.m[1]); drag.m = m;
        var q = rel(m[0], m[1]); viewer.zoomAt(drag.z * d / drag.d, q[0], q[1]);
      } else if (!drag.two && viewer.pano) {
        var pz = viewer.pano, kf = pz.fov / (cv.clientHeight || 600);
        pz.yaw -= (e.clientX - drag.lx) * kf * 1.0; pz.pitch = Math.max(-1.45, Math.min(1.45, pz.pitch + (e.clientY - drag.ly) * kf));
        drag.pm = (drag.pm || 0) + Math.abs(e.clientX - drag.lx) + Math.abs(e.clientY - drag.ly);
        drag.lx = e.clientX; drag.ly = e.clientY;
      } else if (!drag.two && viewer.walk) {
        viewer.walk.yaw += (e.clientX - drag.lx) * 0.005;
        viewer.walk.pitch = Math.max(-1.1, Math.min(0.9, viewer.walk.pitch + (e.clientY - drag.ly) * 0.004));
        drag.moved = (drag.moved || 0) + Math.abs(e.clientX - drag.lx) + Math.abs(e.clientY - drag.ly);
        drag.lx = e.clientX; drag.ly = e.clientY;
      } else if (!drag.two) {
        if (drag.pan || e.shiftKey) { viewer.panBy(e.clientX - drag.lx, e.clientY - drag.ly); }
        else {
          viewer.az = drag.az - (e.clientX - drag.x) * 0.008;
          viewer.el = Math.max(0.3, Math.min(EL_TOP, drag.el + (e.clientY - drag.y) * 0.006));
        }
        drag.lx = e.clientX; drag.ly = e.clientY;
      }
      req();
    });
    cv.addEventListener('pointermove', function (e) {
      var pz = viewer && viewer.pano; if (!pz || pz.next || e.buttons) return; var q = rel(e.clientX, e.clientY), d = panoRay(pz, q[0], q[1]), h = null;
      if (d[1] < -0.03) { var k = 1.6 / -d[1], x = d[0] * k, z = d[2] * k, bs = 1.6; (pz.marks || []).forEach(function (m, i) { var e2 = Math.hypot(m[0] - x, m[1] - z); if (e2 < bs) { bs = e2; h = i; } }); }
      if (h !== pz.hot) { pz.hot = h; cv.style.cursor = h == null ? '' : 'pointer'; viewer.draw(); }
    });
    var up = function (e) {
      if (viewer && viewer.pano && drag && !drag.two && (drag.pm || 0) < 6 && e.type === 'pointerup') { var qp = rel(e.clientX, e.clientY); tapPano(qp[0], qp[1]); }
      // spacer: krótkie stuknięcie bez przeciągania = idź do wskazanego miejsca na podłodze
      if (viewer && viewer.walk && !viewer.pano && drag && !drag.two && (drag.moved || 0) < 6 && e.type === 'pointerup') {
        var q = rel(e.clientX, e.clientY), g = viewer.groundAt(q[0], q[1]);
        if (g && Math.hypot(g[0] - viewer.walk.x, g[1] - viewer.walk.z) < 12) { walkGo = g; tickWalk(); }
      }
      delete pts[e.pointerId]; base(e);
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) {
      e.preventDefault(); stopSpin(); stopAnim();
      if (viewer.pano) { viewer.pano.fov = Math.max(0.45, Math.min(1.9, viewer.pano.fov * Math.exp(e.deltaY * 0.001))); req(); return; }
      if (viewer.walk) { var w = viewer.walk, st = Math.max(-0.5, Math.min(0.5, -e.deltaY * 0.004)); moveBy(Math.sin(w.yaw) * st, Math.cos(w.yaw) * st); req(); return; }
      var q = rel(e.clientX, e.clientY);
      if (e.ctrlKey) viewer.zoomAt(viewer.zoom * Math.exp(-e.deltaY * 0.01), q[0], q[1]); // gest szczypania na gładziku
      else viewer.zoomAt(viewer.zoom * Math.exp(-e.deltaY * 0.0012), q[0], q[1]);
      req();
    }, { passive: false });
    dlg.querySelector('.dh__tools').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cam]'); if (!b) return; stopSpin();
      if (viewer.pano) closePano();
      if (b.dataset.cam === 'walk' && viewer.photo && viewer.panos && viewer.panos.length > 3 && !viewer.pano) {   // spacer na zdjęciach 360°
        // start: punkt salonu najbliżej środka salonu, widok na okna (-Z)
        var S = viewer.panos.filter(function (p) { return p.label === 'Salon'; }), sx = 0, sz = 0; S.forEach(function (p) { sx += p.x / S.length; sz += p.z / S.length; });
        var best = 0, bs = 1e9; viewer.panos.forEach(function (p, i) { if (p.label !== 'Salon') return; var d = Math.hypot(p.x - sx, p.z - sz); if (d < bs) { bs = d; best = i; } });
        openPano(best, openYaw(viewer.panos[best])); return;
      }
      if (b.dataset.cam === 'walk') { if (viewer.walk) endWalk(); else startWalk(); return; }
      if (viewer.walk) endWalk();
      if (b.dataset.cam === 'top') animTo({ el: EL_TOP });
      else animTo({ az: -0.62, el: 1.0, zoom: 1, pan: [0, 0] });
    });
    window.addEventListener('resize', function () { if (dlg.classList.contains('is-open')) req(); });
  }
  var raf = null, spin = null;
  function req() { if (!raf && viewer) raf = requestAnimationFrame(function () { raf = null; viewer.draw(); }); }
  function stopSpin() { if (spin) { cancelAnimationFrame(spin); spin = null; } }
  var EL_TOP = 1.555, anim = null; // ok. 89° – widok prosto z góry
  function stopAnim() { if (anim) { cancelAnimationFrame(anim); anim = null; } }
  // płynne przejście kamery do zadanych wartości
  function animTo(to, ms) {
    stopAnim(); if (!viewer) return;
    var from = { az: viewer.az, el: viewer.el, zoom: viewer.zoom, pan: viewer.pan.slice() }, t0 = null, dur = ms || 650;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) dur = 1;
    (function step(ts) {
      if (t0 === null) t0 = ts; var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      if ('az' in to) viewer.az = from.az + (to.az - from.az) * e;
      if ('el' in to) viewer.el = from.el + (to.el - from.el) * e;
      if ('zoom' in to) viewer.zoom = from.zoom + (to.zoom - from.zoom) * e;
      if (to.pan) { viewer.pan[0] = from.pan[0] + (to.pan[0] - from.pan[0]) * e; viewer.pan[1] = from.pan[1] + (to.pan[1] - from.pan[1]) * e; }
      viewer.draw(); anim = k < 1 ? requestAnimationFrame(step) : null;
    })(performance.now());
  }
  // przybliżenie pomieszczenia pod wskazanym punktem, widok z góry
  function focusAt(px, py) {
    if (!viewer || !viewer.box) return; stopSpin();
    var g = viewer.groundAt(px, py);
    var bx = viewer.box, inBox = g && g[0] > bx[0] - 0.3 && g[0] < bx[2] + 0.3 && g[1] > bx[1] - 0.3 && g[1] < bx[3] + 0.3;
    if (!inBox) { animTo({ az: -0.62, el: 1.0, zoom: 1, pan: [0, 0] }); return; }   // dwuklik w puste tło: wyśrodkuj
    var b = viewer.box, cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2;
    animTo({ el: EL_TOP, zoom: Math.min(6, Math.max(2.4, viewer.zoom * 1.8)), pan: [g[0] - cx, g[1] - cz] }, 750);
  }
  function intro() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var t0 = null, a0 = viewer.az - 0.5, e0 = 1.2;
    (function step(ts) {
      if (t0 === null) t0 = ts; var k = Math.min(1, (ts - t0) / 1600), e = 1 - Math.pow(1 - k, 3);
      viewer.az = a0 + 0.5 * e; viewer.el = e0 + (1.0 - e0) * e; viewer.draw();
      spin = k < 1 ? requestAnimationFrame(step) : null;
    })(performance.now());
  }
  function show(which) {
    var m = model(data, which);
    viewer.walkData = m.walk;
    var gl_ = viewer.gl; if (viewer.ce) gl_.deleteVertexArray(viewer.ce.vao);
    viewer.ce = m.walk.ceil && m.walk.ceil.p.length ? viewer.upload(m.walk.ceil) : null; viewer.lights = m.walk.lights;
    if (viewer.walk && dlg) endWalkExt();
    viewer.set(m.M, m.G, m.box);
  }
  function setLevels() {
    var box = dlg.querySelector('.dh__lv');
    if (data.levels.length < 2) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = ['Poziom dolny', 'Poziom górny'].map(function (t, i) { return '<button type="button" class="chip caps" data-lv="' + i + '" aria-pressed="' + (i === 0) + '">' + t + '</button>'; }).join('');
    box.querySelectorAll('[data-lv]').forEach(function (b) {
      b.addEventListener('click', function () {
        box.querySelectorAll('[data-lv]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        viewer.pan = [0, 0]; viewer.zoom = 1; show(+b.dataset.lv); intro();
      });
    });
  }
  function open(id, label, opts) {
    ensure();
    dlg.querySelector('.dh__t').textContent = label || id; CUR_ID = id;
    dlg.classList.add('is-open'); document.body.classList.add('dh-open');
    var load = dlg.querySelector('.dh__load'); load.hidden = false; load.textContent = 'Ładowanie modelu…';
    if (!viewer) { load.textContent = 'Ta przeglądarka nie obsługuje widoku 3D.'; return; }
    viewer.az = -0.62; viewer.el = 1.0; viewer.zoom = 1; viewer.pan = [0, 0]; stopAnim();
    // fotorealizm – na razie lokal próbny (lista w PHOTO); zdjęcia 360° z Blendera: assets/img/3d-foto/<ID>/
    viewer.photo = PHOTO.indexOf(id) >= 0; viewer.night = 0; viewer.pano = null; viewer.panos = []; viewer.autoWalk = !!(opts && opts.walk) && viewer.photo; if (viewer.autoWalk) data = null;
    // „Spacer 360°” z podstrony lokalu: od razu wejście w spacer, gdy model i zdjęcia są gotowe
    var tryAuto = function () { if (!viewer.autoWalk || !data || !viewer.panos || viewer.panos.length < 4) return; viewer.autoWalk = false; var wb = dlg.querySelector('[data-cam="walk"]'); if (wb) wb.click(); };
    var nb = dlg.querySelector('[data-fx="night"]'); if (nb) nb.setAttribute('aria-pressed', 'false');
    if (viewer.photo) fetch(FOTO + encodeURIComponent(id) + '/punkty.json?v=1797286410').then(function (r) { return r.ok ? r.json() : []; }).then(function (pts) {
      // punkty tej samej nazwy leżące blisko siebie = jedno pomieszczenie („Pokój 1”, „Pokój 2”…)
      var grp = pts.map(function (p, i) { return i; }), root = function (i) { while (grp[i] !== i) i = grp[i]; return i; };
      pts.forEach(function (a, i) { pts.forEach(function (b, j) { if (j > i && a.n === b.n && (a.r != null ? a.r === b.r : Math.hypot(a.x - b.x, a.z - b.z) < 2.9)) grp[root(j)] = root(i); }); });   // r = numer pomieszczenia z renderu
      var base = function (n) { return /salon/i.test(n) ? 'Salon' : /komunikacja/i.test(n) ? 'Hol' : n; }, nr = {}, cntB = {};
      pts.forEach(function (p, i) { var r = root(i); if (!(r in nr)) { var b = base(p.n); cntB[b] = (cntB[b] || 0) + 1; nr[r] = cntB[b]; } });
      viewer.panos = pts.map(function (p, i) { var b = base(p.n), lab = b + (cntB[b] > 1 ? ' ' + nr[root(i)] : '');
        return { label: lab, src: FOTO + encodeURIComponent(id) + '/pano-' + i + '.jpg?v=1797286410', x: p.x, z: p.z }; });
      dlg.dispatchEvent(new Event('n75:photo')); tryAuto();
    }).catch(function () {});
    dlg.dispatchEvent(new Event('n75:photo'));
    fetch(BASE + encodeURIComponent(id) + '.json?v=1797286410').then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (d) {
      data = d; setLevels(); show(0); load.hidden = true; intro(); setTimeout(tryAuto, 50);
    }).catch(function () { load.textContent = 'Model 3D tego lokalu jest w przygotowaniu.'; });
    setTimeout(function () { var x = dlg.querySelector('.dh__x'); if (x) x.focus({ preventScroll: true }); }, 50);
  }
  var PHOTO = window.N75_360 || ['M4.10', 'M4.09', 'M4.08', 'M4.07', 'M4.06', 'M4.05', 'M4.04', 'M4.02', 'M4.01', 'M4.03'], FOTO = 'assets/img/3d-foto/', CUR_ID = null;
  function endWalkExt() { if (viewer) { viewer.walk = null; viewer.pano = null; } if (dlg) { dlg.classList.remove('is-walk'); var wb = dlg.querySelector('[data-cam="walk"]'); if (wb) wb.textContent = 'Spacer'; var wl2 = dlg.querySelector('.dh__win'); if (wl2) wl2.hidden = true; var hn = dlg.querySelector('.dh__hint'); if (hn && dlg.dataset.hint) hn.textContent = dlg.dataset.hint; } }
  function close() { if (!dlg) return; stopSpin(); stopAnim(); endWalkExt(); dlg.classList.remove('is-open'); document.body.classList.remove('dh-open'); }
  window.N75Doll = { has360: function (id) { return PHOTO.indexOf(id) >= 0; }, open: open, close: close, has: function (id) { return (window.N75_3D || []).indexOf(id) >= 0; }, _model: model, _Viewer: Viewer };
})();
