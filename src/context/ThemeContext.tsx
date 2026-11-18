import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';

type Tema = 'light' | 'dark';

interface ThemeContextType {
  tema: Tema;
  alternarTema: () => void;
}

const STORAGE_KEY = 'dary-nails-tema';
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function obtenerTemaInicial(): Tema {
  try {
    const guardado = window.localStorage.getItem(STORAGE_KEY);
    if (guardado === 'light' || guardado === 'dark') return guardado;
  } catch {
    // Si el navegador bloquea localStorage, el cambio seguirá funcionando en sesión.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(obtenerTemaInicial);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = tema;
    document.documentElement.style.colorScheme = tema;
    try {
      window.localStorage.setItem(STORAGE_KEY, tema);
    } catch {
      // La preferencia no será persistente si el almacenamiento está bloqueado.
    }
  }, [tema]);

  return (
    <ThemeContext.Provider value={{ tema, alternarTema: () => setTema((actual) => actual === 'light' ? 'dark' : 'light') }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const contexto = useContext(ThemeContext);
  if (!contexto) throw new Error('useTheme debe usarse dentro de ThemeProvider');
  return contexto;
}
