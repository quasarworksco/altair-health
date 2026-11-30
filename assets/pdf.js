/* Altair Health · generador de PDF (prototipo y aplicación).
   Los documentos reales se generan desde el contenido congelado al emitirlos. Aquí se arma un PDF real,
   tamaño carta, con membrete, paginación, folio y la marca «Documento de demostración». */
(function () {
  'use strict';
  var W = 612, H = 792, M = 56;

  var WIN = { '€': 128, '‚': 130, '„': 132, '…': 133, '•': 149, '–': 150, '—': 151, '‘': 145, '’': 146, '“': 147, '”': 148, '™': 153 };
  function enc(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i], c = s.charCodeAt(i);
      if (ch === '(' || ch === ')' || ch === '\\') { out += '\\' + ch; continue; }
      if (c >= 32 && c < 127) { out += ch; continue; }
      var code = WIN[ch] || (c >= 160 && c <= 255 ? c : (ch === '→' ? null : 63));
      if (code === null) { out += '->'; continue; }
      out += '\\' + code.toString(8).padStart(3, '0');
    }
    return out;
  }
  /* Ancho aproximado de Helvetica (em/1000) */
  var ANCHO = { ' ': 278, i: 222, l: 222, j: 222, t: 278, f: 278, r: 333, I: 278, '.': 278, ',': 278, ':': 278, ';': 278, '(': 333, ')': 333, '-': 333, '/': 278, m: 833, w: 722, M: 833, W: 944 };
  function ancho(s, tam, neg) {
    var a = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      var w = ANCHO[ch] || (ch >= 'A' && ch <= 'Z' ? 667 : ch >= '0' && ch <= '9' ? 556 : 540);
      a += w;
    }
    return a * tam / 1000 * (neg ? 1.06 : 1);
  }
  function partir(texto, tam, max, neg) {
    var out = [];
    String(texto).split('\n').forEach(function (par) {
      var pal = par.split(/\s+/), lin = '';
      pal.forEach(function (p) {
        var prueba = lin ? lin + ' ' + p : p;
        if (ancho(prueba, tam, neg) > max && lin) { out.push(lin); lin = p; }
        else lin = prueba;
      });
      out.push(lin);
    });
    return out;
  }

  /* bloques: [{t:'texto', tam:11, neg:false, color:[r,g,b], antes:4, sangria:0}] o {regla:true} */
  /* Imagen JPEG desde «data:image/jpeg;base64,…» como cadena binaria */
  function jpeg(dataUrl) { var b = String(dataUrl || '').split(',')[1]; return b ? atob(b) : ''; }
  function crear(doc) {
    var paginas = [], ops = [], y = 0, IMG = {};
    (doc.imagenes || []).forEach(function (im) { var bin = jpeg(im.datos); if (bin && im.w && im.h) IMG[im.nombre] = { bin: bin, w: im.w, h: im.h }; });
    function cabecera() {
      ops = [];
      ops.push('0.04 0.17 0.29 rg');
      ops.push('BT /F2 13 Tf ' + M + ' ' + (H - M) + ' Td (' + enc(doc.membrete.nombre) + ') Tj ET');
      ops.push('0.29 0.36 0.43 rg');
      var yy = H - M - 15;
      (doc.membrete.lineas || []).forEach(function (l) { ops.push('BT /F1 9 Tf ' + M + ' ' + yy + ' Td (' + enc(l) + ') Tj ET'); yy -= 12; });
      /* Marca superior derecha: el prototipo la usa para «demostración»; los documentos reales no la llevan */
      var marca = doc.marca === undefined ? 'DOCUMENTO DE DEMOSTRACION - DATOS FICTICIOS' : doc.marca;
      if (marca) { ops.push('0.66 0.25 0.23 rg'); ops.push('BT /F2 8 Tf ' + (W - M - ancho(marca, 8, true)) + ' ' + (H - M) + ' Td (' + enc(marca) + ') Tj ET'); }
      ops.push('0.76 0.8 0.84 RG 0.8 w ' + M + ' ' + (yy - 4) + ' m ' + (W - M) + ' ' + (yy - 4) + ' l S');
      y = yy - 26;
    }
    function nueva() { if (ops.length) paginas.push(ops); cabecera(); }
    nueva();
    doc.bloques.forEach(function (b) {
      if (b.regla) {
        if (y < M + 60) nueva();
        y -= 6; ops.push('0.84 0.87 0.9 RG 0.6 w ' + M + ' ' + y + ' m ' + (W - M) + ' ' + y + ' l S'); y -= 12; return;
      }
      if (b.firma) {
        /* Firma y sello cargados (JPEG) sobre la línea de firma, si el médico los autorizó */
        var imgs = (b.imagenes || []).filter(function (n) { return IMG[n]; }), alto = imgs.length ? 70 : 0;
        if (y < M + 110 + alto) nueva();
        y -= 54 + alto;
        var x = W - M - 200;
        imgs.forEach(function (n) { var im = IMG[n], h = Math.min(64, 96 * im.h / im.w), w = h * im.w / im.h; ops.push('q ' + w.toFixed(1) + ' 0 0 ' + h.toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y + 4).toFixed(1) + ' cm /' + n + ' Do Q'); x += w + 12; });
        ops.push('0.3 0.36 0.42 RG 0.8 w ' + (W - M - 200) + ' ' + y + ' m ' + (W - M) + ' ' + y + ' l S');
        ops.push('0.29 0.36 0.43 rg BT /F1 9 Tf ' + (W - M - 200) + ' ' + (y - 13) + ' Td (' + enc(b.firma) + ') Tj ET');
        if (b.sub) ops.push('BT /F1 8 Tf ' + (W - M - 200) + ' ' + (y - 25) + ' Td (' + enc(b.sub) + ') Tj ET');
        y -= 36; return;
      }
      var tam = b.tam || 10.5, inter = tam * 1.42, sang = b.sangria || 0;
      y -= (b.antes || 0);
      partir(b.t, tam, W - 2 * M - sang, b.neg).forEach(function (l) {
        if (y < M + 30) nueva();
        var col = b.color || [0.07, 0.13, 0.2];
        ops.push(col.join(' ') + ' rg BT /' + (b.neg ? 'F2' : 'F1') + ' ' + tam + ' Tf ' + (M + sang) + ' ' + y + ' Td (' + enc(l) + ') Tj ET');
        y -= inter;
      });
    });
    paginas.push(ops);

    var total = paginas.length;
    paginas = paginas.map(function (o, i) {
      var pie = (doc.folio ? 'Folio ' + doc.folio + '   ·   ' : '') + doc.fecha + '   ·   Página ' + (i + 1) + ' de ' + total;
      o.push('0.4 0.47 0.54 rg BT /F1 8 Tf ' + M + ' ' + (M - 20) + ' Td (' + enc(pie) + ') Tj ET');
      var marcaPie = doc.pie === undefined ? 'Altair Health - prototipo' : doc.pie;
      o.push('BT /F1 8 Tf ' + (W - M - ancho(marcaPie, 8)) + ' ' + (M - 20) + ' Td (' + enc(marcaPie) + ') Tj ET');
      return o.join('\n');
    });

    var objs = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    var kids = [], nombres = Object.keys(IMG), base = 5 + total * 2;
    var xobj = nombres.length ? ' /XObject << ' + nombres.map(function (n, j) { return '/' + n + ' ' + (base + j) + ' 0 R'; }).join(' ') + ' >>' : '';
    paginas.forEach(function (contenido, i) {
      var pn = 5 + i * 2, cn = pn + 1;
      kids.push(pn + ' 0 R');
      objs[pn] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>' + xobj + ' >> /Contents ' + cn + ' 0 R >>';
      objs[cn] = '<< /Length ' + contenido.length + ' >>\nstream\n' + contenido + '\nendstream';
    });
    nombres.forEach(function (n, j) { var im = IMG[n]; objs[base + j] = '<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.bin.length + ' >>\nstream\n' + im.bin + '\nendstream'; });
    objs[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + total + ' >>';
    var info = objs.length;
    objs[info] = '<< /Title (' + enc(doc.titulo) + ') /Producer (' + (doc.pie === undefined ? 'Altair Health prototipo' : 'Altair Health') + ') >>';

    var pdf = '%PDF-1.4\n', offs = [];
    for (var n = 1; n < objs.length; n++) { offs[n] = pdf.length; pdf += n + ' 0 obj\n' + objs[n] + '\nendobj\n'; }
    var xref = pdf.length;
    pdf += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
    for (n = 1; n < objs.length; n++) pdf += String(offs[n]).padStart(10, '0') + ' 00000 n \n';
    pdf += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF';

    var bytes = new Uint8Array(pdf.length);
    for (var k = 0; k < pdf.length; k++) bytes[k] = pdf.charCodeAt(k) & 255;
    return new Blob([bytes], { type: 'application/pdf' });
  }

  function descargar(doc, nombre) {
    var blob = crear(doc), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  window.AltairPDF = { crear: crear, descargar: descargar };
})();
