const formLogin = document.getElementById('formLogin');
const msg = document.getElementById('msg');

formLogin.addEventListener('submit', async (e) => {

  e.preventDefault();

  msg.textContent = 'Validando...';
  msg.style.color = 'blue';

  const body = {
    usuario: document.getElementById('usuario').value.trim(),
    password: document.getElementById('password').value.trim()
  };

  try {

    const resp = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    const data = await resp.json();

    if (!resp.ok) {

      //  Antes: se podían mostrar mensajes muy específicos
      // que daban pistas (ej: "usuario no existe")

      //  Solución: mensaje genérico para no revelar información
      msg.textContent = 'Credenciales incorrectas';
      msg.style.color = 'red';
      return;
    }

    localStorage.setItem('token', data.token);
    localStorage.setItem('usuario', data.usuario);
    localStorage.setItem('rol', data.rol);

    //  Mensaje genérico (no revela datos sensibles)
    msg.textContent = 'Inicio de sesión exitoso';
    msg.style.color = 'green';

    setTimeout(() => {
      window.location.href = 'portada.html';
    }, 1000);

  } catch (error) {

    msg.textContent = 'Error de conexión';
    msg.style.color = 'red';

  }

});