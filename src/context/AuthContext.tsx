import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from 'react';
import api from '../api/api';
import type { RespuestaLogin, RespuestaPerfil, Usuario } from '../types/auth';

interface AuthContextType {
    usuario: Usuario | null;
    cargando: boolean;
    login: (correo: string, password: string) => Promise<Usuario>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [usuario, setUsuario] = useState<Usuario | null>(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        let vigente = true;
        const controller = new AbortController();

        const cargarPerfil = async () => {
            const token = localStorage.getItem('token');

            if (!token) {
                if (vigente) setCargando(false);
                return;
            }

            try {
                const { data } = await api.get<RespuestaPerfil>('/usuarios/profile', {
                    signal: controller.signal,
                });

                if (vigente) setUsuario(data.usuario);
            } catch (error: unknown) {
                if (!vigente) return;
                // Si el JWT expiró/no es válido, cerrar sesión local.
                if (isUnauthorized(error)) localStorage.removeItem('token');
                setUsuario(null);
            } finally {
                if (vigente) setCargando(false);
            }
        };

        void cargarPerfil();
        return () => {
            vigente = false;
            controller.abort();
        };
    }, []);

    const login = async (correo: string, password: string): Promise<Usuario> => {
        const { data } = await api.post<RespuestaLogin>('/usuarios/login', {
            correo,
            password,
        });

        localStorage.setItem('token', data.token);
        setUsuario(data.usuario);
        return data.usuario;
    };

    const logout = () => {
        localStorage.removeItem('token');
        setUsuario(null);
    };

    return (
        <AuthContext.Provider value={{ usuario, cargando, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

// Evitamos depender de un código HTTP si fue un error de red.
import axios from 'axios';
function isUnauthorized(error: unknown): boolean {
    return axios.isAxiosError(error) && error.response?.status === 401;
}

export const useAuth = (): AuthContextType => {
    const contexto = useContext(AuthContext);
    if (!contexto) {
        throw new Error('useAuth debe usarse dentro de AuthProvider');
    }
    return contexto;
};
