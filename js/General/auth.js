import { db } from '../Firebase_BD/firebase-config.js';
import { 
    collection, 
    query, 
    where, 
    getDocs, 
    addDoc 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// --- LÓGICA DE REGISTRO ---
const formRegister = document.getElementById('form-register');
if (formRegister) {
    formRegister.addEventListener('submit', async (e) => {
        e.preventDefault();

        const nombre = document.getElementById('reg-nombre').value;
        const apellido = document.getElementById('reg-apellido').value;
        // Estandarizamos a mayúsculas para evitar errores de búsqueda
        const casa = document.getElementById('reg-casa').value.trim().toUpperCase();
        const correo = document.getElementById('reg-correo').value;
        const password = document.getElementById('reg-password').value;
        const confirmPassword = document.getElementById('reg-confirm-password').value;

        if (password !== confirmPassword) {
            alert("Las contraseñas no coinciden.");
            return;
        }

        try {
            await addDoc(collection(db, "residentes"), {
                nombre, apellido, casa, correo, password, rol: 'residente'
            });
            alert("Registro exitoso. Ya puedes iniciar sesión.");
            window.location.href = "index.html";
        } catch (error) {
            console.error("Error al registrar:", error);
            alert("Error al conectar con el servidor.");
        }
    });
}

// --- LÓGICA DE LOGIN ---
const formLogin = document.getElementById('form-login');
if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const rol = document.getElementById('input-rol-actual').value;

        try {
            if (rol === 'residente') {
                const casa = document.getElementById('login-casa').value.trim().toUpperCase();
                const password = document.getElementById('login-password').value;
    
                if (!casa) { alert("Ingresa el número de casa."); return; }

                const q = query(collection(db, "residentes"), where("casa", "==", casa));
                const querySnapshot = await getDocs(q);
                
                let user = null;
                querySnapshot.forEach((doc) => { 
                    if (doc.data().password === password) user = { id: doc.id, ...doc.data() }; 
                });
    
                if (user) {
                    localStorage.setItem('sesion_actual', JSON.stringify(user));
                    window.location.href = "dashboard_residente.html";
                } else { 
                    alert("Credenciales incorrectas."); 
                }
            } else {
                // Admin Login
                const correoInput = document.getElementById('login-correo').value.trim().toLowerCase();
                const passwordInput = document.getElementById('login-password').value;

                if (correoInput === "admin@pagopdp.com" && passwordInput === "admin123") {
                    localStorage.setItem('sesion_actual', JSON.stringify({ rol: 'admin', correo: correoInput }));
                    window.location.href = "dashboard_admin.html";
                } else {
                    alert("Credenciales de administrador incorrectas.");
                }
            }
        } catch (e) {
            console.error(e);
            alert("Error al conectar con la base de datos.");
        }
    });
}

// Función para cambiar rol en el login
window.cambiarRol = function(rol) {
    const btnResidente = document.getElementById('btn-role-residente');
    const btnAdmin = document.getElementById('btn-role-admin');
    const groupCasa = document.getElementById('group-casa');
    const groupCorreo = document.getElementById('group-correo');
    const inputRol = document.getElementById('input-rol-actual');

    inputRol.value = rol;
    if (rol === 'admin') {
        btnAdmin.classList.add('active');
        btnResidente.classList.remove('active');
        groupCasa.classList.add('hidden');
        groupCorreo.classList.remove('hidden');
    } else {
        btnResidente.classList.add('active');
        btnAdmin.classList.remove('active');
        groupCasa.classList.remove('hidden');
        groupCorreo.classList.add('hidden');
    }
};