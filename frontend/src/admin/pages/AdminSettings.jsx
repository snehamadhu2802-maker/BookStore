import { useEffect, useState } from 'react'
import { FaEye, FaEyeSlash, FaPen } from 'react-icons/fa'
import { toast } from 'react-toastify'
import AdminHeader from '../components/AdminHeader'
import AdminSidebar from '../components/AdminSidebar'
import { useAuth } from '../../context/useAuth'
import { updateAdminProfileAPI } from '../../services/allAPI'
import { getApiErrorMessage, getImageUrl } from '../../api/apiService'

const DEFAULT_ADMIN_AVATAR =
  'https://png.pngtree.com/png-clipart/20230927/original/pngtree-man-avatar-image-for-profile-png-image_13001882.png'

function AdminSettings() {
  const { user, updateUser } = useAuth()
  const [username, setUsername] = useState(user?.username || '')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(
    getImageUrl(user?.picture || user?.profilePic, DEFAULT_ADMIN_AVATAR)
  )
  const [errors, setErrors] = useState({})
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be under 5MB.')
      return
    }
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleReset = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }
    setUsername(user?.username || '')
    setPassword('')
    setConfirmPassword('')
    setSelectedFile(null)
    setPreviewUrl(getImageUrl(user?.picture || user?.profilePic, DEFAULT_ADMIN_AVATAR))
    setErrors({})
  }

  const validate = () => {
    const next = {}
    if (!username.trim()) {
      next.username = 'Username is required'
    } else if (username.trim().length < 3) {
      next.username = 'Username must be at least 3 characters'
    }

    if (password || confirmPassword) {
      if (password.length < 6) {
        next.password = 'New password must be at least 6 characters'
      }
      if (password !== confirmPassword) {
        next.confirmPassword = 'Passwords do not match'
      }
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (isUpdating || !validate()) return

    setIsUpdating(true)
    try {
      const formData = new FormData()
      formData.append('username', username.trim())
      if (password) {
        formData.append('password', password)
      }
      if (selectedFile) {
        formData.append('picture', selectedFile)
      } else if (user?.picture) {
        formData.append('picture', user.picture)
      }

      const result = await updateAdminProfileAPI(formData, {
        'Content-Type': 'multipart/form-data',
      })

      if (result?.status === 200) {
        const returned = result.data?.user || result.data
        updateUser({
          username: returned?.username ?? username.trim(),
          picture: returned?.picture ?? returned?.profilePic ?? user?.picture,
        })
        setPassword('')
        setConfirmPassword('')
        setSelectedFile(null)
        toast.success('Admin profile updated successfully!')
      } else {
        toast.error(getApiErrorMessage(result, 'Failed to update admin profile.'))
      }
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <>
      <AdminHeader />
      <div className='grid grid-cols-1 md:grid-cols-5 gap-2'>
        <div className='md:col-span-1'>
          <AdminSidebar />
        </div>
        <main className='md:col-span-4 p-5 sm:p-8'>
          <h1 className='text-3xl font-bold text-center mb-8'>Settings</h1>

          <div className='grid grid-cols-1 lg:grid-cols-2 gap-8 items-start'>
            {/* text part */}
            <div className='text-gray-800'>
              <h2 className='text-xl mb-4 font-bold'>
                Welcome, {user?.username || 'Admin'} 👋
              </h2>
              <p className='text-justify leading-relaxed'>
                This is your personal administration space where you can manage your account details, system preferences, and platform roles with ease. From here, you can update essential information such as your username, password, and profile picture – ensuring your access remains secure and personalized.
              </p>

              <h3 className='text-lg my-5 font-medium'>🔧 What You Can Manage in This Section:</h3>
              <ul className='space-y-2 text-sm sm:text-base'>
                <li>✏️ Update personal details (name, profile picture)</li>
                <li>🔐 Change or reset your password</li>
                <li>📢 Configure notification and alert preferences</li>
                <li>👥 Manage permissions based on assigned access level</li>
                <li>🧩 Customize dashboard visibility and layout</li>
              </ul>
              <p className='my-5 text-justify leading-relaxed'>
                Your profile settings help ensure your administrative tools work the way you need them to — securely, efficiently, and with complete control. 🚀📚
              </p>
            </div>

            {/* edit profile */}
            <form
              onSubmit={handleUpdate}
              className='flex justify-center items-center flex-col p-6 sm:p-8 bg-blue-100 rounded-lg shadow-sm'
            >
              <label htmlFor='adminProfile' className='relative cursor-pointer group'>
                <input
                  type='file'
                  id='adminProfile'
                  accept='image/*'
                  onChange={handleFileChange}
                  hidden
                />
                <img
                  className='w-28 h-28 rounded-full object-cover border-4 border-white shadow'
                  src={previewUrl || DEFAULT_ADMIN_AVATAR}
                  alt='Admin profile'
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_ADMIN_AVATAR
                  }}
                />
                <span className='absolute bottom-1 right-1 bg-black text-white p-2 rounded-full text-xs shadow'>
                  <FaPen />
                </span>
              </label>

              {user?.email && (
                <p className='text-sm text-gray-700 mt-3 font-medium'>{user.email}</p>
              )}

              {/* username */}
              <div className='mt-6 w-full'>
                <label className='block text-xs font-semibold text-gray-700 mb-1'>
                  Username
                </label>
                <input
                  type='text'
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder='Username'
                  className='w-full border border-gray-400 bg-white rounded p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-700'
                />
                {errors.username && (
                  <p className='text-xs text-red-600 mt-1'>{errors.username}</p>
                )}
              </div>

              {/* new password */}
              <div className='mt-4 w-full'>
                <label className='block text-xs font-semibold text-gray-700 mb-1'>
                  New Password (optional)
                </label>
                <div className='relative flex items-center'>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder='New Password'
                    autoComplete='new-password'
                    className='w-full border border-gray-400 bg-white rounded p-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-blue-700'
                  />
                  <button
                    type='button'
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className='absolute right-3 text-gray-500 cursor-pointer'
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {errors.password && (
                  <p className='text-xs text-red-600 mt-1'>{errors.password}</p>
                )}
              </div>

              {/* confirm password */}
              <div className='mt-4 w-full'>
                <label className='block text-xs font-semibold text-gray-700 mb-1'>
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder='Confirm Password'
                  autoComplete='new-password'
                  className='w-full border border-gray-400 bg-white rounded p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-700'
                />
                {errors.confirmPassword && (
                  <p className='text-xs text-red-600 mt-1'>{errors.confirmPassword}</p>
                )}
              </div>

              {/* reset and update button */}
              <div className='flex justify-end w-full pt-6 gap-3'>
                <button
                  type='button'
                  onClick={handleReset}
                  disabled={isUpdating}
                  className='bg-yellow-500 hover:bg-yellow-600 text-white px-5 py-2.5 rounded font-medium cursor-pointer transition'
                >
                  Reset
                </button>
                <button
                  type='submit'
                  disabled={isUpdating}
                  className='bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white px-5 py-2.5 rounded font-medium cursor-pointer transition'
                >
                  {isUpdating ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </>
  )
}

export default AdminSettings
