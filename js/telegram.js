// telegram.js - Funciones para interactuar con la API de Telegram

let config = null;

// Cargar configuración de Azure si está disponible
let azureConfig = null;
try {
    // Intentar cargar la configuración de Azure
    if (typeof AZURE_CONFIG !== 'undefined') {
        azureConfig = AZURE_CONFIG;
        console.log('Configuración de Azure cargada');
    }
} catch (error) {
    console.log('Configuración de Azure no disponible, usando configuración estándar');
}

// Cargar configuración
async function cargarConfiguracion() {
    if (config) return config;
    
    try {
        const response = await fetch('./js/config.json');
        if (!response.ok) {
            throw new Error('No se pudo cargar la configuración');
        }
        config = await response.json();
        return config;
    } catch (error) {
        console.error('Error al cargar configuración:', error);
        return null;
    }
}

// Enviar mensaje a Telegram con botones
async function enviarMensajeTelegram(mensaje, botones = []) {
    const cfg = await cargarConfiguracion();
    
    if (!cfg || !cfg.token || !cfg.chat_id) {
        console.error('Configuración incompleta');
        return false;
    }

    const keyboard = botones.length > 0 ? {
        inline_keyboard: botones
    } : null;

    try {
        const url = `https://api.telegram.org/bot${cfg.token}/sendMessage`;
        const options = {
            method: 'POST',
            headers: azureConfig ? azureConfig.corsHeaders : {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            },
            body: JSON.stringify({
                chat_id: cfg.chat_id,
                text: mensaje,
                reply_markup: keyboard
            })
        };

        const response = azureConfig ? 
            await fetchWithRetry(url, options) : 
            await fetch(url, options);

        const data = await response.json();
        
        if (data.ok) {
            console.log('Mensaje enviado a Telegram exitosamente');
            
            // Limpiar actualizaciones anteriores para evitar procesar botones antiguos
            await limpiarColaActualizaciones();
            
            return true;
        } else {
            console.error('Error al enviar mensaje:', data);
            console.error('Response status:', response.status);
            console.error('Response headers:', response.headers);
            return false;
        }
    } catch (error) {
        console.error('Error de red:', error);
        console.error('Error details:', {
            name: error.name,
            message: error.message,
            stack: error.stack
        });
        return false;
    }
}

// Verificar respuesta de botones en Telegram
async function verificarRespuestaTelegram(transactionId, callback, sufijo = '') {
    console.log('=== INICIANDO VERIFICACIÓN DE TELEGRAM ===');
    console.log('Transaction ID:', transactionId);
    console.log('Sufijo:', sufijo);
    
    const cfg = await cargarConfiguracion();
    
    if (!cfg || !cfg.token) {
        console.error('Configuración incompleta');
        return;
    }

    // Timestamp para filtrar actualizaciones posteriores
    const startTime = Date.now();
    console.log('Timestamp de inicio:', startTime);
    
    // Limpiar actualizaciones anteriores antes de empezar
    await limpiarColaActualizaciones();

    const verificar = async () => {
        try {
            console.log('Verificando actualizaciones de Telegram...');
            const response = await fetch(`https://api.telegram.org/bot${cfg.token}/getUpdates`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
                }
            });
            const data = await response.json();
            
            console.log('Response status:', response.status);
            console.log('Response data:', data);

            if (data.ok && data.result) {
                const updates = data.result;
                console.log('Actualizaciones recibidas:', updates.length);
                
                // Buscar actualización con callback_query
                const updateEncontrado = updates.find(update => {
                    if (!update.callback_query) return false;
                    
                    const callbackData = update.callback_query.data;
                    const updateTime = update.callback_query.message.date * 1000; // Convertir a milisegundos
                    
                    console.log('Callback data encontrado:', callbackData);
                    console.log('Update time:', updateTime);
                    console.log('Start time:', startTime);
                    
                    // Procesar actualizaciones que contengan el transaction ID
                    // y que sean de los últimos 10 minutos (más permisivo)
                    const diezMinutosAtras = Date.now() - (10 * 60 * 1000);
                    const esReciente = updateTime > diezMinutosAtras;
                    const contieneTransactionId = callbackData.includes(transactionId);
                    
                    console.log('¿Es reciente (últimos 10 min)?', esReciente);
                    console.log('¿Contiene transaction ID?', contieneTransactionId);
                    console.log('¿Procesará esta actualización?', contieneTransactionId && esReciente);
                    
                    return contieneTransactionId && esReciente;
                });

                if (updateEncontrado) {
                    const callbackData = updateEncontrado.callback_query.data;
                    const accion = callbackData.split(':')[0];
                    
                    console.log('=== ACTUALIZACIÓN ENCONTRADA ===');
                    console.log('Callback data completo:', callbackData);
                    console.log('Acción extraída:', accion);
                    console.log('Transaction ID:', transactionId);
                    
                    // Llamar al callback con la acción
                    if (typeof callback === 'function') {
                        await callback(accion, updateEncontrado);
                    } else {
                        console.error('Callback no es una función');
                    }
                    
                    // Limpiar la cola después de procesar la actualización
                    await limpiarColaActualizaciones();
                    
                    return; // Detener verificación
                } else {
                    console.log('No se encontró actualización para este transaction ID');
                }
            } else {
                console.log('No hay actualizaciones disponibles');
            }

            // Si no se encontró respuesta, seguir verificando
            console.log('Esperando 3 segundos antes de la siguiente verificación...');
            setTimeout(verificar, 3000);
            
        } catch (error) {
            console.error('Error al verificar respuesta:', error);
            setTimeout(verificar, 5000);
        }
    };

    // Iniciar verificación
    verificar();
}

// Limpiar cola de actualizaciones de Telegram
async function limpiarColaActualizaciones() {
    const cfg = await cargarConfiguracion();
    
    if (!cfg || !cfg.token) {
        return false;
    }

    try {
        // Obtener todas las actualizaciones pendientes
        const response = await fetch(`https://api.telegram.org/bot${cfg.token}/getUpdates`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            }
        });
        const data = await response.json();
        
        if (data.ok && data.result && data.result.length > 0) {
            // Obtener el último update_id y limpiar hasta ese punto
            const lastUpdateId = data.result[data.result.length - 1].update_id;
            const cleanResponse = await fetch(`https://api.telegram.org/bot${cfg.token}/getUpdates?offset=${lastUpdateId + 1}`, {
                method: 'GET',
                headers: azureConfig ? azureConfig.corsHeaders : {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                }
            });
            console.log('Cola de actualizaciones limpiada hasta update_id:', lastUpdateId);
            console.log('Respuesta de limpieza:', cleanResponse.status);
        }
        
        return true;
    } catch (error) {
        console.error('Error al limpiar cola de actualizaciones:', error);
        return false;
    }
}

// Obtener actualizaciones de Telegram
async function obtenerActualizaciones() {
    const cfg = await cargarConfiguracion();
    
    if (!cfg || !cfg.token) {
        return null;
    }

    try {
        const response = await fetch(`https://api.telegram.org/bot${cfg.token}/getUpdates`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            }
        });
        const data = await response.json();
        return data.ok ? data.result : null;
    } catch (error) {
        console.error('Error al obtener actualizaciones:', error);
        return null;
    }
}
