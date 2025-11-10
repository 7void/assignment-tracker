import React, {
  createContext,
  useCallback,
  useMemo,
  useState
} from "react";
import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserSession
} from "amazon-cognito-identity-js";
import AWS from "aws-sdk";

interface AuthContextValue {
  token: string | null;
  accessToken: string | null;
  userId: string | null;
  email: string | null;
  isTeacher: boolean;
  isStudent: boolean;
  loading: boolean;
  login: (email: string, password: string, newPassword?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ✅ Env vars
const UserPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID;
const ClientId = import.meta.env.VITE_COGNITO_APP_CLIENT_ID;

if (!UserPoolId || !ClientId) {
  console.error("[Auth] Missing Cognito env vars");
}

// ✅ Region
AWS.config.region = "eu-north-1";

// ✅ Cognito pool
const pool = new CognitoUserPool({
  UserPoolId,
  ClientId
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("idToken"));
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    localStorage.getItem("accessToken")
  );
  const [email, setEmail] = useState<string | null>(() =>
    localStorage.getItem("email")
  );
  const [loading, setLoading] = useState(false);

  // ✅ Auto-assign roles based on email (ignoring Cognito groups)
  const { isTeacher, isStudent, userId } = useMemo(() => {
    if (!email) {
      return { isTeacher: false, isStudent: false, userId: null };
    }

    const teacherEmail = "sohamb2005@gmail.com";

    return {
      isTeacher: email === teacherEmail,
      isStudent: email !== teacherEmail,
      userId: email
    };
  }, [email]);

  // ✅ Logout
  const logout = useCallback(() => {
    setToken(null);
    setAccessToken(null);
    setEmail(null);

    localStorage.removeItem("idToken");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("email");
  }, []);

  // ✅ Login
  const login = useCallback(
    (emailInput: string, password: string, newPassword?: string) => {
      setLoading(true);

      return new Promise<void>((resolve, reject) => {
        const user = new CognitoUser({ Username: emailInput, Pool: pool });
        const authDetails = new AuthenticationDetails({
          Username: emailInput,
          Password: password
        });

        user.authenticateUser(authDetails, {
          onSuccess: (session: CognitoUserSession) => {
            const id = session.getIdToken().getJwtToken();
            const access = session.getAccessToken().getJwtToken();

            // ✅ Save tokens
            setToken(id);
            setAccessToken(access);
            localStorage.setItem("idToken", id);
            localStorage.setItem("accessToken", access);

            // ✅ Save email for our custom role logic
            setEmail(emailInput);
            localStorage.setItem("email", emailInput);

            setLoading(false);
            resolve();
          },

          onFailure: (err) => {
            setLoading(false);
            reject(err);
          },

          newPasswordRequired: (userAttributes: Record<string, any>, requiredAttributes?: string[]) => {
            if (!newPassword) {
              setLoading(false);
              reject(new Error("NEW_PASSWORD_REQUIRED"));
              return;
            }

            // Cognito returns all userAttributes; sending immutable ones (like email) causes errors.
            // Only send attributes that Cognito explicitly requires, and strip known immutable ones.
            const IMMUTABLE = new Set([
              'email', 'email_verified', 'phone_number', 'phone_number_verified'
            ]);

            let attrsToSend: Record<string, any> = {};
            if (Array.isArray(requiredAttributes) && requiredAttributes.length > 0) {
              // requiredAttributes sometimes come prefixed with 'userAttributes.'
              for (const rawKey of requiredAttributes) {
                const key = rawKey.replace(/^userAttributes\./, '');
                if (!IMMUTABLE.has(key) && userAttributes && userAttributes[key] != null) {
                  attrsToSend[key] = userAttributes[key];
                }
              }
            }
            // If nothing is required, pass an empty object to avoid accidental immutable updates
            user.completeNewPasswordChallenge(newPassword, attrsToSend, {
              onSuccess: (session: CognitoUserSession) => {
                const id = session.getIdToken().getJwtToken();
                const access = session.getAccessToken().getJwtToken();

                setToken(id);
                setAccessToken(access);
                localStorage.setItem("idToken", id);
                localStorage.setItem("accessToken", access);

                setEmail(emailInput);
                localStorage.setItem("email", emailInput);

                setLoading(false);
                resolve();
              },
              onFailure: (err) => {
                setLoading(false);
                reject(err);
              }
            });
          }
        });
      });
    },
    []
  );

  const value: AuthContextValue = {
    token,
    accessToken,
    email,
    userId,
    isTeacher,
    isStudent,
    loading,
    login,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuthContext() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuthContext must be used inside AuthProvider");
  }
  return ctx;
}
