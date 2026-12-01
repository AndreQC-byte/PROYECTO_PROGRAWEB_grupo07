import React from 'react';
import { AuthProvider } from './context/AuthContext';
import { ProveedorTickets } from './context/TicketsContext';
import AppRouter from './routes/AppRouter';

const App = () => {
  return (
    <AuthProvider>
      <ProveedorTickets>
        <AppRouter />
      </ProveedorTickets>
    </AuthProvider>
  );
};

export default App;
