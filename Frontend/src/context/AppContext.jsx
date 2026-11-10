import { createContext, useContext, useMemo, useState } from 'react';

export const AppContext = createContext(null);

export function AppProvider({ children }) {
  // Estado global de aplicación. La autenticación todavía no está integrada,
  // por lo que currentUser empieza en null y queda preparado para esa parte.
  const [currentUser, setCurrentUser] = useState(null);

  const value = useMemo(() => ({
    currentUser,
    setCurrentUser
  }), [currentUser]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext debe usarse dentro de <AppProvider>.');
  return context;
}
