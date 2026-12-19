import React, { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'
import { Routes, Route, Navigate } from 'react-router-dom'
import Add from './pages/Add'
import List from './pages/List'
import Orders from './pages/Orders'
import Artisans from './pages/Artisans'
import Profile from './pages/Profile'
import Login from './components/Login'
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export const backendUrl = import.meta.env.VITE_BACKEND_URL
export const currency = '₹'

// The backend answers "log in again" when a token is missing, expired or no longer valid
// (this also happens once for admins who were signed in before the role-based update).
// We sign the user out automatically instead of leaving a half-working screen.
//
// This is registered ONCE when the file loads, not inside a component effect: React runs a
// page's effects before App's, so a page's very first request (e.g. the product list) would
// otherwise be sent before the listener existed and its "session ended" reply would be missed.
let onSessionEnded = null;
axios.interceptors.response.use((response) => {
  const message = response.data?.message;
  if (response.data?.success === false && typeof message === 'string' && /log in again/i.test(message)) {
    onSessionEnded?.();
  }
  return response;
});

const App = () => {

  // Two roles use this panel: 'admin' (KalaSetu team) and 'artisan' (sellers).
  // The role here only decides which screens are SHOWN. The backend checks the token
  // on every request, so changing it in the browser gives no extra access.
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [role, setRole] = useState(localStorage.getItem('role') || '');
  const [artisan, setArtisan] = useState(null);

  const loggedIn = token !== '' && (role === 'admin' || role === 'artisan');

  useEffect(() => {
    localStorage.setItem('token', token);
    localStorage.setItem('role', role);
  }, [token, role]);

  const login = ({ token: newToken, role: newRole, artisan: newArtisan }) => {
    setToken(newToken);
    setRole(newRole);
    setArtisan(newArtisan || null);
  };

  const logout = useCallback(() => {
    setToken('');
    setRole('');
    setArtisan(null);
  }, []);

  // Tell the module-level listener (below) what to do when a session ends
  useEffect(() => {
    onSessionEnded = () => {
      logout();
      toast.info('Your session has ended. Please sign in again.', { toastId: 'session-ended' });
    };
    return () => { onSessionEnded = null; };
  }, [logout]);

  // Artisans: load the latest profile (status can change when the admin reviews it)
  const refreshArtisan = useCallback(async () => {
    try {
      const response = await axios.get(backendUrl + '/api/artisan/me', { headers: { token } });
      if (response.data.success) setArtisan(response.data.artisan);
    } catch (error) {
      console.log(error);
    }
  }, [token]);

  useEffect(() => {
    if (loggedIn && role === 'artisan') refreshArtisan();
  }, [loggedIn, role, refreshArtisan]);

  const home = role === 'admin' ? '/list' : '/profile';

  return (
    <div className='bg-gray-50 min-h-screen'>
      <ToastContainer />
      {!loggedIn
        ? <Login onLogin={login} />
        :
        <>
          <Navbar role={role} artisanName={artisan?.name} onLogout={logout} />
          <hr />
          <div className='flex w-full'>
            <Sidebar role={role} />
            <div className='w-[70%] mx-auto ml-[max(5vw,25px)] my-8 text-gray-600 text-base'>

              {role === 'artisan' && artisan?.status === 'pending' && (
                <div
                  className='mx-6 mb-2 rounded-xl px-4 py-3 text-xs leading-relaxed'
                  style={{ background: '#fefce8', border: '1px solid #fde68a', color: '#854d0e' }}
                >
                  ⏳ Your profile is awaiting verification by the KalaSetu team. You can complete your
                  profile now. You will be able to publish products once it is approved.
                </div>
              )}

              <Routes>
                <Route path='/add' element={<Add token={token} role={role} artisan={artisan} />} />
                <Route path='/list' element={<List token={token} role={role} />} />
                <Route path='/orders' element={<Orders token={token} role={role} />} />
                {role === 'admin' && <Route path='/artisans' element={<Artisans token={token} />} />}
                {role === 'artisan' && (
                  <Route
                    path='/profile'
                    element={<Profile token={token} artisan={artisan} setArtisan={setArtisan} refreshArtisan={refreshArtisan} />}
                  />
                )}
                <Route path='*' element={<Navigate to={home} replace />} />
              </Routes>
            </div>
          </div>
        </>
      }

    </div>
  )
}

export default App
