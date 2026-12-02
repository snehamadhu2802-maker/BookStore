import { useState } from 'react'
import { FaEye, FaEyeSlash, FaUserAlt } from 'react-icons/fa'
import { Link, useNavigate } from 'react-router-dom'
import { useFormik } from 'formik'
import * as Yup from 'yup'
import { googleLoginAPI, loginAPI, registerAPI } from '../services/allAPI'
import { getApiErrorMessage } from '../api/apiService'
import { toast } from 'react-toastify'
import { GoogleLogin } from '@react-oauth/google'
import { jwtDecode } from 'jwt-decode'
import { useAuth } from '../context/useAuth'

function Auth({ insideRegister = false }) {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [togglePassword, setTogglePassword] = useState(false)
  const [toggleConfirmPassword, setToggleConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const loginSchema = Yup.object({
    email: Yup.string().trim().email('Please enter a valid email address').required('Email is required'),
    password: Yup.string().required('Password is required'),
  })

  const registerSchema = Yup.object({
    username: Yup.string()
      .trim()
      .min(3, 'Username must be at least 3 characters')
      .max(30, 'Username must be at most 30 characters')
      .required('Username is required'),
    email: Yup.string().trim().email('Please enter a valid email address').required('Email is required'),
    password: Yup.string()
      .min(6, 'Password must be at least 6 characters')
      .required('Password is required'),
    confirmPassword: Yup.string()
      .oneOf([Yup.ref('password')], 'Passwords do not match')
      .required('Please confirm your password'),
  })

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: insideRegister
      ? { username: '', email: '', password: '', confirmPassword: '' }
      : { email: '', password: '' },
    validationSchema: insideRegister ? registerSchema : loginSchema,
    onSubmit: async (values, { resetForm }) => {
      if (isSubmitting) return
      setIsSubmitting(true)
      try {
        if (insideRegister) {
          const payload = {
            username: values.username.trim(),
            email: values.email.trim(),
            password: values.password,
          }
          const result = await registerAPI(payload)
          if (result?.status === 201 || result?.status === 200) {
            toast.success(result?.data?.message || 'Successfully registered! Please login.')
            resetForm()
            setTimeout(() => {
              navigate('/login')
            }, 1200)
          } else {
            toast.error(getApiErrorMessage(result, 'Registration failed. Please try again.'))
          }
        } else {
          const payload = {
            email: values.email.trim(),
            password: values.password,
          }
          const result = await loginAPI(payload)
          if (result?.status === 200 && result?.data?.token && result?.data?.user) {
            toast.success('Successfully logged in!')
            login(result.data.token, result.data.user)
            resetForm()
            const target = result.data.user.role === 'admin' ? '/admin' : '/'
            setTimeout(() => {
              navigate(target, { replace: true })
            }, 800)
          } else {
            toast.error(getApiErrorMessage(result, 'Invalid email or password.'))
          }
        }
      } finally {
        setIsSubmitting(false)
      }
    },
  })

  const handleGoogleLogin = async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      toast.error('Google authentication was cancelled or returned no credential.')
      return
    }
    if (googleLoading) return
    setGoogleLoading(true)
    try {
      const decoded = jwtDecode(credentialResponse.credential)
      const { email, name, picture } = decoded || {}
      if (!email) {
        toast.error('Could not retrieve email from Google account.')
        return
      }
      const result = await googleLoginAPI({
        credential: credentialResponse.credential,
        username: name || email.split('@')[0],
        email,
        picture: picture || '',
      })
      if (result?.status === 200 && result?.data?.token && result?.data?.user) {
        toast.success('Google login successful!')
        login(result.data.token, result.data.user)
        const target = result.data.user.role === 'admin' ? '/admin' : '/'
        setTimeout(() => {
          navigate(target, { replace: true })
        }, 800)
      } else {
        toast.error(getApiErrorMessage(result, 'Google login failed on the server.'))
      }
    } catch {
      toast.error('Failed to process Google login response.')
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <div className='w-full min-h-screen flex justify-center items-center bg-[url(/login.png)] bg-cover bg-center text-blue-950 px-4 py-8'>
      <div className='w-full max-w-md'>
        <Link to='/' className='block text-center font-bold text-3xl tracking-wide hover:opacity-80 transition'>
          BOOKSTORE
        </Link>
        <div className='w-full bg-blue-950 text-white p-6 sm:p-8 flex justify-center items-center flex-col my-5 rounded-lg shadow-xl'>
          <div className='w-20 h-20 rounded-full border-2 border-white/60 mb-4 flex justify-center items-center'>
            <FaUserAlt className='text-3xl' />
          </div>
          <h1 className='text-3xl font-semibold'>{insideRegister ? 'Register' : 'Login'}</h1>

          <form onSubmit={formik.handleSubmit} className='mt-6 w-full' noValidate>
            {/* username */}
            {insideRegister && (
              <div className='mb-4'>
                <input
                  name='username'
                  value={formik.values.username || ''}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className='bg-white p-2.5 w-full rounded text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-400'
                  type='text'
                  placeholder='Username'
                  autoComplete='username'
                />
                {formik.touched.username && formik.errors.username && (
                  <p className='mt-1 text-xs text-yellow-300'>{formik.errors.username}</p>
                )}
              </div>
            )}

            {/* email */}
            <div className='mb-4'>
              <input
                name='email'
                value={formik.values.email || ''}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                className='bg-white p-2.5 w-full rounded text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-400'
                type='email'
                placeholder='Email'
                autoComplete='email'
              />
              {formik.touched.email && formik.errors.email && (
                <p className='mt-1 text-xs text-yellow-300'>{formik.errors.email}</p>
              )}
            </div>

            {/* password */}
            <div className='mb-4'>
              <div className='relative flex items-center'>
                <input
                  name='password'
                  value={formik.values.password || ''}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className='bg-white p-2.5 pr-10 w-full rounded text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-400'
                  type={togglePassword ? 'text' : 'password'}
                  placeholder='Password'
                  autoComplete={insideRegister ? 'new-password' : 'current-password'}
                />
                <button
                  type='button'
                  onClick={() => setTogglePassword((prev) => !prev)}
                  aria-label={togglePassword ? 'Hide password' : 'Show password'}
                  className='absolute right-3 text-gray-500 hover:text-gray-700 cursor-pointer'
                >
                  {togglePassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {formik.touched.password && formik.errors.password && (
                <p className='mt-1 text-xs text-yellow-300'>{formik.errors.password}</p>
              )}
            </div>

            {/* confirm password */}
            {insideRegister && (
              <div className='mb-4'>
                <div className='relative flex items-center'>
                  <input
                    name='confirmPassword'
                    value={formik.values.confirmPassword || ''}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    className='bg-white p-2.5 pr-10 w-full rounded text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-400'
                    type={toggleConfirmPassword ? 'text' : 'password'}
                    placeholder='Confirm Password'
                    autoComplete='new-password'
                  />
                  <button
                    type='button'
                    onClick={() => setToggleConfirmPassword((prev) => !prev)}
                    aria-label={toggleConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className='absolute right-3 text-gray-500 hover:text-gray-700 cursor-pointer'
                  >
                    {toggleConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {formik.touched.confirmPassword && formik.errors.confirmPassword && (
                  <p className='mt-1 text-xs text-yellow-300'>{formik.errors.confirmPassword}</p>
                )}
              </div>
            )}

            {/* forgot password note */}
            <div className='flex justify-between items-center mb-5'>
              <p className='text-xs text-orange-300'>*Never share your password</p>
              {!insideRegister && (
                <button
                  type='button'
                  onClick={() =>
                    toast.info('Password reset is not available yet. Please contact the administrator.')
                  }
                  className='text-orange-300 text-xs underline hover:text-orange-200 cursor-pointer'
                >
                  Forgot Password
                </button>
              )}
            </div>

            {/* Login/Register Button */}
            <div className='text-center'>
              <button
                type='submit'
                disabled={isSubmitting || googleLoading}
                className='bg-green-600 hover:bg-green-700 disabled:bg-green-800 disabled:opacity-70 transition w-full py-2.5 rounded font-semibold cursor-pointer'
              >
                {isSubmitting
                  ? insideRegister
                    ? 'Registering...'
                    : 'Logging in...'
                  : insideRegister
                  ? 'Register'
                  : 'Login'}
              </button>
            </div>

            {/* google login */}
            {!insideRegister && (
              <div className='my-5 text-center'>
                <div className='flex items-center gap-3 text-xs text-blue-200'>
                  <span className='flex-1 h-px bg-blue-800'></span>
                  <span>OR</span>
                  <span className='flex-1 h-px bg-blue-800'></span>
                </div>
                <div className='mt-4 flex justify-center items-center w-full'>
                  {googleLoading ? (
                    <p className='text-sm text-blue-200'>Signing in with Google...</p>
                  ) : (
                    <GoogleLogin
                      onSuccess={handleGoogleLogin}
                      onError={() => {
                        toast.error('Google Sign-In failed or was cancelled.')
                      }}
                    />
                  )}
                </div>
              </div>
            )}

            {/* new/Already a user */}
            <div className='text-center mt-5 text-sm'>
              {insideRegister ? (
                <p className='text-blue-200'>
                  Existing User?
                  <Link to='/login' className='underline ms-2 font-semibold text-white hover:text-blue-300'>
                    Login
                  </Link>
                </p>
              ) : (
                <p className='text-blue-200'>
                  New User?
                  <Link to='/register' className='underline ms-2 font-semibold text-white hover:text-blue-300'>
                    Register
                  </Link>
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Auth
