import './App.css'
import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

import Home from './user/pages/Home'
import Contact from './user/pages/Contact'
import Books from './user/pages/Books'
import Profile from './user/pages/Profile'
import View from './user/pages/View'

import AdminDashboard from './admin/pages/AdminDashboard'
import AdminResource from './admin/pages/AdminResource'
import AdminSettings from './admin/pages/AdminSettings'

import Auth from './pages/Auth'
import Pnf from './pages/Pnf'

import Preloader from './components/Preloader1'
import Footer from './components/Footer'
import { AdminRoute, GuestRoute, ProtectedRoute } from './components/ProtectedRoute'
import { useAuth } from './context/useAuth'

function ProfileRedirect() {
  const { user, isAuthenticated } = useAuth()
  if (!isAuthenticated) {
    return <Navigate to='/login' replace />
  }
  return <Navigate to={`/profile/${user?._id || 'me'}`} replace />
}

function App() {
  const [isLoading, setLoading] = useState(true)
  const location = useLocation()

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false)
    }, 1500)
    return () => clearTimeout(timer)
  }, [])

  const hideFooter =
    (location.pathname === '/' && isLoading) ||
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname.startsWith('/admin')

  return (
    <div className='min-h-screen flex flex-col'>
      <div className='flex-1'>
        <Routes>
          <Route path='/' element={isLoading ? <Preloader /> : <Home />} />
          <Route path='/contact' element={<Contact />} />
          <Route path='/books' element={<Books />} />
          <Route
            path='/login'
            element={
              <GuestRoute>
                <Auth key='login' />
              </GuestRoute>
            }
          />
          <Route
            path='/register'
            element={
              <GuestRoute>
                <Auth key='register' insideRegister />
              </GuestRoute>
            }
          />

          <Route path='/profile' element={<ProfileRedirect />} />
          <Route
            path='/profile/:id'
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route path='/book/:id' element={<View />} />

          <Route
            path='/admin'
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route
            path='/admin/resources'
            element={
              <AdminRoute>
                <AdminResource />
              </AdminRoute>
            }
          />
          <Route
            path='/admin/settings'
            element={
              <AdminRoute>
                <AdminSettings />
              </AdminRoute>
            }
          />

          <Route path='/*' element={<Pnf />} />
        </Routes>
      </div>

      {!hideFooter && <Footer />}
      <ToastContainer position='top-center' theme='colored' autoClose={3000} />
    </div>
  )
}

export default App
