import { useState, useEffect } from 'react';

interface ThemeNames {
  dashboardTitle: string;
  myProjects: string;
}

const defaultNames: ThemeNames = {
  dashboardTitle: 'מערכת ניהול פרויקטים',
  myProjects: 'הפרויקטים שלי',
};

export const useThemeNames = () => {
  const [names, setNames] = useState<ThemeNames>(() => {
    const saved = localStorage.getItem('themeNames');
    return saved ? JSON.parse(saved) : defaultNames;
  });

  useEffect(() => {
    localStorage.setItem('themeNames', JSON.stringify(names));
  }, [names]);

  const updateNames = (newNames: Partial<ThemeNames>) => {
    setNames(prev => ({ ...prev, ...newNames }));
  };

  const resetNames = () => {
    setNames(defaultNames);
  };

  return { names, updateNames, resetNames };
};
