require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;
const app = express();

app.use(express.urlencoded({ extended: true }));

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'anhatnlk',
    api_key: process.env.CLOUDINARY_API_KEY || '397762516222352',
    api_secret: process.env.CLOUDINARY_API_SECRET || 'YfzQdzlrgftBUJux7dBdnrHuSbw'
});

const upload = multer({ storage: multer.memoryStorage() });

function subirACloudinary(file) {
    return new Promise((resolve, reject) => {
        if (!file) return resolve(null);

        const stream = cloudinary.uploader.upload_stream(
            { folder: 'fundacion-tio-perro' },
            (error, result) => {
                if (error) return reject(error);
                resolve(result.secure_url);
            }
        );

        stream.end(file.buffer);
    });
}

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ Conectado a MongoDB Atlas'))
  .catch(err => console.error('❌ Error:', err));

function generarCodigoReferencia(fechaObj = new Date()) {
    const f = fechaObj && !isNaN(fechaObj.getTime()) ? fechaObj : new Date();
    const yyyy = f.getFullYear();
    const mm = String(f.getMonth() + 1).padStart(2, '0');
    const dd = String(f.getDate()).padStart(2, '0');
    const sufijo = crypto.randomBytes(2).toString('hex').toUpperCase();
    return `TP-${yyyy}${mm}${dd}-${sufijo}`;
}

// --- 1. ESQUEMA ---
const Mascota = mongoose.model('Mascota', new mongoose.Schema({
    codigoRef: { type: String, unique: true, sparse: true },
    nombre: String,
    raza: String,
    edad: Number,
    foto: String,
    pais: { type: String, default: 'Colombia' },
    ciudad: String,
    barrio: String,
    contacto: String,
    dueno: String,
    fechaIngreso: { type: Date, default: Date.now }
}, { timestamps: true }));

function esEntornoLocal(req) {
    const host = (req.hostname || '').toLowerCase();
    return host === 'localhost' || host === '127.0.0.1';
}

function autorizarAdminLocal(req) {
    const claveConfigurada = process.env.ADMIN_KEY;
    if (!esEntornoLocal(req) || !claveConfigurada) return false;
    const claveRecibida = req.body?.adminKey || req.headers['x-admin-key'];
    return claveRecibida === claveConfigurada;
}

function obtenerFechaReferencia(mascota) {
    if (mascota.fechaIngreso) return new Date(mascota.fechaIngreso);
    if (mascota.createdAt) return new Date(mascota.createdAt);
    return null;
}

