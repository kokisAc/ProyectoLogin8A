const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const connection = require('./db');
const path = require('path');
const xss = require('xss');

const app = express();
const PORT = 3000;

// Configuración
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'frontend')));

//  VULNERABILIDAD:
// Clave JWT expuesta en código

//  SOLUCIÓN:
// usar variables de entorno
const JWT_SECRET = 'esto-es-una-contraseña-segura';


// --- MIDDLEWARE ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'No autorizado' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'No autorizado' });
        req.user = user;
        next();
    });
};


// --- LOGIN ---
app.post('/api/login', (req, res) => {

    //  VULNERABILIDAD (ANTES):
    // No se sanitizaban entradas

    //  SOLUCIÓN:
    const usuario = xss(req.body.usuario);
    const password = xss(req.body.password);

    if (!usuario || !password) {
        return res.status(400).json({ error: 'Faltan datos' });
    }

    connection.query(
        'SELECT id, usuario, password, rol FROM usuarios WHERE usuario = ?',
        [usuario],
        async (err, rows) => {

            if (err) return res.status(500).json({ error: 'Error servidor' });

            //  VULNERABILIDAD (ANTES):
            // "Usuario no encontrado"

            //  SOLUCIÓN:
            if (rows.length === 0) {
                return res.status(401).json({ error: 'Credenciales incorrectas' });
            }

            const user = rows[0];
            const match = await bcrypt.compare(password, user.password);

            if (!match) {
                return res.status(401).json({ error: 'Credenciales incorrectas' });
            }

            const token = jwt.sign(
                { id: user.id, usuario: user.usuario, rol: user.rol },
                JWT_SECRET,
                { expiresIn: '2h' }
            );

            res.json({ token, usuario: user.usuario, rol: user.rol });
        }
    );
});


// --- REGISTRO ---
app.post('/api/registrar', async (req, res) => {

    //  Sanitización
    const usuario = xss(req.body.usuario);
    const password = xss(req.body.password);
    const rol = xss(req.body.rol);

    if (!usuario || !password || !rol) {
        return res.status(400).json({ error: 'Datos incompletos' });
    }

    const hash = await bcrypt.hash(password, 10);

    connection.query(
        'INSERT INTO usuarios (usuario, password, rol) VALUES (?, ?, ?)',
        [usuario, hash, rol],
        (err, result) => {

            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(400).json({ error: 'Usuario ya existe' });
                }
                return res.status(500).json({ error: 'Error servidor' });
            }

            res.json({ mensaje: 'Usuario creado' });
        }
    );
});


//  VULNERABILIDAD GRAVE (ANTES):
// Este endpoint mostraba TODOS los hashes sin protección

/*
app.get('/api/ver-hashes', (req, res) => {
    ...
});
*/

//  SOLUCIÓN:
// Se elimina completamente o se protege con autenticación


// --- USUARIOS (ADMIN) ---
app.get('/api/admin/usuarios', authenticateToken, (req, res) => {

    if (req.user.rol !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado' });
    }

    connection.query(
        'SELECT id, usuario, password, rol FROM usuarios',
        (err, rows) => {

            if (err) return res.status(500).json({ error: 'Error BD' });

            res.json(rows);
        }
    );
});


// --- PROYECTOS ---
app.get('/api/proyectos', authenticateToken, (req, res) => {
    connection.query('SELECT * FROM proyectos', (err, rows) => {
        if (err) return res.status(500).json({ error: 'Error' });
        res.json(rows);
    });
});


app.post('/api/proyectos', authenticateToken, (req, res) => {

    if (req.user.rol !== 'admin') {
        return res.status(403).json({ error: 'No autorizado' });
    }

    const nombre = xss(req.body.nombre);
    const descripcion = xss(req.body.descripcion);
    const fecha = req.body.fecha;
    const prioridad = req.body.prioridad;

    connection.query(
        'INSERT INTO proyectos (nombre, descripcion, fecha, prioridad) VALUES (?, ?, ?, ?)',
        [nombre, descripcion, fecha, prioridad],
        (err, result) => {
            if (err) return res.status(500).json({ error: 'Error' });
            res.json({ mensaje: 'Proyecto creado' });
        }
    );
});


// --- DEFAULT ---
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'login.html'));
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});