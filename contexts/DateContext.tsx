// Este archivo se llama DateContext.tsx y define un contexto para manejar fechas seleccionadas y de calendario en una aplicación React.

import React, { createContext, ReactNode, useContext, useState } from 'react';

type DateContextType = {
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;
  calendarDate: Date;
  setCalendarDate: (date: Date) => void;
};

const DateContext = createContext<DateContextType | undefined>(undefined);

export const DateProvider = ({ children }: { children: ReactNode }) => {
  const [selectedDate, setSelectedDate] = useState(new Date()); // Fecha del Home
  const [calendarDate, setCalendarDate] = useState(new Date()); // Fecha del Calendar

  return (
    <DateContext.Provider value={{ selectedDate, setSelectedDate, calendarDate, setCalendarDate }}>
      {children}
    </DateContext.Provider>
  );
};

export const useDateContext = () => {
  const context = useContext(DateContext);
  if (!context) {
    throw new Error('useDateContext debe usarse dentro de DateProvider');
  }
  return context;
};