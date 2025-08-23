import React, { useState } from 'react';
import { Login } from './Login';
import { Signup } from './Signup';
import { ForgotPassword } from './ForgotPassword';

export const AuthContainer: React.FC = () => {
  const [currentView, setCurrentView] = useState<'login' | 'signup' | 'forgot'>('login');

  switch (currentView) {
    case 'login':
      return (
        <Login 
          onSwitchToSignup={() => setCurrentView('signup')}
          onForgotPassword={() => setCurrentView('forgot')}
        />
      );
    case 'signup':
      return (
        <Signup onSwitchToLogin={() => setCurrentView('login')} />
      );
    case 'forgot':
      return (
        <ForgotPassword onBackToLogin={() => setCurrentView('login')} />
      );
    default:
      return (
        <Login 
          onSwitchToSignup={() => setCurrentView('signup')}
          onForgotPassword={() => setCurrentView('forgot')}
        />
      );
  }
};