import { db } from '../Firebase_BD/firebase-config.js';
import { 
    collection, 
    getDocs, 
    addDoc, 
    updateDoc, 
    deleteDoc, 
    doc,
    query,
    where,
    writeBatch
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const cobrosRef = collection(db, "fechas_cobro");
const residentesRef = collection(db, "residentes");
const pagosHistorialRef = collection(db, "pagos_historial");
const modal = document.getElementById('modal-cobro');
const formCobro = document.getElementById('form-fecha-cobro');
const tbody = document.getElementById('tabla-fechas-cobro');

document.addEventListener('DOMContentLoaded', async () => {
    const sesionActual = JSON.parse(localStorage.getItem('sesion_actual') || 'null');
    if (!sesionActual || sesionActual.rol !== 'admin') {
        window.location.href = 'index.html';
        return;
    }

    document.getElementById('btn-abrir-modal').addEventListener('click', () => abrirModal());
    document.getElementById('btn-cerrar-modal').addEventListener('click', cerrarModal);
    formCobro.addEventListener('submit', guardarCobro);

    await listarFechasCobro();
});

function abrirModal(datos = null) {
    formCobro.reset();
    if (datos) {
        document.getElementById('modal-titulo').textContent = "Modificar Ciclo";
        document.getElementById('cobro-id').value = datos.id;
        document.getElementById('cobro-descripcion').value = datos.descripcion;
        document.getElementById('cobro-monto').value = datos.monto;
        document.getElementById('cobro-emision').value = datos.ultimoPago;
        document.getElementById('cobro-vence').value = datos.proximoVence;
    } else {
        document.getElementById('modal-titulo').textContent = "Nueva Fecha de Cobro";
        document.getElementById('cobro-id').value = "";
    }
    modal.classList.remove('hidden');
}

function cerrarModal() { modal.classList.add('hidden'); }

async function listarFechasCobro() {
    tbody.innerHTML = '<tr><td colspan="5">Cargando ciclos...</td></tr>';
    try {
        const snapshot = await getDocs(cobrosRef);
        tbody.innerHTML = '';
        snapshot.forEach((doc) => {
            const data = doc.data();
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${data.descripcion}</strong></td>
                <td>$${Number(data.monto).toFixed(2)}</td>
                <td>${data.ultimoPago}</td>
                <td>${data.proximoVence}</td>
                <td>
                    <button class="btn-editar">Editar</button>
                    <button class="btn-eliminar">Eliminar</button>
                </td>
            `;
            tr.querySelector('.btn-editar').addEventListener('click', () => abrirModal({ id: doc.id, ...data }));
            tr.querySelector('.btn-eliminar').addEventListener('click', () => eliminarCobro(doc.id));
            tbody.appendChild(tr);
        });
    } catch (e) { console.error(e); }
}

async function guardarCobro(e) {
    e.preventDefault();
    const id = document.getElementById('cobro-id').value;
    const datos = {
        descripcion: document.getElementById('cobro-descripcion').value,
        monto: parseFloat(document.getElementById('cobro-monto').value),
        ultimoPago: document.getElementById('cobro-emision').value,
        proximoVence: document.getElementById('cobro-vence').value
    };

    try {
        if (id) {
            await updateDoc(doc(db, "fechas_cobro", id), datos);
        } else {
            const docRef = await addDoc(cobrosRef, datos);
            await propagarHistorial(datos, docRef.id);
        }
        cerrarModal();
        await listarFechasCobro();
        alert("Ciclo gestionado correctamente.");
    } catch (e) { alert("Error al guardar."); }
}

async function propagarHistorial(datos, cicloId) {
    const residentes = await getDocs(residentesRef);
    const promesas = residentes.docs.map(resDoc => {
        const resData = resDoc.data();
        return addDoc(pagosHistorialRef, {
            cicloId: cicloId, // Referencia para futuras ediciones/eliminaciones
            residenteId: resDoc.id,
            casa: resData.casa,
            nombre: resData.nombre,
            monto: datos.monto,
            ciclo: datos.descripcion,
            estado: 'pendiente',
            fechaVencimiento: datos.proximoVence
        });
    });
    await Promise.all(promesas);
}

async function eliminarCobro(id) {
    if (confirm("¿Eliminar este ciclo y todos sus registros asociados?")) {
        try {
            const batch = writeBatch(db);
            
            // 1. Buscar pagos asociados
            const q = query(pagosHistorialRef, where("cicloId", "==", id));
            const snapshot = await getDocs(q);
            
            // 2. Marcar para eliminar en batch
            snapshot.forEach((doc) => batch.delete(doc.ref));
            
            // 3. Eliminar el ciclo
            batch.delete(doc(db, "fechas_cobro", id));
            
            // 4. Ejecutar
            await batch.commit();
            await listarFechasCobro();
            alert("Ciclo y registros eliminados.");
        } catch (e) {
            console.error(e);
            alert("Error al eliminar.");
        }
    }
}