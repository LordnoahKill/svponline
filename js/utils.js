// utils.js - Funciones de utilidad

// Generar ID único de transacción
function generateTransactionId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 9);
    return `${timestamp}-${random}`;
}

// Formatear número de tarjeta
function formatearTarjeta(numero) {
    const cleaned = numero.replace(/\s/g, '');
    const grupos = cleaned.match(/.{1,4}/g);
    return grupos ? grupos.join(' ') : cleaned;
}

// Validar número de tarjeta con algoritmo de Luhn
function validarTarjeta(numero) {
    const cleaned = numero.replace(/\s/g, '');
    
    if (!/^\d+$/.test(cleaned)) return false;
    
    let sum = 0;
    let isEven = false;
    
    for (let i = cleaned.length - 1; i >= 0; i--) {
        let digit = parseInt(cleaned[i]);
        
        if (isEven) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }
        
        sum += digit;
        isEven = !isEven;
    }
    
    return sum % 10 === 0;
}

// Validar fecha de vencimiento
function validarFecha(fecha) {
    const partes = fecha.split('/');
    
    if (partes.length !== 2) return false;
    
    const mes = parseInt(partes[0]);
    const año = parseInt('20' + partes[1]);
    
    if (mes < 1 || mes > 12) return false;
    
    const hoy = new Date();
    const vencimiento = new Date(año, mes - 1);
    
    return vencimiento > hoy;
}

// Formatear fecha y hora actual
function obtenerFechaHoraActual() {
    const ahora = new Date();
    const dia = String(ahora.getDate()).padStart(2, '0');
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const año = ahora.getFullYear();
    const horas = String(ahora.getHours()).padStart(2, '0');
    const minutos = String(ahora.getMinutes()).padStart(2, '0');
    const segundos = String(ahora.getSeconds()).padStart(2, '0');
    
    return `${dia}/${mes}/${año} ${horas}:${minutos}:${segundos}`;
}

// Guardar en localStorage de forma segura
function guardarEnStorage(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
        return true;
    } catch (error) {
        console.error('Error al guardar en localStorage:', error);
        return false;
    }
}

// Obtener de localStorage
function obtenerDeStorage(clave) {
    try {
        const valor = localStorage.getItem(clave);
        return valor ? JSON.parse(valor) : null;
    } catch (error) {
        console.error('Error al leer de localStorage:', error);
        return null;
    }
}

// Limpiar localStorage
function limpiarStorage() {
    localStorage.removeItem('registroData');
    localStorage.removeItem('transactionId');
}

// Detectar tipo de tarjeta
function detectarTipoTarjeta(numero) {
    const cleaned = numero.replace(/\s/g, '');
    
    if (cleaned.startsWith('4')) return 'Visa';
    if (cleaned.startsWith('5')) return 'Mastercard';
    if (cleaned.startsWith('3')) return 'American Express';
    
    return 'Desconocida';
}

// Mostrar/ocultar loader
function mostrarLoader(mostrar = true) {
    const loader = document.querySelector('.loader-full');
    if (loader) {
        loader.style.display = mostrar ? 'flex' : 'none';
    }
}
