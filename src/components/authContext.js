import { createContext, useContext } from 'react';

/** Signed-in user and sign-out action, provided by AuthGate to the app shell. */
export const AuthContext = createContext({ user: null, signOut: () => {}, error: '' });

export const useAuth = () => useContext(AuthContext);
