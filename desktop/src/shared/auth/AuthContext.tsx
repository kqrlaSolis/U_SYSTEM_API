import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AuthResponse, AuthUser } from './AuthResponse';
import { SessionService } from './SessionService';
import { AuthStorage } from './AuthStorage';
import { SessionCleanup } from './SessionCleanup';
import type { LoginRequest } from './LoginRequest';
import { HttpClient } from '../http/HttpClient';

// Cómo terminó la última sesión: decide si el login puede regresar a la ruta anterior
export interface EndedSession {
  UserId: number | null;
  IsExplicit: boolean;
}

export interface AuthContextValue {
  CurrentUser: AuthUser | null;
  EndedSession: EndedSession | null;
  IsAuthenticated: boolean;
  IsLoading: boolean;
  MustChangePassword: boolean;
  SignIn: (Request: LoginRequest) => Promise<void>;
  SignOut: () => Promise<void>;
  MarkPasswordChanged: () => void;
  ReloadCurrentUser: () => Promise<void>;
}

export interface AuthProviderProps {
  children: ReactNode;
}

// Valor por defecto: sin proveedor no hay sesión. Así usePermissions y useAuth
// se pueden usar en pruebas sin montar toda la aplicación.
const EmptyAuthValue: AuthContextValue = {
  CurrentUser: null,
  EndedSession: null,
  IsAuthenticated: false,
  IsLoading: false,
  MustChangePassword: false,
  SignIn: async () => {
    throw new Error('AuthProviderIsMissing');
  },
  SignOut: async () => undefined,
  MarkPasswordChanged: () => undefined,
  ReloadCurrentUser: async () => undefined,
};

const AuthContext = createContext<AuthContextValue>(EmptyAuthValue);

export function AuthProvider({ children }: AuthProviderProps) {
  const [CurrentUser, SetCurrentUser] = useState<AuthUser | null>(null);
  const [MustChangePassword, SetMustChangePassword] = useState(false);
  const [IsLoading, SetIsLoading] = useState(true);
  const [EndedSession, SetEndedSession] = useState<EndedSession | null>(null);
  const CurrentUserIdReference = useRef<number | null>(null);

  // Termina la sesión local: tokens, usuario y todo cache en memoria del usuario
  const ClearSession = useCallback((IsExplicit = false) => {
    AuthStorage.Clear();
    SessionCleanup.Run();
    SetEndedSession({ UserId: CurrentUserIdReference.current, IsExplicit });
    CurrentUserIdReference.current = null;
    SetCurrentUser(null);
    SetMustChangePassword(false);
  }, []);

  const ApplySession = useCallback((Response: AuthResponse) => {
    // Otro usuario entra sin pasar por el cierre: se descarta lo que quedó en memoria
    if (CurrentUserIdReference.current !== null && CurrentUserIdReference.current !== Response.User.Id) {
      SessionCleanup.Run();
    }

    AuthStorage.SetAccessToken(Response.AccessToken);
    AuthStorage.SetRefreshToken(Response.RefreshToken);
    CurrentUserIdReference.current = Response.User.Id;
    SetCurrentUser(Response.User);
    SetMustChangePassword(Response.MustChangePassword);
  }, []);

  // HttpClient consulta el token en cada petición y pide el refresh en un 401
  useEffect(() => {
    HttpClient.ConfigureAuth({
      GetAccessToken: () => AuthStorage.GetAccessToken(),
      RefreshAccessToken: async () => {
        const StoredRefreshToken = AuthStorage.GetRefreshToken();

        if (StoredRefreshToken === null) {
          return null;
        }

        try {
          const Refreshed: AuthResponse = await SessionService.RefreshAsync(StoredRefreshToken);
          AuthStorage.SetAccessToken(Refreshed.AccessToken);
          AuthStorage.SetRefreshToken(Refreshed.RefreshToken);
          CurrentUserIdReference.current = Refreshed.User.Id;
          SetCurrentUser(Refreshed.User);
          return Refreshed.AccessToken;
        } catch {
          ClearSession();
          return null;
        }
      },
    });

    return () => {
      HttpClient.ConfigureAuth(null);
    };
  }, [ClearSession]);

  // Al arrancar se intenta restaurar la sesión con el refresh token guardado
  useEffect(() => {
    let IsMounted = true;

    const RestoreSession = async () => {
      const StoredRefreshToken = AuthStorage.GetRefreshToken();

      if (StoredRefreshToken === null) {
        SetIsLoading(false);
        return;
      }

      try {
        const Refreshed: AuthResponse = await SessionService.RefreshAsync(StoredRefreshToken);

        if (!IsMounted) {
          return;
        }

        ApplySession(Refreshed);
      } catch {
        if (IsMounted) {
          ClearSession();
        }
      } finally {
        if (IsMounted) {
          SetIsLoading(false);
        }
      }
    };

    void RestoreSession();

    return () => {
      IsMounted = false;
    };
  }, [ApplySession, ClearSession]);

  // El cambio de contraseña limpia el aviso de primer ingreso
  const MarkPasswordChanged = useCallback(() => {
    SetMustChangePassword(false);
  }, []);

  // Vuelve a leer el perfil de la API (roles y permisos frescos)
  const ReloadCurrentUser = useCallback(async () => {
    const Profile = await SessionService.GetMeAsync();
    SetCurrentUser(Profile);
  }, []);

  const SignIn = useCallback(
    async (Request: LoginRequest) => {
      const Response: AuthResponse = await SessionService.LoginAsync(Request);
      ApplySession(Response);
    },
    [ApplySession],
  );

  const SignOut = useCallback(async () => {
    const StoredRefreshToken = AuthStorage.GetRefreshToken();

    try {
      if (StoredRefreshToken !== null) {
        await SessionService.LogoutAsync(StoredRefreshToken);
      }
    } catch {
      // Aunque la API falle, la sesión local se cierra
    }

    ClearSession(true);
  }, [ClearSession]);

  const Value = useMemo<AuthContextValue>(
    () => ({
      CurrentUser,
      EndedSession,
      IsAuthenticated: CurrentUser !== null,
      IsLoading,
      MustChangePassword,
      SignIn,
      SignOut,
      MarkPasswordChanged,
      ReloadCurrentUser,
    }),
    [CurrentUser, EndedSession, IsLoading, MustChangePassword, SignIn, SignOut, MarkPasswordChanged, ReloadCurrentUser],
  );

  return <AuthContext.Provider value={Value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
