import { useState } from 'react';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from './api/cafeApi';
import AuthPage from './components/AuthPage';
import CafeRoom from './components/CafeRoom';
import type { UserProfile } from './types';

function readStoredUser(): UserProfile | null {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const rawUser = localStorage.getItem(USER_STORAGE_KEY);
  if (!token || !rawUser) return null;

  try {
    return JSON.parse(rawUser) as UserProfile;
  } catch {
    return null;
  }
}

function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => readStoredUser());

  if (!currentUser) {
    return <AuthPage onAuthSuccess={(user) => setCurrentUser(user)} />;
  }

  return (
    <CafeRoom
      currentUser={currentUser}
      onLogout={() => setCurrentUser(null)}
    />
  );
}

export default App;
