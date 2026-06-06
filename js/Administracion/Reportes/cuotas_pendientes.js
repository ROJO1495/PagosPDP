import { db } from '../../Firebase_BD/firebase-config.js';
import { 
    collection, 
    getDocs, 
    query, 
    where, 
    orderBy 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Elementos del DOM
const tablaPendientes = document.getElementById('tabla-cuotas-pendientes');
const kpiMontoAdeudado = document.getElementById('kpi-monto-adeudado');
const kpiCuotasPendientes = document.getElementById('kpi-cuotas-pendientes');
const btnExportarCSV = document.getElementById('btn-exportar-csv');
const btnExportarPDF = document.getElementById('btn-exportar-pdf');

let datosPendientes = []; // Variable global para exportaciones

document.addEventListener('DOMContentLoaded', async () => {
    await cargarCuotasPendientes();
});

async function cargarCuotasPendientes() {
    if (!tablaPendientes) return;
    
    tablaPendientes.innerHTML = '<tr><td colspan="6">Cargando datos...</td></tr>';

    try {
        const q = query(collection(db, "pagos_historial"), where("estado", "==", "pendiente"), orderBy("fechaVencimiento", "asc"));
        const snapshot = await getDocs(q);
        
        datosPendientes = [];
        let totalAdeudado = 0;

        snapshot.forEach((doc) => {
            const pago = doc.data();
            datosPendientes.push(pago);
            totalAdeudado += Number(pago.monto || 0);
        });

        kpiMontoAdeudado.textContent = `$${totalAdeudado.toFixed(2)}`;
        kpiCuotasPendientes.textContent = datosPendientes.length;

        renderizarTabla(datosPendientes);
    } catch (error) {
        console.error("Error al cargar:", error);
        tablaPendientes.innerHTML = '<tr><td colspan="6">Error al cargar datos.</td></tr>';
    }
}

function renderizarTabla(datos) {
    tablaPendientes.innerHTML = datos.map(pago => `
        <tr>
            <td>${pago.casa || '—'}</td>
            <td>${pago.nombre || '—'}</td>
            <td>${pago.ciclo || '—'}</td>
            <td>$${Number(pago.monto || 0).toFixed(2)}</td>
            <td>${pago.fechaVencimiento || 'N/A'}</td>
            <td><span class="badge badge-pendiente">Pendiente</span></td>
        </tr>
    `).join('');
}

// --- Lógica de Exportación ---

btnExportarCSV.addEventListener('click', () => {
    const encabezados = ["Casa", "Residente", "Ciclo", "Monto", "Fecha Vencimiento"];
    const filas = datosPendientes.map(p => [p.casa, p.nombre, p.ciclo, p.monto, p.fechaVencimiento]);
    
    let csvContent = "data:text/csv;charset=utf-8," + [encabezados, ...filas].map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "reporte_cuotas_pendientes.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});

btnExportarPDF.addEventListener('click', () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    doc.text("Reporte de Cuotas Pendientes", 14, 15);
    doc.autoTable({
        head: [['Casa', 'Residente', 'Ciclo', 'Monto', 'Vencimiento']],
        body: datosPendientes.map(p => [p.casa, p.nombre, p.ciclo, `$${p.monto}`, p.fechaVencimiento]),
        startY: 20
    });
    doc.save('reporte_cuotas_pendientes.pdf');
});