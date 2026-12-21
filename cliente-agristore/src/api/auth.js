import axios from './axios'

// El token de Cloudflare Turnstile viaja en una cabecera para no mezclarse con los datos del formulario
const captchaHeaders = (captchaToken) => (captchaToken ? { headers: { 'cf-turnstile-response': captchaToken } } : {});

export const registerRequest = (user, captchaToken) => axios.post('/register', user, captchaHeaders(captchaToken));

// Función para el inicio de sesión
export const loginRequest = (user, captchaToken) => axios.post('/login', user, captchaHeaders(captchaToken));

// Función para verificar el token
export const verifyTokenRequest = async () => {
    try {
        const token = localStorage.getItem('token');
        console.log('Token para verificación:', !!token);
        
        const config = {
            headers: {
                Authorization: `Bearer ${token}`
            }
        };

        const response = await axios.get('/verify', config);
        console.log('Respuesta de verificación:', response.data);
        return response;
    } catch (error) {
        console.error('Error en verifyTokenRequest:', error.response?.data);
        throw error;
    }
};

export const verifyEmailRequest = async (email, code) => {
    return await axios.post(
        "/verify-email-code",
        { email, code },
        { withCredentials: true }  // Habilitar el envío de cookies
    );
};


export const getUsersRequest = async () => {

    try {
        const res = await axios.get("/users"); 
        return res.data; 
    } catch (error) {
        console.error("Error al obtener usuarios:", error);
        throw error;
    }
  
    
    // Devuelve los usuarios
  };

export const getUserRequest = (id) => axios.get(`/users/${id}`);

export const createUserRequest = (user) => axios.post("/users", user);

export const updateUserRequest = (id, user) => axios.put(`/users/${id}`, user);

export const deleteUserRequest = (id) => axios.delete(`/users/${id}`);

