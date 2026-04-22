const API_URL = 'http://localhost:3000/api/proyectos';
const listaProyectos = document.getElementById('listaProyectos');
const sinProyectos = document.getElementById('sinProyectos');
const formProyecto = document.getElementById('formProyecto');

window.onload = cargarProyectos;

// Establecer fecha mínima como hoy
document.getElementById('fecha').min = new Date().toISOString().split('T')[0];

formProyecto.addEventListener('submit', guardarProyecto);

async function cargarProyectos() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.status === 401) {
            handleAuthError(response);
            return;
        }

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Error al cargar');

        mostrarProyectos(data);
    } catch (error) {
        console.error('Error:', error);
        alert(error.message);
    }
}

function mostrarProyectos(proyectos) {
    listaProyectos.innerHTML = '';

    if (!Array.isArray(proyectos) || proyectos.length === 0) {
        sinProyectos.style.display = 'block';
        return;
    }

    sinProyectos.style.display = 'none';

    proyectos.forEach(proyecto => {
        const fechaFormateada = new Date(proyecto.fecha).toLocaleDateString('es-ES');
        
        // Determinamos el color del badge según la prioridad
        const badgeColor = proyecto.prioridad === 'alta' ? 'bg-danger' : 
                           proyecto.prioridad === 'media' ? 'bg-warning text-dark' : 'bg-success';

        const row = `
            <tr>
                <td class="ps-4 fw-bold text-uppercase">${proyecto.nombre}</td>
                <td class="text-muted small">${proyecto.descripcion || 'Sin descripción'}</td>
                <td>${fechaFormateada}</td>
                <td><span class="badge ${badgeColor}">${proyecto.prioridad}</span></td>
                <td class="text-center">
                    <div class="btn-group">
                        <button class="btn btn-sm btn-outline-primary" onclick="prepararEdicion(${JSON.stringify(proyecto).replace(/"/g, '&quot;')})">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="eliminarProyecto(${proyecto.id})">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
        listaProyectos.innerHTML += row;
    });
}

// --- FUNCIÓN ELIMINAR ---
async function eliminarProyecto(id) {
    if (!confirm('¿Estás seguro de eliminar este proyecto?')) return;

    const token = localStorage.getItem('token');
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            alert('Proyecto eliminado');
            cargarProyectos();
        } else {
            const data = await response.json();
            alert('Error: ' + data.error);
        }
    } catch (error) {
        alert('Error al conectar con el servidor');
    }
}

// --- FUNCIÓN EDITAR (PREPARAR MODAL) ---
function prepararEdicion(proyecto) {
    // Cambiamos el comportamiento del formulario para que sepa que es una edición
    document.getElementById('nombre').value = proyecto.nombre;
    document.getElementById('descripcion').value = proyecto.descripcion;
    // Formatear fecha para el input date (YYYY-MM-DD)
    document.getElementById('fecha').value = new Date(proyecto.fecha).toISOString().split('T')[0];
    document.getElementById('prioridad').value = proyecto.prioridad;

    // Guardamos el ID en un atributo del formulario para usarlo al guardar
    formProyecto.setAttribute('data-edit-id', proyecto.id);
    
    // Cambiamos el título del modal
    document.querySelector('.modal-title').innerText = 'Editar Proyecto';
    
    const modal = new bootstrap.Modal(document.getElementById('modalProyecto'));
    modal.show();
}

async function guardarProyecto(event) {
    event.preventDefault();
    const token = localStorage.getItem('token');
    const editId = formProyecto.getAttribute('data-edit-id');

    const proyectoData = {
        nombre: document.getElementById('nombre').value.trim(),
        descripcion: document.getElementById('descripcion').value.trim(),
        fecha: document.getElementById('fecha').value,
        prioridad: document.getElementById('prioridad').value
    };

    // Si hay editId usamos PUT, si no POST
    const method = editId ? 'PUT' : 'POST';
    const url = editId ? `${API_URL}/${editId}` : API_URL;

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(proyectoData)
        });

        if (response.ok) {
            alert(editId ? 'Proyecto actualizado' : 'Proyecto creado');
            const modalElement = document.getElementById('modalProyecto');
            const modal = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
            modal.hide();
            
            // Limpiar formulario y estado
            formProyecto.reset();
            formProyecto.removeAttribute('data-edit-id');
            document.querySelector('.modal-title').innerText = 'Nuevo Proyecto';
            
            cargarProyectos();
        } else {
            const data = await response.json();
            alert(data.error);
        }
    } catch (error) {
        alert('Error al guardar');
    }
}

async function handleAuthError(response) {
    const errorData = await response.json();
    if (errorData.error === 'Token expirado') {
        localStorage.clear();
        alert('Sesión expirada');
        window.location.href = 'login.html';
    } else {
        alert('Error: ' + errorData.error);
    }
}