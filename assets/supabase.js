/* Altair Health · conexión con Supabase (proyecto dgp-linkshop, tablas altair_*).
   La clave publicable es pública por diseño: solo permite llamar a las funciones públicas
   (directorio, página, turnos libres, reservar y gestionar una cita). Las tablas clínicas
   tienen RLS y no se leen con esta clave. */
(function () {
  var URL = 'https://oubyfnzvtbfhduiynqia.supabase.co';
  var CLAVE = 'sb_publishable_uEdzJpKC1p55rT4MkWlPwQ_d5R8J5E1';
  function rpc(nombre, args) {
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var t = ctl && setTimeout(function () { ctl.abort(); }, 9000);
    return fetch(URL + '/rest/v1/rpc/' + nombre, {
      method: 'POST', signal: ctl && ctl.signal,
      headers: { apikey: CLAVE, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(args || {})
    }).then(function (r) { if (t) clearTimeout(t); if (!r.ok) throw new Error('Supabase ' + r.status); return r.json(); });
  }
  window.AltairNube = {
    activo: true,
    rpc: rpc,
    directorio: function () { return rpc('altair_directorio'); },
    pagina: function (slug) { return rpc('altair_pagina_publica', { p_slug: slug }); },
    disponibilidad: function (slug, servicio, desde, dias) { return rpc('altair_disponibilidad', { p_slug: slug, p_servicio: servicio, p_desde: desde || null, p_dias: dias || 14 }); },
    reservar: function (d) { return rpc('altair_reservar', { p_slug: d.slug, p_servicio: d.servicio, p_fecha: d.fecha, p_hora: d.hora, p_nombre: d.nombre, p_contacto: d.contacto, p_clave: d.clave }); },
    cita: function (token) { return rpc('altair_cita', { p_token: token }); },
    cancelar: function (token) { return rpc('altair_cancelar', { p_token: token }); },
    reprogramar: function (token, fecha, hora) { return rpc('altair_reprogramar', { p_token: token, p_fecha: fecha, p_hora: hora }); }
  };
})();
