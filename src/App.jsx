import React from 'react';
import { AuthProvider } from './context/AuthContext';
import { ProveedorCatalogo } from './context/CatalogoContext';
import { ProveedorTickets } from './context/TicketsContext';
import AppRouter from './routes/AppRouter';

const App = () => {
  return (
    <AuthProvider>
      <ProveedorCatalogo>
        <ProveedorTickets>
          <AppRouter />
        </ProveedorTickets>
      </ProveedorCatalogo>
    </AuthProvider>
  );
};

export default App;
