import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle() {
  const { tema, alternarTema } = useTheme();
  const oscuro = tema === 'dark';

  return (
    <button
      type="button"
      className="dn-theme-toggle"
      onClick={alternarTema}
      aria-label={oscuro ? 'Activar modo claro' : 'Activar modo oscuro'}
      aria-pressed={oscuro}
      title={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
    >
      <span aria-hidden="true" className="dn-theme-icon">{oscuro ? '☀' : '☾'}</span>
      <span className="dn-theme-label">{oscuro ? 'Modo claro' : 'Modo oscuro'}</span>
    </button>
  );
}
