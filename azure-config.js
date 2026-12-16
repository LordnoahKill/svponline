// azure-config.js - Configuración específica para Azure Blob Storage

// Configuración de CORS para Azure
const AZURE_CONFIG = {
    // Headers CORS para Azure Blob Storage
    corsHeaders: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
        'Access-Control-Max-Age': '86400'
    },
    
    // Configuración de timeout para Azure
    timeouts: {
        fetch: 30000, // 30 segundos
        retry: 5000,  // 5 segundos entre reintentos
        maxRetries: 3
    },
    
    // URLs de la API de Telegram
    telegramAPI: {
        baseURL: 'https://api.telegram.org',
        endpoints: {
            sendMessage: '/sendMessage',
            getUpdates: '/getUpdates'
        }
    }
};

// Función para hacer peticiones con retry automático
async function fetchWithRetry(url, options = {}, retries = AZURE_CONFIG.timeouts.maxRetries) {
    const defaultOptions = {
        ...options,
        headers: {
            ...AZURE_CONFIG.corsHeaders,
            ...options.headers
        },
        timeout: AZURE_CONFIG.timeouts.fetch
    };

    for (let i = 0; i < retries; i++) {
        try {
            console.log(`Intento ${i + 1}/${retries} para: ${url}`);
            
            const response = await fetch(url, defaultOptions);
            
            if (response.ok) {
                return response;
            } else {
                console.warn(`Intento ${i + 1} falló con status: ${response.status}`);
                if (i === retries - 1) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
            }
        } catch (error) {
            console.error(`Error en intento ${i + 1}:`, error);
            if (i === retries - 1) {
                throw error;
            }
            // Esperar antes del siguiente intento
            await new Promise(resolve => setTimeout(resolve, AZURE_CONFIG.timeouts.retry));
        }
    }
}

// Función para verificar si estamos en Azure
function isAzureEnvironment() {
    return window.location.hostname.includes('blob.core.windows.net') || 
           window.location.protocol === 'https:';
}

// Log de información del entorno
console.log('=== INFORMACIÓN DEL ENTORNO ===');
console.log('Hostname:', window.location.hostname);
console.log('Protocol:', window.location.protocol);
console.log('Es Azure:', isAzureEnvironment());
console.log('User Agent:', navigator.userAgent);
console.log('================================');