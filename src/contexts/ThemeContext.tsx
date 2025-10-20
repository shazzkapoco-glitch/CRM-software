import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

type Theme = 'light' | 'dark';
type ClientLayout = 'horizontal' | 'sidebar';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  clientLayout: ClientLayout;
  toggleClientLayout: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('crm-theme');
    return (saved as Theme) || 'light';
  });

  const [clientLayout, setClientLayout] = useState<ClientLayout>(() => {
    const saved = localStorage.getItem('crm-client-layout');
    return (saved as ClientLayout) || 'horizontal';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    localStorage.setItem('crm-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('crm-client-layout', clientLayout);
  }, [clientLayout]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const toggleClientLayout = () => {
    setClientLayout(prev => prev === 'horizontal' ? 'sidebar' : 'horizontal');
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, clientLayout, toggleClientLayout }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
