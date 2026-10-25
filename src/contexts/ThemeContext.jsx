import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => useContext(ThemeContext);

/* Identidad canónica (Magic Patterns): el prototipo es light-only, así que el
   claro es el tema de la aplicación. El CSS oscuro (.dark) y el toggle se
   conservan intactos: para volver a habilitar el oscuro por defecto, poner
   DARK_MODE_ENABLED = true (y ajustar el bootstrap de index.html). */
const DARK_MODE_ENABLED = false;

export const ThemeProvider = ({ children }) => {
  // 🔥 PREDETERMINADO: Modo claro (identidad canónica).
  const [theme, setTheme] = useState(() => {
    if (!DARK_MODE_ENABLED) return 'light';
    const savedTheme = localStorage.getItem('chactivo-theme');
    return savedTheme === 'dark' ? 'dark' : 'light';
  });

  // 🔥 APLICAR TEMA INMEDIATAMENTE al montar (antes del primer render)
  useEffect(() => {
    const root = window.document.documentElement;
    // Remover ambas clases primero
    root.classList.remove('light', 'dark');
    // Aplicar el tema actual
    root.classList.add(theme);
    // Guardar en localStorage
    localStorage.setItem('chactivo-theme', theme);
  }, [theme]);

  // 🔥 FIJAR EL TEMA CLARO al cargar la página (antes de React).
  // Mientras el modo oscuro esté deshabilitado, esto gana sobre cualquier valor
  // viejo en localStorage (la versión anterior escribía 'dark' en cada arranque,
  // así que ese valor no representaba una elección real del usuario).
  useEffect(() => {
    const root = window.document.documentElement;
    if (!DARK_MODE_ENABLED) {
      root.classList.remove('dark');
      root.classList.add('light');
    }
  }, []); // Solo ejecutar una vez al montar

  const toggleTheme = () => {
    setTheme(prevTheme => {
      const newTheme = prevTheme === 'light' ? 'dark' : 'light';
      // Guardar inmediatamente en localStorage
      localStorage.setItem('chactivo-theme', newTheme);
      return newTheme;
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
