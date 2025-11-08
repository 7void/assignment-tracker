import React from 'react';
import './App.css';
import { AuthProvider } from './auth.tsx';
import { AppRouter } from './router';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
};

export default App;
