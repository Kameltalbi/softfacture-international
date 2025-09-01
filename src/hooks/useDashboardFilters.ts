
import { useState, useEffect } from 'react';

export interface DashboardFilters {
  selectedYear: number;
}

export const useDashboardFilters = () => {
  const currentDate = new Date();
  
  const [filters, setFilters] = useState<DashboardFilters>({
    selectedYear: Math.max(currentDate.getFullYear(), 2025), // Ensure minimum 2025
  });

  const updateYear = (year: number) => {
    setFilters(prev => ({ ...prev, selectedYear: year }));
  };

  // Génère une liste d'années disponibles (2024 + 2025 + 3 suivantes)
  const availableYears = Array.from({ length: 5 }, (_, i) => 2024 + i);

  return {
    filters,
    updateYear,
    availableYears,
  };
};
