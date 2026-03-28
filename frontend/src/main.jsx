import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ThemeProvider } from './contexts/ThemeContext'
import { AuthProvider } from './contexts/AuthContext'
import { TranslationProvider } from './contexts/TranslationContext'
import { GoogleOAuthProvider } from '@react-oauth/google'


const purgeCookies = () => {
  const domain = window.location.hostname;
  // Previously removing lang preference caused reload issues
  // localStorage.removeItem('doclink_lang_preference');
  localStorage.removeItem('doclink_lang_confirmed');

  const expire = 'expires=Thu, 01 Jan 1970 00:00:00 UTC';
  const paths = ['/', '/patient', '/patient/'];
  const cookies = ['googtrans', 'googtrans_bak', 'googtrans_res'];

  cookies.forEach(c => {
    paths.forEach(p => {
      document.cookie = `${c}=; ${expire}; path=${p};`;
      document.cookie = `${c}=; ${expire}; domain=.${domain}; path=${p};`;
      document.cookie = `${c}=; ${expire}; domain=${domain}; path=${p};`;
    });
  });
};
// purgeCookies(); // Disabling purge on every reload to maintain persistence

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
        <ThemeProvider>
          <TranslationProvider>
            <App />
          </TranslationProvider>
        </ThemeProvider>
      </GoogleOAuthProvider>
    </AuthProvider>
  </StrictMode>,
)
