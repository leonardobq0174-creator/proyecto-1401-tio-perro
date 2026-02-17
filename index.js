require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const app = express();

app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

const storage = multer.diskStorage({
    destination: 'uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ Conectado a MongoDB Atlas'))
  .catch(err => console.error('❌ Error:', err));

// --- 1. ESQUEMA ---
const Mascota = mongoose.model('Mascota', new mongoose.Schema({
    nombre: String, 
    raza: String, 
    edad: Number, 
    foto: String,
    pais: { type: String, default: 'Colombia' },
    ciudad: String,
    barrio: String,
    contacto: String,
    dueno: String 
}));

// --- VISTA PRINCIPAL ---
app.get('/', async (req, res) => {
    const mascotas = await Mascota.find();
    const idEditar = req.query.edit;
    let m = idEditar ? await Mascota.findById(idEditar) : null;

    let html = `
    <body style="font-family: 'Segoe UI', sans-serif; background: #f0f2f5; padding: 40px;">
    <div style="max-width: 1000px; margin: auto;">

        <section style="background: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); margin-bottom: 30px; text-align: center; border-left: 8px solid #1a73e8;">
            <h2 style="color: #1a73e8; margin-top: 0;">🐾 ¿Quién es Tío Perro?</h2>
            <p style="font-size: 1.1em; color: #444; line-height: 1.6;">
                Somos el puente digital nacido de la empatía. En <strong>Tío Perro</strong>, conectamos mascotas que buscan un hogar con familias dispuestas a dar amor infinito.
            </p>
            <div style="display: flex; justify-content: space-around; flex-wrap: wrap; gap: 20px; margin-top: 20px; text-align: left;">
                <div style="flex: 1; min-width: 200px;">
                    <h4 style="color: #2c3e50; margin-bottom: 5px;">Misión</h4>
                    <p style="font-size: 0.9em; margin: 0;">Transformar la adopción mediante tecnología segura y transparente.</p>
                </div>
                <div style="flex: 1; min-width: 200px;">
                    <h4 style="color: #2c3e50; margin-bottom: 5px;">Visión</h4>
                    <p style="font-size: 0.9em; margin: 0;">Ser la red líder en 2028, reduciendo el abandono con conexión comunitaria.</p>
                </div>
                <div style="flex: 1; min-width: 200px;">
                    <h4 style="color: #2c3e50; margin-bottom: 5px;">Valores</h4>
                    <p style="font-size: 0.9em; margin: 0;">Transparencia, Compromiso, Innovación y Comunidad.</p>
                </div>
            </div>
        </section>

        <h1 style="text-align: center; color: #1a73e8;">🐶 Gestión Tío Perro 🐶</h1> 
        
        <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); margin-bottom: 20px;">
          <div style="display: flex; gap: 10px;">
            <input type="text" id="buscador" onkeyup="filtrarMascotas()" placeholder="🔍 Buscar por raza o ciudad..." style="flex: 1; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 16px; outline: none;">
          </div>
          <p style="margin: 10px 0 0 5px; color: #888; font-size: 0.9em;">Resultados encontrados: <span id="contador">${mascotas.length}</span></p>
        </div>

        <form action="${m ? '/actualizar' : '/agregar'}" method="POST" enctype="multipart/form-data" style="background: white; padding: 25px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); margin-bottom: 30px;">
          <h3 style="margin-top:0;">${m ? '📝 Editar Mascota' : '➕ Nueva Mascota'}</h3>
          <input type="hidden" name="id" value="${m ? m._id : ''}">
          
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <input type="text" name="nombre" placeholder="Nombre Mascota" value="${m ? m.nombre : ''}" required style="padding: 10px;">
            <input type="text" name="raza" placeholder="Raza" value="${m ? m.raza : ''}" required style="padding: 10px;">
            <input type="number" name="edad" placeholder="Edad" value="${m ? m.edad : ''}" required style="padding: 10px;">
            <input type="text" name="dueno" placeholder="Nombre del Propietario" value="${m ? m.dueno : ''}" required style="padding: 10px;">
            <input type="text" name="contacto" placeholder="WhatsApp (Ej: 57301...)" value="${m ? m.contacto : ''}" required style="padding: 10px;">
            <input type="text" name="barrio" placeholder="Barrio" value="${m ? m.barrio : ''}" required style="padding: 10px;">
            <input type="text" name="ciudad" placeholder="Ciudad" value="${m ? m.ciudad : ''}" required style="padding: 10px;">
            <input type="text" name="pais" placeholder="País" value="${m ? m.pais : 'Colombia'}" required style="padding: 10px;">
          </div>
          
          <p style="margin: 15px 0 5px 0; color: #666;">Foto de la mascota:</p>
          <input type="file" id="inputFoto" name="foto" accept="image/*" onchange="previsualizar()" style="width: 100%; padding: 10px; background: #eee; border-radius: 5px;" ${m ? '' : 'required'}>
          <div style="text-align: center; margin-top: 10px;">
            <img id="vistaPrevia" src="#" alt="Previsualización" style="display: none; max-width: 100%; height: 150px; border-radius: 10px; border: 2px dashed #ccc; object-fit: cover; margin: auto;">
          </div>

          <button type="submit" style="width: 100%; padding: 12px; background: #27ae60; color: white; border: none; border-radius: 5px; cursor: pointer; font-weight: bold; margin-top: 15px;">
            ${m ? 'ACTUALIZAR DATOS' : 'REGISTRAR MASCOTA'}
          </button>
          ${m ? '<a href="/" style="display:block; text-align:center; margin-top:10px; color:#666; text-decoration:none;">Cancelar edición</a>' : ''}
        </form>

        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px;">`;

    mascotas.forEach(p => {
        const srcFoto = p.foto && p.foto.startsWith('http') ? p.foto : `/uploads/${p.foto}`;
        html += `
          <div class="tarjeta-mascota" data-info="${p.raza.toLowerCase()} ${p.ciudad.toLowerCase()}" style="background: white; border-radius: 15px; overflow: hidden; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
            <a href="/mascota/${p._id}"><img src="${p.foto ? srcFoto : 'https://via.placeholder.com/300x200'}" style="width: 100%; height: 180px; object-fit: cover; cursor: pointer;"></a>
            <div style="padding: 15px;">
              <a href="/mascota/${p._id}" style="text-decoration: none;"><h3 style="margin: 0; color: #1a73e8;">${p.nombre}</h3></a>
              <p style="color: #7f8c8d; margin: 5px 0; font-size: 0.9em;"><b>Raza:</b> ${p.raza}</p>
              <p style="color: #555; margin: 5px 0; font-size: 0.85em;">👤 ${p.dueno || 'Sin dueño'}</p>
              <div style="display: flex; gap: 10px; margin-top: 10px;">
                <a href="/?edit=${p._id}" style="background: #f1c40f; color: white; text-decoration: none; padding: 6px 12px; border-radius: 4px; font-size: 0.8em;">Editar</a>
                <form action="/eliminar" method="POST" style="margin:0;"><input type="hidden" name="id" value="${p._id}"><button style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 0.8em;">Eliminar</button></form>
              </div>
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

// --- VISTA DE DETALLE ---
app.get('/mascota/:id', async (req, res) => {
    try {
        const mascota = await Mascota.findById(req.params.id);
        const srcFoto = mascota.foto && mascota.foto.startsWith('http') ? mascota.foto : `/uploads/${mascota.foto}`;
        const mensajeWA = `Hola ${mascota.dueno}, estoy interesado en ${mascota.nombre}. ¿Sigue disponible?`;
        const linkWA = `https://wa.me/${mascota.contacto}?text=${encodeURIComponent(mensajeWA)}`;

        res.send(`
        <body style="font-family: sans-serif; background: #f0f2f5; padding: 20px;">
            <div style="max-width: 500px; margin: auto; background: white; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 20px rgba(0,0,0,0.1);">
                <img src="${srcFoto}" style="width: 100%; height: 350px; object-fit: cover;">
                <div style="padding: 25px;">
                    <h1 style="color: #1a73e8; margin-bottom:5px;">${mascota.nombre}</h1>
                    <p style="margin:0; color:#666;">👤 Propietario: <b>${mascota.dueno}</b></p>
                    <hr style="border:0; border-top:1px solid #eee; margin: 15px 0;">
                    <p><b>Raza:</b> ${mascota.raza} • <b>Edad:</b> ${mascota.edad} años</p>
                    <p>📍 ${mascota.barrio}, ${mascota.ciudad}</p>
                    <a href="${linkWA}" target="_blank" style="display: block; text-align: center; background: #25D366; color: white; padding: 15px; border-radius: 10px; text-decoration: none; font-weight: bold; margin-top:20px;">💬 Chatear con ${mascota.dueno}</a>
                    <a href="/" style="display: block; text-align: center; margin-top: 15px; color: #666; text-decoration: none;">⬅️ Volver al listado</a>
                </div>
            </div>
        </body>`);
    } catch (err) { res.redirect('/'); }
});

// --- RUTAS DE ACCIÓN ---
app.post('/agregar', upload.single('foto'), async (req, res) => {
    const datos = { ...req.body };
    if (req.file) datos.foto = req.file.filename;
    await new Mascota(datos).save();
    res.redirect('/');
});

app.post('/actualizar', upload.single('foto'), async (req, res) => {
    const { id, nombre, raza, edad, pais, ciudad, barrio, contacto, dueno } = req.body;
    const actualizacion = { nombre, raza, edad, pais, ciudad, barrio, contacto, dueno };
    if (req.file) actualizacion.foto = req.file.filename;
    await Mascota.findByIdAndUpdate(id, actualizacion);
    res.redirect('/');
});

app.post('/eliminar', async (req, res) => {
    await Mascota.findByIdAndDelete(req.body.id);
    res.redirect('/');
});

app.listen(process.env.PORT || 3000, () => console.log('🚀 Tío Perro en línea'));