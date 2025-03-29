// Configuración de Firebase
const firebaseConfig = {
    apiKey: "AIzaSyCFzLgNamHqEoRohPZ0-_1tLjlTJS3p_kU",
    authDomain: "climaapp-login.firebaseapp.com",
    projectId: "climaapp-login",
    storageBucket: "climaapp-login.appspot.com",
    messagingSenderId: "480518296467",
    appId: "1:480518296467:web:e923f4e6f00085c34a0e66",
    measurementId: "G-7PM6L55ZG2"
};

// Inicializa Firebase
firebase.initializeApp(firebaseConfig);

document.addEventListener('DOMContentLoaded', function() {
    // Elementos del DOM
    const elements = {
        loginBox: document.getElementById('login-box'),
        weatherContainer: document.getElementById('weather-container'),
        googleSignInBtn: document.getElementById('google-signin'),
        signOutBtn: document.getElementById('signout-btn'),
        weatherInfo: document.getElementById('weather-info'),
        userInfo: document.getElementById('user-info'),
        emailLoginForm: document.getElementById('email-login-form'),
        emailInput: document.getElementById('email'),
        passwordInput: document.getElementById('password'),
        showRegisterModal: document.getElementById('show-register-modal'),
        forgotPassword: document.getElementById('forgot-password'),
        registerModal: document.getElementById('register-modal'),
        closeModal: document.querySelector('.close-modal'),
        registerForm: document.getElementById('register-form'),
        registerEmail: document.getElementById('register-email'),
        registerPassword: document.getElementById('register-password'),
        confirmPassword: document.getElementById('confirm-password'),
        registerMessage: document.getElementById('register-message'),
        locationRequest: document.getElementById('location-request'),
        grantLocationBtn: document.getElementById('grant-location-btn'),
        denyLocationBtn: document.getElementById('deny-location-btn'),
        locationMessage: document.getElementById('location-message')
    };

    // Verificar que todos los elementos existen
    if (!validateElements(elements)) return;

    // Proveedor de Google
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.addScope('profile');
    provider.addScope('email');

    // Manejadores de eventos
    setupEventListeners(elements, provider);

    // Observador de estado de autenticación
    firebase.auth().onAuthStateChanged(handleAuthStateChange);

    // Funciones principales
    function validateElements(elements) {
        for (const [key, element] of Object.entries(elements)) {
            if (!element && key !== 'registerMessage' && key !== 'forgotPassword' && 
                key !== 'locationRequest' && key !== 'grantLocationBtn' && key !== 'denyLocationBtn' &&
                key !== 'locationMessage') {
                console.error(`Elemento no encontrado: ${key}`);
                return false;
            }
        }
        return true;
    }

    function setupEventListeners(elements, provider) {
        // Mostrar modal de registro
        elements.showRegisterModal?.addEventListener('click', (e) => {
            e.preventDefault();
            showModal(elements.registerModal);
        });

        // Cerrar modal
        elements.closeModal?.addEventListener('click', () => closeModal(elements.registerModal));

        // Cerrar modal al hacer clic fuera
        elements.registerModal?.addEventListener('click', (e) => {
            if (e.target === elements.registerModal) {
                closeModal(elements.registerModal);
            }
        });

        // Registro con email y contraseña
        elements.registerForm?.addEventListener('submit', (e) => handleRegister(e, elements));

        // Inicio de sesión con Google
        elements.googleSignInBtn?.addEventListener('click', () => {
            firebase.auth().signInWithPopup(provider)
                .then((result) => showWeatherUI(result.user, elements))
                .catch((error) => {
                    console.error('Error de autenticación con Google:', error);
                    showError('Error al iniciar sesión con Google. Intenta nuevamente.', elements.weatherInfo);
                });
        });

        // Cierre de sesión
        elements.signOutBtn?.addEventListener('click', () => {
            firebase.auth().signOut()
                .catch((error) => {
                    console.error('Error al cerrar sesión:', error);
                    showError('Error al cerrar sesión', elements.weatherInfo);
                });
        });

        // Inicio de sesión con email/contraseña
        elements.emailLoginForm?.addEventListener('submit', (e) => handleEmailLogin(e, elements));

        // Botones de ubicación
        elements.grantLocationBtn?.addEventListener('click', () => requestLocation(elements));
        elements.denyLocationBtn?.addEventListener('click', () => {
            elements.locationRequest?.classList.add('hidden');
            showError('La aplicación requiere acceso a tu ubicación para mostrar el clima.', elements.weatherInfo);
        });
    }

    function handleAuthStateChange(user) {
        if (user) {
            showWeatherUI(user, elements);
        } else {
            showLoginUI(elements);
        }
    }

    function handleRegister(e, elements) {
        e.preventDefault();
        const email = elements.registerEmail.value.trim();
        const password = elements.registerPassword.value.trim();
        const confirm = elements.confirmPassword.value.trim();

        // Validaciones
        if (password !== confirm) {
            showRegisterMessage('Las contraseñas no coinciden', 'error', elements.registerMessage);
            return;
        }

        if (password.length < 6) {
            showRegisterMessage('La contraseña debe tener al menos 6 caracteres', 'error', elements.registerMessage);
            return;
        }

        // Registrar usuario
        firebase.auth().createUserWithEmailAndPassword(email, password)
            .then((userCredential) => {
                showRegisterMessage('¡Registro exitoso! Redirigiendo...', 'success', elements.registerMessage);
                setTimeout(() => {
                    closeModal(elements.registerModal);
                    showWeatherUI(userCredential.user, elements);
                }, 1500);
            })
            .catch((error) => {
                console.error('Error de registro:', error);
                showRegisterMessage(error.message, 'error', elements.registerMessage);
            });
    }

    function handleEmailLogin(e, elements) {
        e.preventDefault();
        const email = elements.emailInput.value.trim();
        const password = elements.passwordInput.value.trim();
        
        if (!email || !password) {
            showError('Por favor ingresa un email y contraseña válidos', elements.weatherInfo);
            return;
        }
        
        firebase.auth().signInWithEmailAndPassword(email, password)
            .then((userCredential) => showWeatherUI(userCredential.user, elements))
            .catch((error) => {
                console.error('Error de autenticación con email:', error);
                showError(`Error al iniciar sesión: ${error.message}`, elements.weatherInfo);
            });
    }

    function showWeatherUI(user, elements) {
        elements.loginBox.classList.add('hidden');
        elements.weatherContainer.classList.remove('hidden');

        // Mostrar información del usuario
        elements.userInfo.innerHTML = `
            <div class="user-profile">
                <img src="${user.photoURL || 'https://www.gravatar.com/avatar/?d=mp'}" 
                     alt="${user.displayName || 'Usuario'}" 
                     class="user-avatar">
                <div class="user-details">
                    <h3>${user.displayName || 'Usuario'}</h3>
                    <p>${user.email || ''}</p>
                </div>
            </div>
        `;

        // Solicitar ubicación para el clima
        requestLocation(elements);
    }

    function requestLocation(elements) {
        showLoading(elements.weatherInfo, "Solicitando acceso a tu ubicación...");
        
        if (navigator.geolocation) {
            // Mostrar mensaje de solicitud de ubicación
            if (elements.locationRequest) {
                elements.locationRequest.classList.remove('hidden');
                elements.locationMessage.textContent = "Por favor, comparte tu ubicación para mostrarte el clima exacto en tu área.";
            }
            
            // Verificar permisos existentes
            if (navigator.permissions) {
                navigator.permissions.query({name: 'geolocation'})
                    .then(permissionStatus => {
                        if (permissionStatus.state === 'granted') {
                            elements.locationRequest?.classList.add('hidden');
                            getWeather(elements);
                        } else if (permissionStatus.state === 'prompt') {
                            // El navegador mostrará su propio diálogo de permisos
                        } else {
                            elements.locationRequest?.classList.add('hidden');
                            showError('Has denegado previamente los permisos de ubicación. Por favor actualiza los permisos en la configuración de tu navegador.', elements.weatherInfo);
                        }
                    })
                    .catch(() => {
                        // Navegador no soporta navigator.permissions completamente
                    });
            }
        } else {
            showError('Tu navegador no soporta geolocalización. Actualiza a una versión más reciente.', elements.weatherInfo);
        }
    }

    function showLoginUI(elements) {
        elements.loginBox.classList.remove('hidden');
        elements.weatherContainer.classList.add('hidden');
        elements.emailLoginForm.reset();
        elements.locationRequest?.classList.add('hidden');
    }

    async function getWeather(elements) {
        showLoading(elements.weatherInfo, "Obteniendo datos del clima para tu ubicación...");

        try {
            const position = await getCurrentPosition();
            const weatherData = await fetchWeatherData(position.coords.latitude, position.coords.longitude);
            displayWeather(weatherData, elements.weatherInfo);
            elements.locationRequest?.classList.add('hidden');
        } catch (error) {
            console.error('Error al obtener clima:', error);
            showError(`Error al obtener el clima: ${error.message}`, elements.weatherInfo);
        }
    }

    function getCurrentPosition() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocalización no soportada'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    // Mostrar mensaje de éxito
                    if (elements.locationMessage) {
                        elements.locationMessage.textContent = "Ubicación obtenida correctamente. Obteniendo datos del clima...";
                    }
                    resolve(position);
                },
                (error) => {
                    let errorMessage = 'Error al obtener tu ubicación';
                    switch(error.code) {
                        case error.PERMISSION_DENIED:
                            errorMessage = 'Permiso de ubicación denegado. Por favor habilita los permisos de ubicación en tu navegador.';
                            break;
                        case error.POSITION_UNAVAILABLE:
                            errorMessage = 'La información de ubicación no está disponible. Verifica tu conexión a internet o GPS.';
                            break;
                        case error.TIMEOUT:
                            errorMessage = 'La solicitud de ubicación ha expirado. Intenta nuevamente.';
                            break;
                        default:
                            errorMessage = 'Error desconocido al obtener la ubicación.';
                    }
                    reject(new Error(errorMessage));
                },
                { 
                    enableHighAccuracy: true, 
                    timeout: 15000, 
                    maximumAge: 60000 
                }
            );
        });
    }

    async function fetchWeatherData(lat, lon) {
        // En una implementación real, aquí harías la llamada a tu API de clima
        // Esta es una simulación con datos de ejemplo
        return {
            timezone: "America/Guayaquil",
            units: "metric",
            current: {
                icon_num: 6,
                weather: "Cloudy",
                temperature: 22.5,
                feels_like: 24.3,
                dew_point: 18.5,
                wind: {
                    speed: 3.2,
                    gusts: 5.7,
                    angle: 210,
                    dir: "SSW"
                },
                precipitation: {
                    total: 0
                },
                cloud_cover: 75,
                pressure: 1012,
                uv_index: 5.2,
                humidity: 65
            },
            daily: {
                day: new Date().toISOString().split('T')[0],
                icon: 14,
                summary: "Mayormente nublado con posibilidad de lluvias por la tarde.",
                all_day: {
                    temperature_min: 20.5,
                    temperature_max: 25.2,
                    wind_speed: 2.5,
                    probability: {
                        precipitation: 45
                    }
                },
                astro: {
                    sun: {
                        rise: "06:15",
                        set: "18:30"
                    }
                }
            }
        };
    }

    function displayWeather(data, weatherInfoElement) {
        const current = data.current;
        const daily = data.daily;
        
        // Mapeo de iconos numéricos a clases de Font Awesome
        const iconMap = {
            1: '<i class="fas fa-sun sunny-icon"></i>',
            2: '<i class="fas fa-cloud-sun partly-cloudy-icon"></i>',
            3: '<i class="fas fa-cloud cloudy-icon"></i>',
            4: '<i class="fas fa-smog fog-icon"></i>',
            5: '<i class="fas fa-cloud-rain drizzle-icon"></i>',
            6: '<i class="fas fa-cloud-showers-heavy rain-icon"></i>',
            7: '<i class="far fa-snowflake snow-icon"></i>',
            8: '<i class="fas fa-bolt thunderstorm-icon"></i>',
            14: '<i class="fas fa-poo-storm thunderstorm-icon"></i>'
        };

        weatherInfoElement.innerHTML = `
            <div class="weather-card">
                <div class="weather-header">
                    <h3 class="location-title"><i class="fas fa-map-marker-alt"></i> Tu ubicación actual</h3>
                    <div class="current-conditions">
                        <div class="weather-icon-container">
                            ${iconMap[current.icon_num] || iconMap[1]}
                        </div>
                        <div class="temperature-container">
                            <span class="temperature">${Math.round(current.temperature)}°C</span>
                            <span class="weather-description">${current.weather}</span>
                        </div>
                    </div>
                    <p class="weather-summary">${daily.summary}</p>
                </div>
                
                <div class="weather-details-grid">
                    <div class="weather-detail">
                        <div class="detail-icon feels-like-icon">
                            <i class="fas fa-temperature-low"></i>
                        </div>
                        <div class="detail-info">
                            <span class="detail-label">Sensación térmica</span>
                            <span class="detail-value">${Math.round(current.feels_like)}°C</span>
                        </div>
                    </div>
                    
                    <div class="weather-detail">
                        <div class="detail-icon humidity-icon">
                            <i class="fas fa-tint"></i>
                        </div>
                        <div class="detail-info">
                            <span class="detail-label">Humedad</span>
                            <span class="detail-value">${current.humidity}%</span>
                        </div>
                    </div>
                    
                    <div class="weather-detail">
                        <div class="detail-icon wind-icon">
                            <i class="fas fa-wind"></i>
                        </div>
                        <div class="detail-info">
                            <span class="detail-label">Viento</span>
                            <span class="detail-value">${current.wind.speed} m/s (${current.wind.dir})</span>
                        </div>
                    </div>
                    
                    <div class="weather-detail">
                        <div class="detail-icon pressure-icon">
                            <i class="fas fa-tachometer-alt"></i>
                        </div>
                        <div class="detail-info">
                            <span class="detail-label">Presión</span>
                            <span class="detail-value">${current.pressure} hPa</span>
                        </div>
                    </div>
                    
                    <div class="weather-detail">
                        <div class="detail-icon sunrise-icon">
                            <i class="fas fa-sun"></i>
                        </div>
                        <div class="detail-info">
                            <span class="detail-label">Amanecer</span>
                            <span class="detail-value">${daily.astro.sun.rise}</span>
                        </div>
                    </div>
                    
                    <div class="weather-detail">
                        <div class="detail-icon sunset-icon">
                            <i class="fas fa-moon"></i>
                        </div>
                        <div class="detail-info">
                            <span class="detail-label">Atardecer</span>
                            <span class="detail-value">${daily.astro.sun.set}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // Funciones auxiliares de UI
    function showModal(modalElement) {
        modalElement?.classList.add('show');
        modalElement?.classList.remove('hidden');
    }

    function closeModal(modalElement) {
        modalElement?.classList.remove('show');
        modalElement?.classList.add('hidden');
    }

    function showRegisterMessage(message, type, messageElement) {
        if (!messageElement) return;
        messageElement.textContent = message;
        messageElement.className = `message ${type}`;
        messageElement.classList.remove('hidden');
    }

    function showLoading(container, message = "Cargando...") {
        if (!container) return;
        container.innerHTML = `
            <div class="loading">
                <i class="fas fa-spinner fa-spin"></i>
                <p>${message}</p>
            </div>
        `;
    }

    function showError(message, container) {
        if (!container) return;
        container.innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-circle"></i>
                <div class="error-content">
                    <h4>Error</h4>
                    <p>${message}</p>
                    <button class="retry-btn" onclick="window.location.reload()">
                        <i class="fas fa-sync-alt"></i> Intentar nuevamente
                    </button>
                </div>
            </div>
        `;
    }

    function showMessage(message, container) {
        if (!container) return;
        container.innerHTML = `
            <div class="info-message">
                <i class="fas fa-info-circle"></i>
                <p>${message}</p>
            </div>
        `;
    }
});