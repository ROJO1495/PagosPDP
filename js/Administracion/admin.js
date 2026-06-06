import { db } from '../Firebase_BD/firebase-config.js';
import { 
    collection, getDocs, addDoc, query, orderBy 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const cobrosRef = collection(db, "fechas_cobro");
const residentesRef = collection(db, "residentes");
const pagosHistorialRef = collection(db, "pagos_historial");

// Estado global para filtros y exportación
let historialCompleto = [];

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Protección de sesión
    const sesionActual = JSON.parse(localStorage.getItem('sesion_actual') || 'null');
    const esAdmin = (sesionActual && sesionActual.rol === 'admin') || localStorage.getItem('sesion_activa') === 'admin';

    if (!esAdmin) {
        window.location.href = 'index.html';
        return;
    }

    // 2. Inicializar tablas
    await listarFechasCobro();
    await cargarHistorialAdmin();

    // 3. Listeners
    document.querySelectorAll('.btn-filtro').forEach(btn => {
        btn.addEventListener('click', (e) => aplicarFiltro(e.target.dataset.filtro));
    });

    // Listener para exportar CSV
    document.getElementById('btn-export-csv').addEventListener('click', exportarACSV);
});

// --- LÓGICA DE DATOS Y KPIS ---
async function cargarHistorialAdmin() {
    const q = query(pagosHistorialRef, orderBy("fechaVencimiento", "desc"));
    const snapshot = await getDocs(q);
    
    historialCompleto = [];
    snapshot.forEach((doc) => historialCompleto.push(doc.data()));
    
    renderizarTabla(historialCompleto);
    await actualizarKPIs();
}

async function actualizarKPIs() {
    const snapResidentes = await getDocs(residentesRef);
    document.getElementById('kpi-total').innerText = snapResidentes.size;
    document.getElementById('kpi-total-pct').innerText = "100%";

    const totalPagados = historialCompleto.filter(p => p.estado === 'pagado').length;
    const totalPendientes = historialCompleto.filter(p => p.estado === 'pendiente').length;
    const totalIncompletos = historialCompleto.filter(p => p.estado === 'incompleto').length;

    document.getElementById('kpi-pagados').innerText = totalPagados;
    document.getElementById('kpi-pendientes').innerText = totalPendientes;
    document.getElementById('kpi-incompletos').innerText = totalIncompletos;

    const totalRegistros = historialCompleto.length || 1;
    document.getElementById('kpi-pagados-pct').innerText = Math.round((totalPagados / totalRegistros) * 100) + "%";
    document.getElementById('kpi-pendientes-pct').innerText = Math.round((totalPendientes / totalRegistros) * 100) + "%";
    document.getElementById('kpi-incompletos-pct').innerText = Math.round((totalIncompletos / totalRegistros) * 100) + "%";
}

function renderizarTabla(datos) {
    const tbodyAdmin = document.getElementById('tabla-historial-admin');
    if (!tbodyAdmin) return;

    tbodyAdmin.innerHTML = '';
    datos.forEach(pago => {
        tbodyAdmin.innerHTML += `
            <tr>
                <td>${pago.casa}</td>
                <td>${pago.nombre || 'N/A'}</td>
                <td>${pago.ciclo}</td>
                <td>$${Number(pago.monto || 0).toFixed(2)}</td>
                <td>${pago.fechaVencimiento}</td>
                <td><span class="badge badge-${pago.estado}">${pago.estado}</span></td>
            </tr>`;
    });
}

function aplicarFiltro(tipo) {
    const datosFiltrados = (tipo === 'todos') ? historialCompleto : historialCompleto.filter(p => p.estado === tipo);
    renderizarTabla(datosFiltrados);
}

// --- LÓGICA DE EXPORTACIÓN CSV ---
function exportarACSV() {
    if (historialCompleto.length === 0) {
        alert("No hay datos para exportar.");
        return;
    }

    const encabezados = ["Casa", "Residente", "Ciclo", "Monto", "Fecha Vencimiento", "Estado"];
    const filas = historialCompleto.map(pago => [
        `"${pago.casa || ''}"`,
        `"${pago.nombre || ''}"`,
        `"${pago.ciclo || ''}"`,
        `"${Number(pago.monto || 0).toFixed(2)}"`,
        `"${pago.fechaVencimiento || ''}"`,
        `"${pago.estado || ''}"`
    ].join(","));

    const contenidoCSV = [encabezados.join(","), ...filas].join("\n");
    const blob = new Blob([contenidoCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    
    link.setAttribute("href", url);
    link.setAttribute("download", `reporte_pagos_${new Date().toLocaleDateString().replace(/\//g, '-')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// --- LÓGICA DE COBROS ---
async function listarFechasCobro() {
    const tbody = document.getElementById('tabla-fechas-cobro');
    if (!tbody) return;
    
    const snapshot = await getDocs(cobrosRef);
    tbody.innerHTML = '';
    snapshot.forEach((doc) => {
        const data = doc.data();
        tbody.innerHTML += `<tr><td>${data.descripcion}</td><td>$${Number(data.monto).toFixed(2)}</td><td>${data.ultimoPago || 'N/A'}</td><td>${data.proximoVence}</td></tr>`;
    });
}

async function guardarCobro(datos) {
    try {
        await addDoc(cobrosRef, datos);
        await propagarHistorial(datos);
        await cargarHistorialAdmin();
        alert("Ciclo creado y propagado.");
    } catch (e) { alert("Error al guardar."); }
}

async function propagarHistorial(datos) {
    const residentes = await getDocs(residentesRef);
    const promesas = residentes.docs.map(resDoc => {
        const resData = resDoc.data();
        return addDoc(pagosHistorialRef, {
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

window.guardarCobro = guardarCobro;