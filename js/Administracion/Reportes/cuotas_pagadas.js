import { db } from '../../Firebase_BD/firebase-config.js';
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Elementos del DOM
const inputBusqueda = document.getElementById('filtro-residente-casa');
const inputFechaInicio = document.getElementById('filtro-fecha-inicio');
const inputFechaFin = document.getElementById('filtro-fecha-fin');
const btnAplicarFiltros = document.getElementById('btn-aplicar-filtros');
const btnLimpiarFiltros = document.getElementById('btn-limpiar-filtros');
const btnExportarCSV = document.getElementById('btn-exportar-csv');
const btnExportarPDF = document.getElementById('btn-exportar-pdf');
const tbody = document.getElementById('tabla-pagos-pagados');
const kpiTotalPagado = document.getElementById('kpi-total-pagado');
const kpiRegistros = document.getElementById('kpi-registros');

let filasReporte = [];
let datosPagados = []; // Variable global para exportaciones
const pagosRef = collection(db, "pagos_historial");

async function obtenerPagosPagados() {
    try {
        const querySnapshot = await getDocs(pagosRef);
        const historial = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            const estado = (data.estado || '').toLowerCase().trim();
            if (estado === 'pagado') {
                historial.push({ id: doc.id, ...data });
            }
        });
        return historial;
    } catch (error) {
        console.error("Error al obtener el historial de pagos:", error);
        return [];
    }
}

function actualizarResumen(pagados) {
    const total = pagados.reduce((acumulado, pago) => acumulado + Number(pago.monto || 0), 0);
    kpiTotalPagado.textContent = `$${total.toFixed(2)}`;
    kpiRegistros.textContent = pagados.length;
}

async function renderizarTabla() {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center">Cargando pagos...</td></tr>';
    datosPagados = await obtenerPagosPagados();
    actualizarResumen(datosPagados);

    if (datosPagados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">No hay pagos registrados.</td></tr>';
        filasReporte = [];
        return;
    }

    tbody.innerHTML = datosPagados.map(pago => {
        const casa = pago.casa || '—';
        const nombre = pago.nombre || 'Residente';
        const fecha = pago.fecha || 'N/A';
        const monto = Number(pago.monto || 0).toFixed(2);

        return `
            <tr data-casa="${casa.toLowerCase()}" data-residente="${nombre.toLowerCase()}" data-fecha="${fecha}">
                <td>${casa}</td>
                <td>${nombre}</td>
                <td>${fecha}</td>
                <td>$${monto}</td>
                <td><span class="badge badge-pagado">Pagado</span></td>
            </tr>
        `;
    }).join('');
    
    filasReporte = Array.from(tbody.querySelectorAll('tr'));
}

function aplicarFiltros() {
    const texto = inputBusqueda.value.trim().toLowerCase();
    const fechaInicioVal = inputFechaInicio.value;
    const fechaFinVal = inputFechaFin.value;

    filasReporte.forEach(fila => {
        const casa = fila.dataset.casa || '';
        const residente = fila.dataset.residente || '';
        const fPagoRaw = fila.dataset.fecha;
        
        const coincideTexto = !texto || casa.includes(texto) || residente.includes(texto);
        const coincideInicio = !fechaInicioVal || (fPagoRaw && fPagoRaw >= fechaInicioVal);
        const coincideFin = !fechaFinVal || (fPagoRaw && fPagoRaw <= fechaFinVal);

        fila.style.display = (coincideTexto && coincideInicio && coincideFin) ? '' : 'none';
    });
}

// Lógica Exportación CSV
btnExportarCSV.addEventListener('click', () => {
    const encabezados = ["Casa", "Residente", "Fecha", "Monto"];
    const filas = datosPagados.map(p => [p.casa, p.nombre, p.fecha, p.monto]);
    
    let csvContent = "data:text/csv;charset=utf-8," + [encabezados, ...filas].map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "reporte_pagos_pagados.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});

// Lógica Exportación PDF
btnExportarPDF.addEventListener('click', () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    doc.text("Reporte de Cuotas Pagadas", 14, 15);
    doc.autoTable({
        head: [['Casa', 'Residente', 'Fecha', 'Monto']],
        body: datosPagados.map(p => [p.casa, p.nombre, p.fecha, `$${p.monto}`]),
        startY: 20
    });
    doc.save('reporte_pagos_pagados.pdf');
});

btnAplicarFiltros.addEventListener('click', aplicarFiltros);
btnLimpiarFiltros.addEventListener('click', () => {
    inputBusqueda.value = '';
    inputFechaInicio.value = '';
    inputFechaFin.value = '';
    filasReporte.forEach(f => f.style.display = '');
});

document.addEventListener('DOMContentLoaded', renderizarTabla);