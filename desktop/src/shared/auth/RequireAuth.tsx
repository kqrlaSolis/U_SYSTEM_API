import { ITLoader } from '@axzydev/axzy_ui_system';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { ChangePasswordPath, LoginPath, type LoginRedirectState } from './AuthPaths';

export interface RequireAuthProps {
  children: ReactNode;
}

// Guarda de rutas: exige sesión, espera la restauración y fuerza el cambio de
// contraseña del primer ingreso antes de dejar entrar al resto de la app.
export function RequireAuth({ children }: RequireAuthProps) {
  const Auth = useAuth();
  const Location = useLocation();

  if (Auth.IsLoading) {
    return (
      <div className="USystemCentered">
        <ITLoader size="lg" />
      </div>
    );
  }

  if (!Auth.IsAuthenticated) {
    // Cierre voluntario: el siguiente ingreso empieza en el inicio, sin recordar la ruta
    if (Auth.EndedSession?.IsExplicit === true) {
      return <Navigate to={LoginPath} replace />;
    }

    // Sesión expirada: se recuerda la ruta, pero solo para el mismo usuario
    const State: LoginRedirectState = {
      From: Location.pathname,
      FromUserId: Auth.EndedSession?.UserId ?? null,
    };

    return <Navigate to={LoginPath} replace state={State} />;
  }

  if (Auth.MustChangePassword && Location.pathname !== ChangePasswordPath) {
    return <Navigate to={ChangePasswordPath} replace />;
  }

  return <>{children}</>;
}
