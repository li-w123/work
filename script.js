/* =========================================================
   信息安全专业主页 · 交互脚本
   Hero 动态背景支持四种风格（由 #hero 的 data-hero-style 决定）：
   particles — 粒子特效（青绿光点 + 鼠标漩涡，默认）
   matrix    — 代码雨 + 粒子网络（原始风格）
   radar     — 雷达态势扫描
   stream    — 加密数据流
   其余：滚动淡入 / 数字滚动 / 导航高亮 / 终端打字机
   无第三方依赖，可直接双击 index.html 打开
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Hero 粒子特效背景 ---------- */
  (function initHeroCanvas() {
    var hero = document.getElementById('hero');
    var canvas = document.getElementById('heroCanvas');
    if (!hero || !canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var styleName = hero.getAttribute('data-hero-style') || 'particles';
    if (styleName === 'fluid' || styleName === 'fluid2d') styleName = 'particles';

    var chars = '01';
    var w = 0, h = 0, dpr = 1;
    var scene = {};
    var raf = null, lastTs = 0;
    var pointer = { x: 0.5, y: 0.5 };

    function rand(min, max) { return min + Math.random() * (max - min); }

    /* ============ 风格 0：粒子特效（随鼠标漩涡 / 连线 / 辉光） ============ */
    var particles = {
      build: function () {
        var count = Math.min(300, Math.max(150, Math.floor(w * h / 5200)));
        scene.parts = [];
        for (var i = 0; i < count; i++) {
          var r = Math.random();
          scene.parts.push({
            x: rand(0, w), y: rand(0, h),
            vx: rand(-0.35, 0.35), vy: rand(-0.35, 0.35),
            r: rand(0.7, 2.1),
            kind: r > 0.86 ? 'green' : (r > 0.70 ? 'blue' : 'cyan'),
            ph: rand(0, Math.PI * 2),
            glyph: r > 0.95 ? chars[Math.floor(Math.random() * 2)] : null
          });
        }
        scene.t = 0;
      },
      draw: function (dt, animate) {
        // 半透明覆盖形成流动拖尾
        ctx.fillStyle = 'rgba(5, 11, 22, 0.24)';
        ctx.fillRect(0, 0, w, h);
        if (animate) scene.t += 0.008 * dt;
        var mx = pointer.x * w, my = pointer.y * h;

        // 鼠标处的青绿辉光
        var glow = ctx.createRadialGradient(mx, my, 0, mx, my, Math.min(w, h) * 0.36);
        glow.addColorStop(0, 'rgba(56,225,255,0.14)');
        glow.addColorStop(0.55, 'rgba(0,255,163,0.045)');
        glow.addColorStop(1, 'rgba(5,11,22,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        var parts = scene.parts;
        if (animate) {
          for (var i = 0; i < parts.length; i++) {
            var p = parts[i];
            p.vx += Math.sin(p.y * 0.006 + scene.t + p.ph) * 0.022 * dt;
            p.vy += Math.cos(p.x * 0.006 - scene.t + p.ph) * 0.022 * dt;
            var dx = mx - p.x, dy = my - p.y;
            var d = Math.sqrt(dx * dx + dy * dy) + 1;
            if (d < 260) {
              var f = 1 - d / 260;
              // 吸引 + 切向分量 => 鼠标处形成漩涡
              p.vx += (dx / d * 0.10 - dy / d * 0.14) * f * dt;
              p.vy += (dy / d * 0.10 + dx / d * 0.14) * f * dt;
            }
            p.vx *= 0.985; p.vy *= 0.985;
            p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.x < -20) p.x = w + 20; else if (p.x > w + 20) p.x = -20;
            if (p.y < -20) p.y = h + 20; else if (p.y > h + 20) p.y = -20;
          }
        }

        // 邻近粒子连线
        var maxD = 112, maxSq = maxD * maxD;
        ctx.lineWidth = 0.6;
        for (var a = 0; a < parts.length; a++) {
          var p1 = parts[a];
          for (var b = a + 1; b < parts.length; b++) {
            var p2 = parts[b];
            var ddx = p1.x - p2.x, ddy = p1.y - p2.y;
            var d2 = ddx * ddx + ddy * ddy;
            if (d2 < maxSq) {
              ctx.strokeStyle = 'rgba(56,225,255,' + (1 - Math.sqrt(d2) / maxD) * 0.16 + ')';
              ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
            }
          }
        }

        // 发光粒子
        ctx.font = '12px ui-monospace, SFMono-Regular, Consolas, monospace';
        ctx.textAlign = 'center';
        for (var n = 0; n < parts.length; n++) {
          var q = parts[n];
          var qdx = q.x - mx, qdy = q.y - my;
          var md = Math.sqrt(qdx * qdx + qdy * qdy);
          var near = Math.max(0, 1 - md / 260);
          var color = q.kind === 'green' ? '0,255,163' : (q.kind === 'blue' ? '90,140,255' : '56,225,255');
          ctx.fillStyle = 'rgba(' + color + ',' + (0.5 + near * 0.5) + ')';
          ctx.shadowColor = 'rgb(' + color + ')';
          ctx.shadowBlur = 7 + near * 15;
          if (q.glyph) {
            ctx.fillText(q.glyph, q.x, q.y + 4);
          } else {
            ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 + near * 0.9), 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.shadowBlur = 0;
      }
    };

    /* ============ 风格 A：代码雨 + 粒子网络 ============ */
    var matrix = {
      build: function () {
        var spacing = w < 700 ? 26 : 22;
        var columnCount = Math.max(1, Math.floor(w / spacing));
        scene.columns = [];
        for (var i = 0; i < columnCount; i++) {
          scene.columns.push({
            x: i * spacing + 6,
            y: rand(-h * 0.5, h * 0.9),
            speed: rand(0.45, 1.5),
            len: Math.floor(rand(7, 17)),
            glyphs: Array.from({ length: 24 }, function () {
              return chars[Math.floor(Math.random() * chars.length)];
            })
          });
        }
        var count = Math.min(64, Math.max(22, Math.floor(w / 19)));
        scene.particles = [];
        for (var j = 0; j < count; j++) {
          scene.particles.push({
            x: rand(0, w), y: rand(0, h),
            vx: rand(-0.26, 0.26), vy: rand(-0.26, 0.26),
            r: rand(0.8, 2.0), green: Math.random() > 0.84
          });
        }
      },
      draw: function (dt, animate) {
        ctx.clearRect(0, 0, w, h);
        ctx.textAlign = 'center';
        ctx.font = '14px ui-monospace, SFMono-Regular, Consolas, monospace';

        for (var i = 0; i < scene.columns.length; i++) {
          var col = scene.columns[i];
          for (var k = 0; k < col.len; k++) {
            var y = col.y - k * 20;
            if (y < -20 || y > h + 20) continue;
            var alpha = Math.pow(1 - k / col.len, 1.7) * 0.32;
            ctx.fillStyle = k === 0
              ? 'rgba(0, 255, 163, ' + Math.min(alpha + 0.42, 0.8) + ')'
              : 'rgba(56, 225, 255, ' + alpha + ')';
            var idx = (k + Math.floor(col.y / 20)) % col.glyphs.length;
            ctx.fillText(col.glyphs[(idx + col.glyphs.length) % col.glyphs.length], col.x, y);
          }
          if (animate) {
            col.y += col.speed * dt;
            if (col.y - col.len * 20 > h) { col.y = rand(-280, -20); col.speed = rand(0.45, 1.5); }
            if (Math.random() < 0.02) col.glyphs[Math.floor(Math.random() * col.glyphs.length)] =
              chars[Math.floor(Math.random() * chars.length)];
          }
        }

        if (animate) {
          for (var p = 0; p < scene.particles.length; p++) {
            var dot = scene.particles[p];
            dot.x += dot.vx * dt; dot.y += dot.vy * dt;
            if (dot.x < 0 || dot.x > w) dot.vx *= -1;
            if (dot.y < 0 || dot.y > h) dot.vy *= -1;
          }
        }

        var maxDist = 130, maxSq = maxDist * maxDist;
        ctx.lineWidth = 0.7;
        for (var a = 0; a < scene.particles.length; a++) {
          for (var b = a + 1; b < scene.particles.length; b++) {
            var p1 = scene.particles[a], p2 = scene.particles[b];
            var dx = p1.x - p2.x, dy = p1.y - p2.y, d2 = dx * dx + dy * dy;
            if (d2 < maxSq) {
              ctx.strokeStyle = 'rgba(56, 225, 255, ' + (1 - Math.sqrt(d2) / maxDist) * 0.2 + ')';
              ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
            }
          }
        }
        for (var n = 0; n < scene.particles.length; n++) {
          var node = scene.particles[n];
          ctx.beginPath(); ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
          ctx.fillStyle = node.green ? 'rgba(0,255,163,0.85)' : 'rgba(56,225,255,0.8)';
          ctx.shadowColor = node.green ? '#00ffa3' : '#38e1ff';
          ctx.shadowBlur = 10; ctx.fill();
        }
        ctx.shadowBlur = 0;
      }
    };

    /* ============ 风格 B：雷达态势扫描 ============ */
    var radar = {
      build: function () {
        var narrow = w < 700;
        scene.cx = narrow ? w * 0.5 : w * 0.70;
        scene.cy = narrow ? h * 0.72 : h * 0.5;
        scene.radius = Math.min(narrow ? w * 0.42 : Math.min(w * 0.30, h * 0.40), h * 0.42);
        scene.angle = -Math.PI / 2;
        scene.t = 0;
        scene.blips = [];
        for (var i = 0; i < 17; i++) {
          scene.blips.push({
            ang: rand(0, Math.PI * 2),
            dist: rand(0.12, 0.96),
            size: rand(1.5, 3.1),
            phase: rand(0, Math.PI * 2),
            threat: Math.random() > 0.84,
            ripple: 0
          });
        }
      },
      draw: function (dt, animate) {
        ctx.clearRect(0, 0, w, h);
        var cx = scene.cx, cy = scene.cy, r = scene.radius;

        var glow = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 1.15);
        glow.addColorStop(0, 'rgba(56,225,255,0.06)');
        glow.addColorStop(1, 'rgba(56,225,255,0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2); ctx.fill();

        ctx.lineWidth = 1;
        var rings = [0.25, 0.5, 0.75, 1];
        for (var ri = 0; ri < rings.length; ri++) {
          ctx.strokeStyle = ri === 3 ? 'rgba(56,225,255,0.28)' : 'rgba(56,225,255,0.12)';
          ctx.beginPath(); ctx.arc(cx, cy, r * rings[ri], 0, Math.PI * 2); ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(56,225,255,0.10)';
        ctx.beginPath();
        ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
        ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
        ctx.stroke();
        for (var deg = 0; deg < 360; deg += 15) {
          var rad = deg * Math.PI / 180;
          var inner = deg % 45 === 0 ? r * 0.93 : r * 0.97;
          ctx.strokeStyle = 'rgba(56,225,255,' + (deg % 45 === 0 ? 0.3 : 0.14) + ')';
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
          ctx.lineTo(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r);
          ctx.stroke();
        }

        var seg = 30, span = 0.9;
        for (var s = 0; s < seg; s++) {
          var a0 = scene.angle - span + span * (s / seg);
          var a1 = scene.angle - span + span * ((s + 1) / seg);
          ctx.fillStyle = 'rgba(56,225,255,' + (s / seg) * 0.17 + ')';
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath(); ctx.fill();
        }

        var ex = cx + Math.cos(scene.angle) * r, ey = cy + Math.sin(scene.angle) * r;
        var lineGrad = ctx.createLinearGradient(cx, cy, ex, ey);
        lineGrad.addColorStop(0, 'rgba(0,255,163,0)');
        lineGrad.addColorStop(1, 'rgba(0,255,163,0.9)');
        ctx.strokeStyle = lineGrad; ctx.lineWidth = 2;
        ctx.shadowColor = '#00ffa3'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.shadowBlur = 0;

        for (var i = 0; i < scene.blips.length; i++) {
          var bl = scene.blips[i];
          var bx = cx + Math.cos(bl.ang) * r * bl.dist;
          var by = cy + Math.sin(bl.ang) * r * bl.dist;
          var diff = Math.abs(((scene.angle - bl.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          var hit = diff < 0.2;
          var pulse = 0.45 + 0.35 * Math.sin(bl.phase + scene.t);
          var alpha = hit ? 1 : pulse * 0.55;
          var rgb = bl.threat ? '255,92,122' : (hit ? '0,255,163' : '56,225,255');
          ctx.fillStyle = 'rgba(' + rgb + ',' + alpha + ')';
          ctx.shadowColor = 'rgb(' + rgb + ')';
          ctx.shadowBlur = hit ? 16 : 7;
          ctx.beginPath(); ctx.arc(bx, by, bl.size + (hit ? 1.3 : 0), 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
          if (hit) bl.ripple = 1;
          if (bl.ripple > 0) {
            ctx.strokeStyle = 'rgba(' + rgb + ',' + bl.ripple * 0.5 + ')';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(bx, by, (1 - bl.ripple) * 18 + 3, 0, Math.PI * 2); ctx.stroke();
            if (animate) bl.ripple = Math.max(0, bl.ripple - 0.02 * dt);
          }
          if (animate) bl.phase += 0.03 * dt;
        }

        ctx.font = '10px ui-monospace, SFMono-Regular, Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(56,225,255,0.38)';
        ctx.fillText('SECTOR SCAN // ACTIVE', cx - r * 0.95, cy - r * 0.94);
        ctx.fillText('NODES: ' + scene.blips.length + '  |  THREATS: ' +
          scene.blips.filter(function (b) { return b.threat; }).length, cx + r * 0.3, cy + r * 0.94);

        if (animate) { scene.angle += 0.014 * dt; scene.t += dt; }
      }
    };

    /* ============ 风格 C：加密数据流 ============ */
    var stream = {
      build: function () {
        scene.lanes = [];
        var laneCount = w < 700 ? 10 : 16;
        for (var i = 0; i < laneCount; i++) {
          var len = Math.floor(rand(14, 30));
          var arr = [];
          for (var j = 0; j < len; j++) arr.push(chars[Math.floor(Math.random() * chars.length)]);
          scene.lanes.push({
            y: rand(h * 0.06, h * 0.94),
            speed: rand(0.7, 2.2),
            head: rand(0, w + 300),
            len: len,
            arr: arr,
            size: rand(11, 15),
            green: Math.random() > 0.78,
            alpha: rand(0.22, 0.52)
          });
        }
        scene.particles = [];
        var pc = Math.min(44, Math.max(18, Math.floor(w / 24)));
        for (var k = 0; k < pc; k++) {
          scene.particles.push({
            x: rand(0, w), y: rand(0, h),
            vx: rand(-0.18, 0.18), vy: rand(-0.18, 0.18),
            r: rand(0.7, 1.8), green: Math.random() > 0.8
          });
        }
      },
      draw: function (dt, animate) {
        ctx.clearRect(0, 0, w, h);

        var horizon = h * 0.58;
        for (var i = -10; i <= 10; i++) {
          ctx.strokeStyle = 'rgba(56,225,255,0.07)'; ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(w / 2 + i * 20, horizon);
          ctx.lineTo(w / 2 + i * 165, h);
          ctx.stroke();
        }
        for (var k = 1; k <= 8; k++) {
          var t = k / 8, y = horizon + (h - horizon) * t * t;
          ctx.strokeStyle = 'rgba(56,225,255,' + (0.03 + t * 0.08) + ')';
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }

        ctx.textAlign = 'left';
        for (var li = 0; li < scene.lanes.length; li++) {
          var lane = scene.lanes[li];
          var step = lane.size * 0.86;
          ctx.font = lane.size + 'px ui-monospace, SFMono-Regular, Consolas, monospace';
          for (var c = 0; c < lane.len; c++) {
            var x = lane.head - c * step;
            if (x < -step || x > w + step) continue;
            var fade = (1 - c / lane.len) * lane.alpha;
            ctx.fillStyle = lane.green
              ? 'rgba(0,255,163,' + fade + ')'
              : 'rgba(56,225,255,' + fade + ')';
            ctx.fillText(lane.arr[c], x, lane.y);
          }
          if (lane.head > 0 && lane.head < w) {
            ctx.fillStyle = lane.green ? 'rgba(0,255,163,0.9)' : 'rgba(56,225,255,0.9)';
            ctx.shadowColor = lane.green ? '#00ffa3' : '#38e1ff';
            ctx.shadowBlur = 12;
            ctx.fillRect(lane.head - 1, lane.y - lane.size, 2, lane.size * 0.95);
            ctx.shadowBlur = 0;
          }
          if (animate) {
            lane.head -= lane.speed * dt;
            if (lane.head < -lane.len * step) lane.head = w + rand(0, 240);
            if (Math.random() < 0.03) lane.arr[Math.floor(Math.random() * lane.len)] =
              chars[Math.floor(Math.random() * chars.length)];
          }
        }

        for (var pi = 0; pi < scene.particles.length; pi++) {
          var pt = scene.particles[pi];
          if (animate) {
            pt.x += pt.vx * dt; pt.y += pt.vy * dt;
            if (pt.x < 0 || pt.x > w) pt.vx *= -1;
            if (pt.y < 0 || pt.y > h) pt.vy *= -1;
          }
          ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fillStyle = pt.green ? 'rgba(0,255,163,0.7)' : 'rgba(56,225,255,0.65)';
          ctx.shadowColor = pt.green ? '#00ffa3' : '#38e1ff';
          ctx.shadowBlur = 8; ctx.fill();
        }
        ctx.shadowBlur = 0;
      }
    };

    var renderers = { matrix: matrix, radar: radar, stream: stream, particles: particles };
    var active = renderers[styleName] || particles;

    function resize() {
      var rect = hero.getBoundingClientRect();
      w = Math.max(rect.width, 1);
      h = Math.max(rect.height, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      active.build();
      active.draw(0, false);
    }

    function loop(ts) {
      if (!lastTs) lastTs = ts;
      var dt = Math.min((ts - lastTs) / 16.67, 3);
      lastTs = ts;
      active.draw(dt, true);
      raf = requestAnimationFrame(loop);
    }

    function start() {
      if (reduceMotion || raf !== null) return;
      lastTs = 0;
      raf = requestAnimationFrame(loop);
    }

    function stop() {
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
    }

    hero.addEventListener('mousemove', function (e) {
      var rect = hero.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / rect.width;
      pointer.y = (e.clientY - rect.top) / rect.height;
    }, { passive: true });
    hero.addEventListener('touchmove', function (e) {
      if (!e.touches.length) return;
      var rect = hero.getBoundingClientRect();
      pointer.x = (e.touches[0].clientX - rect.left) / rect.width;
      pointer.y = (e.touches[0].clientY - rect.top) / rect.height;
    }, { passive: true });
    hero.addEventListener('mouseleave', function () { pointer.x = 0.5; pointer.y = 0.5; });

    resize();
    start();

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 160);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
  })();

  /* ---------- 1a. 首屏 3D 线框图形（多面体，随鼠标视差） ---------- */
  (function initHeroShapes() {
    var hero = document.getElementById('hero');
    var canvas = document.getElementById('heroShapes');
    if (!hero || !canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var w = 0, h = 0, dpr = 1;
    var raf = null, last = 0;
    var px = 0, py = 0, tx = 0, ty = 0; // 鼠标：平滑值 / 目标值 (-1..1)

    function poly(v, e) { return { v: v, e: e }; }

    function cubeGeo() {
      var v = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
      var e = [];
      for (var i = 0; i < 8; i++) for (var j = i + 1; j < 8; j++) {
        var d = 0;
        for (var k = 0; k < 3; k++) if (v[i][k] !== v[j][k]) d++;
        if (d === 1) e.push([i, j]);
      }
      return poly(v, e);
    }

    function octaGeo() {
      var v = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
      var e = [];
      for (var i = 0; i < 6; i++) for (var j = i + 1; j < 6; j++) {
        if (Math.abs(i - j) !== 1) e.push([i, j]);
      }
      return poly(v, e);
    }

    function icosaGeo() {
      var p = (1 + Math.sqrt(5)) / 2;
      var v = [
        [-1,p,0],[1,p,0],[-1,-p,0],[1,-p,0],
        [0,-1,p],[0,1,p],[0,-1,-p],[0,1,-p],
        [p,0,-1],[p,0,1],[-p,0,-1],[-p,0,1]
      ];
      var e = [];
      for (var i = 0; i < 12; i++) for (var j = i + 1; j < 12; j++) {
        var dx = v[i][0]-v[j][0], dy = v[i][1]-v[j][1], dz = v[i][2]-v[j][2];
        if (Math.abs(dx*dx + dy*dy + dz*dz - 4) < 0.01) e.push([i, j]);
      }
      return poly(v, e);
    }

    var cube = cubeGeo(), octa = octaGeo(), ico = icosaGeo();
    var objects = [
      { geo: ico,  fx: 0.79, fy: 0.37, size: 128, depth: 1.0, rx: 0.12,  ry: 0.22,  rz: 0.05, phase: 0.3, color: '56,225,255', alpha: 0.55, lw: 1.1 },
      { geo: cube, fx: 0.53, fy: 0.74, size: 72,  depth: 0.6, rx: 0.18,  ry: -0.26, rz: 0.08, phase: 1.2, color: '0,255,163',  alpha: 0.5,  lw: 1 },
      { geo: octa, fx: 0.90, fy: 0.62, size: 60,  depth: 1.4, rx: -0.2,  ry: 0.3,   rz: 0.1,  phase: 2.1, color: '56,225,255', alpha: 0.45, lw: 1 },
      { geo: ico,  fx: 0.30, fy: 0.24, size: 46,  depth: 0.4, rx: 0.1,   ry: 0.16,  rz: 0,    phase: 2.6, color: '0,255,163',  alpha: 0.26, lw: 0.9 },
      { geo: cube, fx: 0.44, fy: 0.82, size: 40,  depth: 0.3, rx: 0.14,  ry: 0.2,   rz: 0,    phase: 1.7, color: '56,225,255', alpha: 0.3,  lw: 0.9 },
      { geo: octa, fx: 0.90, fy: 0.24, size: 34,  depth: 1.1, rx: 0.2,   ry: 0.24,  rz: 0,    phase: 3.0, color: '0,255,163',  alpha: 0.3,  lw: 0.9 }
    ];

    function rotate(p, ax, ay, az) {
      var x = p[0], y = p[1], z = p[2], c, s, t;
      if (ax) { c = Math.cos(ax); s = Math.sin(ax); t = y*c - z*s; z = y*s + z*c; y = t; }
      if (ay) { c = Math.cos(ay); s = Math.sin(ay); t = x*c + z*s; z = -x*s + z*c; x = t; }
      if (az) { c = Math.cos(az); s = Math.sin(az); t = x*c - y*s; y = x*s + y*c; x = t; }
      return [x, y, z];
    }

    function project(p, cx, cy, scale) {
      var cam = 6, zz = p[2] + cam;
      if (zz < 0.5) zz = 0.5;
      var k = cam / zz;
      return [cx + p[0] * scale * k, cy - p[1] * scale * k];
    }

    function drawShape(o, t) {
      var scale = o.size * Math.min(w, h) / 900 * (1 + Math.sin(t * 0.8 + o.phase) * 0.04);
      var ax = o.rx * t + o.phase + py * 0.35 * o.depth;
      var ay = o.ry * t + o.phase * 0.5 + px * 0.5 * o.depth;
      var az = o.rz * t + Math.sin(t * 0.4 + o.phase) * 0.08;
      var cx = o.fx * w + px * 28 * o.depth;
      var cy = o.fy * h + py * 22 * o.depth;

      var pts = [];
      for (var i = 0; i < o.geo.v.length; i++) {
        pts.push(project(rotate(o.geo.v[i], ax, ay, az), cx, cy, scale));
      }
      ctx.strokeStyle = 'rgba(' + o.color + ',' + o.alpha + ')';
      ctx.lineWidth = o.lw;
      ctx.shadowColor = 'rgb(' + o.color + ')';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (var j = 0; j < o.geo.e.length; j++) {
        var a = pts[o.geo.e[j][0]], b = pts[o.geo.e[j][1]];
        ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(' + o.color + ',' + Math.min(o.alpha + 0.25, 0.9) + ')';
      var step = o.geo.v.length > 10 ? 3 : 1;
      for (var m = 0; m < pts.length; m += step) {
        ctx.beginPath(); ctx.arc(pts[m][0], pts[m][1], 1.4, 0, Math.PI * 2); ctx.fill();
      }
    }

    function resize() {
      var rect = hero.getBoundingClientRect();
      w = Math.max(rect.width, 1); h = Math.max(rect.height, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function frame(ts) {
      if (!last) last = ts;
      var dt = Math.min((ts - last) / 16.67, 3); last = ts;
      var t = ts / 1000;
      px += (tx - px) * 0.06 * dt; py += (ty - py) * 0.06 * dt;
      ctx.clearRect(0, 0, w, h);
      var max = w < 700 ? 4 : objects.length;
      for (var i = 0; i < max; i++) drawShape(objects[i], t);
      raf = requestAnimationFrame(frame);
    }

    function start() { if (reduceMotion || raf !== null) return; last = 0; raf = requestAnimationFrame(frame); }
    function stop() { if (raf !== null) { cancelAnimationFrame(raf); raf = null; } }

    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }, { passive: true });
    hero.addEventListener('mouseleave', function () { tx = 0; ty = 0; });
    hero.addEventListener('touchmove', function (e) {
      if (!e.touches.length) return;
      var r = hero.getBoundingClientRect();
      tx = ((e.touches[0].clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.touches[0].clientY - r.top) / r.height - 0.5) * 2;
    }, { passive: true });

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 160);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    resize();
    start();
  })();

  /* ---------- 2. 终端打字机 ---------- */
  (function initTypewriter() {
    var el = document.getElementById('typeText');
    if (!el) return;
    var phrases = [
      'whoami → security researcher',
      'cat research_interests.md',
      'encrypting knowledge ... done',
      'status: all systems protected'
    ];
    var phraseIndex = 0, charIndex = 0, deleting = false;
    if (reduceMotion) { el.textContent = phrases[0]; return; }

    function tick() {
      var text = phrases[phraseIndex];
      if (!deleting) {
        charIndex++;
        el.textContent = text.slice(0, charIndex);
        if (charIndex >= text.length) { deleting = true; setTimeout(tick, 1700); return; }
        setTimeout(tick, 65);
      } else {
        charIndex--;
        el.textContent = text.slice(0, charIndex);
        if (charIndex <= 0) {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % phrases.length;
          setTimeout(tick, 400);
          return;
        }
        setTimeout(tick, 32);
      }
    }
    setTimeout(tick, 900);
  })();

  /* ---------- 3. 滚动淡入 ---------- */
  (function initReveal() {
    var elements = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      elements.forEach(function (el) { el.classList.add('show'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('show'); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    elements.forEach(function (el) { observer.observe(el); });
  })();

  /* ---------- 4. 数字滚动 ---------- */
  (function initCounters() {
    var numbers = document.querySelectorAll('.stat-number');
    function finish(el) {
      el.textContent = (el.getAttribute('data-target') || '0') + (el.getAttribute('data-suffix') || '');
    }
    function animate(el) {
      var target = parseInt(el.getAttribute('data-target'), 10) || 0;
      var suffix = el.getAttribute('data-suffix') || '';
      if (reduceMotion) { finish(el); return; }
      var duration = 1400, start = null;
      function step(ts) {
        if (!start) start = ts;
        var progress = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (progress < 1) requestAnimationFrame(step); else finish(el);
      }
      requestAnimationFrame(step);
    }
    if (!('IntersectionObserver' in window)) { numbers.forEach(finish); return; }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { animate(entry.target); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.4 });
    numbers.forEach(function (el) { observer.observe(el); });
  })();

  /* ---------- 5. 导航高亮 ---------- */
  (function initNavSpy() {
    var links = document.querySelectorAll('.nav-links a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var sections = document.querySelectorAll('main section[id]');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-38% 0px -55% 0px', threshold: 0 });
    sections.forEach(function (section) { observer.observe(section); });
  })();
});