function formatoInputFecha(fechaObj) {
    if (!fechaObj || isNaN(fechaObj.getTime())) {
        fechaObj = new Date();
    }
    const yyyy = fechaObj.getFullYear();
    const mm = String(fechaObj.getMonth() + 1).padStart(2, '0');
    const dd = String(fechaObj.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function resolverUrlFoto(foto) {
    if (!foto) return 'https://via.placeholder.com/300x200';
    if (foto.startsWith('http')) return foto;
    return `/uploads/${foto}`;
}

function optimizarUrlCloudinary(url, width = 600, height = 400) {
    if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
        return url;
    }
    return url.replace('/upload/', `/upload/c_fill,g_auto,w_${width},h_${height}/`);
}

// --- VISTA PRINCIPAL ---
app.get('/', async (req, res) => {
    const mascotas = await Mascota.find();
    const esAdmin = esEntornoLocal(req);
    const idEditar = esAdmin ? req.query.edit : null;
    let m = idEditar ? await Mascota.findById(idEditar) : null;
    const fechaFormDefault = formatoInputFecha(m ? obtenerFechaReferencia(m) : new Date());
    const adminKeyActual = esAdmin ? (process.env.ADMIN_KEY || '') : '';

    const botonExportarHtml = esAdmin
        ? `<a href="/exportar-excel" style="background: #1e8449; color: white; padding: 12px 16px; border-radius: 8px; text-decoration: none; font-weight: bold; white-space: nowrap;">📥 Descargar Excel (CSV)</a>`
        : '';

    const campoAdminFormulario = (m && esAdmin)
        ? `<input type="hidden" name="adminKey" value="${adminKeyActual}">`
        : '';

    let html = `
    <body style="font-family: 'Segoe UI', sans-serif; background: #f0f2f5; padding: 40px;">
    <div style="max-width: 1000px; margin: auto;">

        <section style="background: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); margin-bottom: 30px; text-align: center; border-left: 8px solid #1a73e8;">
            <h2 style="color: #1a73e8; margin-top: 0;">🐾 ¿Quién es Fundación Tío Perro?</h2>
            <p style="font-size: 1.1em; color: #444; line-height: 1.6;">
                Somos una iniciativa social y puente digital nacido de la empatía. En <strong>Fundación Tío Perro</strong>, promovemos la adopción responsable y el bienestar de <strong>perros y gatos</strong> que buscan un hogar seguro con familias comprometidas.
            </p>
            <div style="display: flex; justify-content: space-around; flex-wrap: wrap; gap: 20px; margin-top: 20px; text-align: left;">
                <div style="flex: 1; min-width: 200px;">
                    <h4 style="color: #2c3e50; margin-bottom: 5px;">Misión</h4>
                    <p style="font-size: 0.9em; margin: 0;">Impulsar la adopción responsable y el cuidado digno de perros y gatos mediante una gestión clara, solidaria y transparente.</p>
                </div>
                <div style="flex: 1; min-width: 200px;">
                    <h4 style="color: #2c3e50; margin-bottom: 5px;">Visión</h4>
                    <p style="font-size: 0.9em; margin: 0;">Consolidarnos en 2028 como una red comunitaria referente en bienestar canino y felino, reduciendo el abandono con apoyo ciudadano.</p>
                </div>
                <div style="flex: 1; min-width: 200px;">
                    <h4 style="color: #2c3e50; margin-bottom: 5px;">Valores</h4>
                    <p style="font-size: 0.9em; margin: 0;">Empatía, Transparencia, Compromiso, Respeto Animal y Comunidad.</p>
                </div>
            </div>
            <div style="margin-top: 20px; padding-top: 15px; border-top: 1px solid #e0e6ed; display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: 12px; font-size: 0.92em; color: #2c3e50;">
                <span>📞 <b>Soporte y Administración:</b></span>
                <a href="https://wa.me/573017969347?text=Hola%20Fundaci%C3%B3n%20T%C3%ADo%20Perro,%20necesito%20ayuda%20con%20un%20registro%20(C%C3%B3digo%20TP-...)" target="_blank" style="background: #25D366; color: white; padding: 6px 12px; border-radius: 6px; text-decoration: none; font-weight: bold;">💬 +57 301 796 9347</a>
                <a href="mailto:leonardobq0174@gmail.com?subject=Soporte%20Fundaci%C3%B3n%20T%C3%ADo%20Perro" style="background: #1a73e8; color: white; padding: 6px 12px; border-radius: 6px; text-decoration: none; font-weight: bold;">✉️ leonardobq0174@gmail.com</a>
                <span style="color: #666; font-size: 0.88em; width: 100%; margin-top: 4px;">Si cometiste un error en un registro o necesitas darlo de baja, escríbenos indicando el código <b>TP-...</b> de la publicación.</span>
            </div>
        </section>

        <h1 style="text-align: center; color: #1a73e8;">🐶🐱 Fundación Tío Perro — Adopción Canina y Felina</h1>
        
        <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); margin-bottom: 20px;">
          <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center;">
            <input type="text" id="buscador" onkeyup="filtrarMascotas()" placeholder="🔍 Buscar por código (TP-...), nombre, raza, ciudad o mes..." style="flex: 1; min-width: 240px; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 16px; outline: none;">
            ${botonExportarHtml}
          </div>
          <p style="margin: 10px 0 0 5px; color: #888; font-size: 0.9em;">Registros visibles: <span id="contador">${mascotas.length}</span></p>
        </div>

        <form action="${m ? '/actualizar' : '/agregar'}" method="POST" enctype="multipart/form-data" style="background: white; padding: 25px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); margin-bottom: 30px;">
          <h3 style="margin-top:0;">${m ? '📝 Editar Registro de Adopción' : '➕ Registrar Perro o Gato en Adopción'}</h3>
          <input type="hidden" name="id" value="${m ? m._id : ''}">
          ${campoAdminFormulario}
          
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <input type="text" name="nombre" placeholder="Nombre del perro o gato" value="${m ? m.nombre : ''}" required style="padding: 10px;">
            <input type="text" name="raza" placeholder="Especie / Raza (Ej: Criollo, Gato doméstico, Mestizo)" value="${m ? m.raza : ''}" required style="padding: 10px;">
            <input type="number" name="edad" placeholder="Edad (años)" value="${m ? m.edad : ''}" required style="padding: 10px;">
            <input type="text" name="dueno" placeholder="Responsable o contacto de la fundación" value="${m ? m.dueno : ''}" required style="padding: 10px;">
            <input type="text" name="contacto" placeholder="WhatsApp de contacto (Ej: 57301...)" value="${m ? m.contacto : ''}" required style="padding: 10px;">
            <input type="text" name="barrio" placeholder="Barrio / Sector" value="${m ? m.barrio : ''}" required style="padding: 10px;">
            <input type="text" name="ciudad" placeholder="Ciudad" value="${m ? m.ciudad : ''}" required style="padding: 10px;">
            <input type="text" name="pais" placeholder="País" value="${m ? m.pais : 'Colombia'}" required style="padding: 10px;">
            <div style="grid-column: 1 / -1; display: flex; flex-direction: column; gap: 4px;">
              <label for="fechaIngreso" style="font-size: 0.85em; color: #555; font-weight: bold;">📅 Fecha de ingreso a la fundación:</label>
              <input type="date" id="fechaIngreso" name="fechaIngreso" value="${fechaFormDefault}" required style="padding: 10px;">
            </div>
          </div>
          
          <p style="margin: 15px 0 5px 0; color: #666;">Fotografía del perro o gato:</p>
          <input type="file" id="inputFoto" name="foto" accept="image/*" onchange="previsualizar()" style="width: 100%; padding: 10px; background: #eee; border-radius: 5px;" ${m ? '' : 'required'}>
          <div style="text-align: center; margin-top: 10px;">
            <img id="vistaPrevia" src="#" alt="Previsualización" style="display: none; max-width: 100%; height: 150px; border-radius: 10px; border: 2px dashed #ccc; object-fit: cover; margin: auto;">
          </div>

          <button type="submit" style="width: 100%; padding: 12px; background: #27ae60; color: white; border: none; border-radius: 5px; cursor: pointer; font-weight: bold; margin-top: 15px;">
            ${m ? 'ACTUALIZAR REGISTRO' : 'REGISTRAR EN FUNDACIÓN'}
          </button>
          ${m ? '<a href="/" style="display:block; text-align:center; margin-top:10px; color:#666; text-decoration:none;">Cancelar edición</a>' : ''}
        </form>

        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px;">`;

    mascotas.forEach(p => {
        const srcFoto = resolverUrlFoto(p.foto);
        const srcTarjeta = optimizarUrlCloudinary(srcFoto, 600, 400);
        const fechaRef = obtenerFechaReferencia(p);
        const fechaTexto = fechaRef ? fechaRef.toLocaleDateString('es-CO') : 'Sin fecha';
        const mesTexto = fechaRef ? fechaRef.toLocaleDateString('es-CO', { year: 'numeric', month: 'long' }) : '';
        const codigoMostrar = p.codigoRef || `TP-${String(p._id).slice(-6).toUpperCase()}`;
        const datosBusqueda = `${codigoMostrar} ${p.nombre || ''} ${p.raza || ''} ${p.ciudad || ''} ${fechaTexto} ${mesTexto}`.toLowerCase();

        const controlesAdminHtml = esAdmin
            ? `<div style="display: flex; gap: 10px; margin-top: 10px;">
                <a href="/?edit=${p._id}" style="background: #f1c40f; color: white; text-decoration: none; padding: 6px 12px; border-radius: 4px; font-size: 0.8em;">Editar</a>
                <form action="/eliminar" method="POST" onsubmit="return confirm('¿Seguro que deseas eliminar este registro?');" style="margin:0;">
                  <input type="hidden" name="id" value="${p._id}">
                  <input type="hidden" name="adminKey" value="${adminKeyActual}">
                  <button style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 0.8em;">Eliminar</button>
                </form>
              </div>`
            : '';

        html += `
          <div class="tarjeta-mascota" data-info="${datosBusqueda}" style="background: white; border-radius: 15px; overflow: hidden; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
            <a href="/mascota/${p._id}"><img src="${srcTarjeta}" style="width: 100%; height: 180px; object-fit: cover; object-position: 50% 20%; cursor: pointer;"></a>
            <div style="padding: 15px;">
              <span style="display: inline-block; background: #eef4fc; color: #1a73e8; font-weight: bold; font-size: 0.78em; padding: 3px 8px; border-radius: 6px; margin-bottom: 6px;">🏷️ ${codigoMostrar}</span>
              <a href="/mascota/${p._id}" style="text-decoration: none;"><h3 style="margin: 0; color: #1a73e8;">${p.nombre}</h3></a>
              <p style="color: #7f8c8d; margin: 5px 0; font-size: 0.9em;"><b>Especie / Raza:</b> ${p.raza}</p>
              <p style="color: #555; margin: 5px 0; font-size: 0.85em;">🤝 Responsable: ${p.dueno || 'Fundación Tío Perro'}</p>
              <p style="color: #555; margin: 5px 0; font-size: 0.85em;">📅 Ingreso: ${fechaTexto}</p>
              ${controlesAdminHtml}
            </div>
          </div>`;
    });

    html += `</div></div>
    <script>
      function previsualizar() {
        const input = document.getElementById('inputFoto');
        const vista = document.getElementById('vistaPrevia');
        if (input.files && input.files[0]) {
          const reader = new FileReader();
          reader.onload = (e) => { vista.src = e.target.result; vista.style.display = 'block'; }
          reader.readAsDataURL(input.files[0]);
        }
      }

      function filtrarMascotas() {
          const texto = document.getElementById('buscador').value.toLowerCase();
          const tarjetas = document.getElementsByClassName('tarjeta-mascota');
          let visibles = 0;

          for (let tarjeta of tarjetas) {
              const info = tarjeta.getAttribute('data-info') || "";
              if (info.includes(texto)) {
                  tarjeta.style.display = "block";
                  visibles++;
              } else {
                  tarjeta.style.display = "none";
              }
          }
          document.getElementById('contador').innerText = visibles;
      }
    </script>
    </body>`;
    res.send(html);
});

// --- EXPORTAR A EXCEL (CSV UTF-8) SOLO EN ENTORNO LOCAL ---
app.get('/exportar-excel', async (req, res) => {
    if (!esEntornoLocal(req)) {
        return res.status(403).send('Exportación restringida al entorno local.');
    }

    try {
        const mascotas = await Mascota.find().lean();

        const escaparCSV = (valor) => {
            const texto = valor === undefined || valor === null ? '' : String(valor);
            return `"${texto.replace(/"/g, '""')}"`;
        };

        const encabezados = [
            'Codigo Referencia',
            'ID',
            'Nombre',
            'Especie / Raza',
            'Edad',
            'Responsable / Contacto',
            'WhatsApp',
            'Barrio',
            'Ciudad',
            'Pais',
            'Fecha Ingreso',
            'Mes Ingreso',
            'Ano Ingreso'
        ];

        const filas = mascotas.map(m => {
            const codigoMostrar = m.codigoRef || `TP-${String(m._id).slice(-6).toUpperCase()}`;
            const fechaObj = obtenerFechaReferencia(m);
            const fechaFormateada = fechaObj ? fechaObj.toLocaleDateString('es-CO') : 'Sin fecha';
            const mesFormateado = fechaObj
                ? fechaObj.toLocaleDateString('es-CO', { month: 'long' })
                : 'Sin fecha';
            const anoFormateado = fechaObj ? String(fechaObj.getFullYear()) : 'Sin fecha';

            return [
                escaparCSV(codigoMostrar),
                escaparCSV(m._id),
                escaparCSV(m.nombre),
                escaparCSV(m.raza),
                escaparCSV(m.edad),
                escaparCSV(m.dueno),
                escaparCSV(m.contacto),
                escaparCSV(m.barrio),
                escaparCSV(m.ciudad),
                escaparCSV(m.pais),
                escaparCSV(fechaFormateada),
                escaparCSV(mesFormateado),
                escaparCSV(anoFormateado)
            ].join(',');
        });

        const contenidoCSV = '\uFEFF' + [encabezados.join(','), ...filas].join('\r\n');

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="fundacion-tio-perro-mascotas.csv"');
        res.send(contenidoCSV);
    } catch (err) {
        console.error('❌ Error al exportar:', err);
        res.status(500).send('Error al generar el archivo de exportación.');
    }
});

// --- VISTA DE DETALLE ---
app.get('/mascota/:id', async (req, res) => {
    try {
        const mascota = await Mascota.findById(req.params.id);
        const srcFoto = resolverUrlFoto(mascota.foto);
        const srcDetalle = optimizarUrlCloudinary(srcFoto, 900, 650);
        const codigoMostrar = mascota.codigoRef || `TP-${String(mascota._id).slice(-6).toUpperCase()}`;
        const fechaRef = obtenerFechaReferencia(mascota);
        const fechaTexto = fechaRef ? fechaRef.toLocaleDateString('es-CO') : 'Sin fecha';
        const mensajeWA = `Hola ${mascota.dueno}, estoy interesado en adoptar o conocer más sobre ${mascota.nombre} (${codigoMostrar}) de Fundación Tío Perro. ¿Sigue disponible?`;
        const linkWA = `https://wa.me/${mascota.contacto}?text=${encodeURIComponent(mensajeWA)}`;

        res.send(`
        <body style="font-family: sans-serif; background: #f0f2f5; padding: 20px;">
            <div style="max-width: 500px; margin: auto; background: white; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 20px rgba(0,0,0,0.1);">
                <img src="${srcDetalle}" style="width: 100%; height: 350px; object-fit: cover; object-position: 50% 20%;">
                <div style="padding: 25px;">
                    <a href="${srcFoto}" target="_blank" style="display: inline-block; margin-bottom: 10px; color: #1a73e8; font-size: 0.88em; text-decoration: none; font-weight: bold;">🔍 Ver foto original sin recortar</a><br>
                    <span style="display: inline-block; background: #eef4fc; color: #1a73e8; font-weight: bold; font-size: 0.85em; padding: 4px 10px; border-radius: 6px; margin-bottom: 8px;">🏷️ Código: ${codigoMostrar}</span>
                    <h1 style="color: #1a73e8; margin-bottom:5px;">${mascota.nombre}</h1>
                    <p style="margin:0; color:#666;">🤝 Responsable: <b>${mascota.dueno}</b></p>
                    <hr style="border:0; border-top:1px solid #eee; margin: 15px 0;">
                    <p><b>Especie / Raza:</b> ${mascota.raza} • <b>Edad:</b> ${mascota.edad} años</p>
                    <p>📍 ${mascota.barrio}, ${mascota.ciudad}</p>
                    <p>📅 Fecha de ingreso: <b>${fechaTexto}</b></p>
                    <a href="${linkWA}" target="_blank" style="display: block; text-align: center; background: #25D366; color: white; padding: 15px; border-radius: 10px; text-decoration: none; font-weight: bold; margin-top:20px;">💬 Chatear por adopción con ${mascota.dueno}</a>
                    <a href="/" style="display: block; text-align: center; margin-top: 15px; color: #666; text-decoration: none;">⬅️ Volver al listado de la fundación</a>
                </div>
            </div>
        </body>`);
    } catch (err) { res.redirect('/'); }
});

// --- RUTAS DE ACCIÓN ---
app.post('/agregar', upload.single('foto'), async (req, res) => {
    try {
        const datos = { ...req.body };
        if (req.file) {
            datos.foto = await subirACloudinary(req.file);
        }
        if (!datos.fechaIngreso) {
            datos.fechaIngreso = new Date();
        } else {
            datos.fechaIngreso = new Date(`${datos.fechaIngreso}T12:00:00`);
        }
        datos.codigoRef = generarCodigoReferencia(datos.fechaIngreso);
        await new Mascota(datos).save();
        res.redirect('/');
    } catch (err) {
        console.error('❌ Error al agregar mascota:', err);
        res.status(500).send('Error al registrar la mascota.');
    }
});

app.post('/actualizar', upload.single('foto'), async (req, res) => {
    if (!autorizarAdminLocal(req)) {
        return res.status(403).send('Acción restringida al administrador local.');
    }

    try {
        const { id, nombre, raza, edad, pais, ciudad, barrio, contacto, dueno, fechaIngreso } = req.body;
        const actualizacion = { nombre, raza, edad, pais, ciudad, barrio, contacto, dueno };
        if (fechaIngreso) {
            actualizacion.fechaIngreso = new Date(`${fechaIngreso}T12:00:00`);
        }
        if (req.file) {
            actualizacion.foto = await subirACloudinary(req.file);
        }
        await Mascota.findByIdAndUpdate(id, actualizacion);
        res.redirect('/');
    } catch (err) {
        console.error('❌ Error al actualizar mascota:', err);
        res.status(500).send('Error al actualizar el registro.');
    }
});

app.post('/eliminar', async (req, res) => {
    if (!autorizarAdminLocal(req)) {
        return res.status(403).send('Acción restringida al administrador local.');
    }

    try {
        await Mascota.findByIdAndDelete(req.body.id);
        res.redirect('/');
    } catch (err) {
        console.error('❌ Error al eliminar mascota:', err);
        res.redirect('/');
    }
});

app.listen(process.env.PORT || 3000, () => console.log('🚀 Fundación Tío Perro en línea'));