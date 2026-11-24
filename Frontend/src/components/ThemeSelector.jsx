import { useTheme } from '../context/ThemeContext.jsx';

export default function ThemeSelector() {
  const { themePreference, activeTheme, changeTheme } = useTheme();

  return (
    <label className="theme-selector" title="Cambiar apariencia">
      <span className="theme-selector-icon" aria-hidden="true">
        {activeTheme === 'dark' ? '☾' : '☀'}
      </span>
      <span className="sr-only">Apariencia de la aplicación</span>
      <select
        aria-label="Apariencia de la aplicación"
        value={themePreference}
        onChange={(event) => changeTheme(event.target.value)}
      >
        <option value="system">Automático</option>
        <option value="light">Claro</option>
        <option value="dark">Oscuro</option>
      </select>
    </label>
  );
}
