import { db } from '../Firebase_BD/firebase-config.js';
import { 
    collection, 
    getDocs, 
    query, 
    where, 
    updateDoc,
    doc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// 1. Obtener sesión
const sesionActualTexto = localStorage.getItem('sesion_actual');
if (!sesionActualTexto) { 
    window.location.href = "index.html";
}

const sesionResidente = JSON.parse(sesionActualTexto);
const casaLocal = (sesionResidente.casa || "").toString().trim();

// 2. Referencias
const pagosHistorialRef = collection(db, "pagos_historial");

// 3. Elementos del DOM
const tbody = document.getElementById('tabla-pagos-residente');
const displayCasa = document.getElementById('residente-casa');
const displayNombre = document.getElementById('residente-nombre');
const statusMessage = document.getElementById('status-message');
const paymentContainer = document.getElementById('payment-action-container');
const modal = document.getElementById('modal-pagar');
const btnConfirmar = document.getElementById('btn-confirmar');
const btnCancelar = document.getElementById('btn-cancelar');
const btnAbrirModal = document.getElementById('btn-abrir-modal-pago');

// Elementos nuevos para el modal de selección
const listaCuotas = document.getElementById('lista-cuotas-pendientes');
const montoTotalDisplay = document.getElementById('monto-total-seleccionado');

document.addEventListener('DOMContentLoaded', cargarDashboard);

async function cargarDashboard() {
    if (displayCasa) displayCasa.innerText = casaLocal;
    if (displayNombre) displayNombre.innerText = `Bienvenido, ${sesionResidente.nombre || 'Residente'}`;
    
    try {
        const q = query(pagosHistorialRef, where("casa", "==", casaLocal));
        const querySnapshot = await getDocs(q);
        
        let tienePendientes = false;
        tbody.innerHTML = '';

        querySnapshot.forEach((doc) => {
            const pago = doc.data();
            const esPendiente = pago.estado === 'pendiente';
            
            if (esPendiente) tienePendientes = true;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${pago.ciclo || 'Cobro'}</td>
                <td>$${Number(pago.monto || 0).toFixed(2)}</td>
                <td><span class="badge badge-${pago.estado}">${pago.estado}</span></td>
            `;
            tbody.appendChild(tr);
        });

        if (tienePendientes) {
            statusMessage.innerText = "Tienes pagos pendientes:";
            if (paymentContainer) paymentContainer.classList.remove('hidden');
        } else {
            statusMessage.innerText = "Estado de Cuenta: Al día";
            if (paymentContainer) paymentContainer.classList.add('hidden');
        }

    } catch (error) {
        console.error("Error al cargar dashboard:", error);
    }
}

// --- Lógica del Modal (Selección Múltiple) ---

btnAbrirModal.addEventListener('click', async () => {
    listaCuotas.innerHTML = 'Cargando cuotas...';
    montoTotalDisplay.innerText = '0.00';
    
    const q = query(pagosHistorialRef, where("casa", "==", casaLocal), where("estado", "==", "pendiente"));
    const snapshot = await getDocs(q);
    
    listaCuotas.innerHTML = '';
    
    snapshot.forEach((doc) => {
        const pago = doc.data();
        const div = document.createElement('div');
        div.innerHTML = `
            <input type="checkbox" class="check-pago" data-id="${doc.id}" data-monto="${pago.monto}">
            <label>${pago.ciclo} - $${Number(pago.monto).toFixed(2)}</label>
        `;
        listaCuotas.appendChild(div);
    });

    // Sumar automáticamente
    listaCuotas.querySelectorAll('.check-pago').forEach(check => {
        check.addEventListener('change', () => {
            let total = 0;
            listaCuotas.querySelectorAll('.check-pago:checked').forEach(c => total += parseFloat(c.dataset.monto));
            montoTotalDisplay.innerText = total.toFixed(2);
        });
    });

    modal.classList.remove('hidden');
});

btnCancelar.addEventListener('click', () => modal.classList.add('hidden'));

btnConfirmar.addEventListener('click', async () => {
    const seleccionados = listaCuotas.querySelectorAll('.check-pago:checked');
    if (seleccionados.length === 0) return alert("Selecciona al menos una cuota");

    try {
        // Procesar pagos seleccionados
        for (const check of seleccionados) {
            const docRef = doc(db, "pagos_historial", check.dataset.id);
            await updateDoc(docRef, { 
                estado: 'pagado', 
                montoPagado: parseFloat(check.dataset.monto) 
            });
        }
        
        alert("Pagos registrados correctamente");
        modal.classList.add('hidden');
        location.reload(); 
    } catch (error) {
        console.error("Error al registrar pagos:", error);
        alert("Error al registrar los pagos.");
    }
});

// Cerrar sesión
const btnLogout = document.getElementById('btn-logout');
if (btnLogout) {
    btnLogout.addEventListener('click', () => {
        localStorage.removeItem('sesion_actual');
        window.location.href = "index.html";
    });
}