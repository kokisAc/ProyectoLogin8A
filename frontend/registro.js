// frontend/registro.js
const formRegistro = document.getElementById('formRegistro');
const msg = document.getElementById('msg');

formRegistro.addEventListener('submit', async (e) => {
    e.preventDefault();

    const body = {
        usuario: document.getElementById('usuario').value.trim(),
        password: document.getElementById('password').value.trim(),
        rol: document.getElementById('rol').value
    };

    try {
        const resp = await fetch('/api/registrar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        const data = await resp.json();

        if (!resp.ok) {
            msg.textContent = data.error || 'Error al registrar';
            msg.style.color = 'red';
            return;
        }

        msg.textContent = '¡Usuario registrado! Redirigiendo...';
        msg.style.color = 'green';

        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);

    } catch (error) {
        msg.textContent = 'Error de conexión';
        msg.style.color = 'red';
    }
});