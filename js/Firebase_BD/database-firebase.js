import { db } from './firebase-config.js';
import { 
    collection, 
    getDocs, 
    doc, 
    setDoc, 
    addDoc,
    query,
    where 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// 1. Regla de negocio física (Se mantiene local o se puede llevar a Firestore si cambia seguido)
const CASAS_VALIDAS = ["A-01", "A-02", "B-05", "C-10", "123", "Eje. A-01"];

// 2. Referencia a la colección en Firestore
const residentesRef = collection(db, "residentes");

const RESIDENTE_DEFAULTS = {
    estadoPago: 'pendiente',
    monto: 0.00,
    montoOriginal: 0.00,
    montoPagadoAcumulado: 0.00,
    ultimoPago: '',
    proximoVence: ''
};

// Modificada para devolver un objeto limpio listo para Firestore
function normalizarResidente(residente) {
    const estadoPago = (residente?.estadoPago || RESIDENTE_DEFAULTS.estadoPago).toLowerCase();
    const montoBase = Number(residente?.monto ?? RESIDENTE_DEFAULTS.monto);
    const montoOriginal = Number(residente?.montoOriginal ?? montoBase);
    const montoPagadoGuardado = Number(residente?.montoPagadoAcumulado ?? NaN);

    let montoPagadoCalculado = 0;
    if (Number.isFinite(montoPagadoGuardado) && montoPagadoGuardado > 0) {
        montoPagadoCalculado = montoPagadoGuardado;
    } else if (estadoPago === 'pagado') {
        montoPagadoCalculado = montoOriginal;
    } else if (estadoPago === 'incompleto') {
        montoPagadoCalculado = Math.max(montoOriginal - montoBase, 0);
    }

    return {
        nombre: residente?.nombre || '',
        apellido: residente?.apellido || '',
        casa: residente?.casa || '',
        correo: residente?.correo || '',
        password: residente?.password || '',
        estadoPago,
        monto: montoBase,
        montoOriginal,
        montoPagadoAcumulado: Number(montoPagadoCalculado.toFixed(2)),
        ultimoPago: residente?.ultimoPago || RESIDENTE_DEFAULTS.ultimoPago,
        proximoVence: residente?.proximoVence || RESIDENTE_DEFAULTS.proximoVence
    };
}

// 3. Obtener listado de residentes actuales (Asíncrono)
export async function obtenerResidentes() {
    try {
        const querySnapshot = await getDocs(residentesRef);
        const residentes = [];
        querySnapshot.forEach((doc) => {
            // Unimos el ID autogenerado de Firestore con los datos del residente
            residentes.push({ id: doc.id, ...doc.data() });
        });
        return residentes;
    } catch (error) {
        console.error("Error obteniendo residentes de Firestore: ", error);
        return [];
    }
}

// 4. Guardar o registrar un nuevo residente
export async function agregarResidente(nuevoResidente) {
    try {
        const residenteNormalizado = normalizarResidente(nuevoResidente);
        // Validamos la casa antes de guardar
        if (!CASAS_VALIDAS.includes(residenteNormalizado.casa)) {
            throw new Error("La casa ingresada no es válida según las reglas de negocio.");
        }
        
        const docRef = await addDoc(residentesRef, residenteNormalizado);
        console.log("Residente registrado con ID: ", docRef.id);
        return docRef.id;
    } catch (error) {
        console.error("Error al agregar residente: ", error);
        throw error;
    }
}

// 5. Inicializar un usuario de prueba si la colección está vacía (Equivalente a tu inicializarDB)
export async function inicializarDBFirebase() {
    const residentesActuales = await obtenerResidentes();
    
    if (residentesActuales.length === 0) {
        console.log("La base de datos de Firestore está vacía. Creando usuario de prueba...");
        const residentePrueba = {
            nombre: "Carlos",
            apellido: "Mejía",
            casa: "A-01", 
            correo: "carlos.mejia@correo.com",
            password: "residente123",
            estadoPago: "pagado",
            monto: 0.00,
            montoOriginal: 0.00,
            montoPagadoAcumulado: 0.00,
            ultimoPago: "2025-06-05",
            proximoVence: "2025-07-05"
        };
        await agregarResidente(residentePrueba);
    }
}