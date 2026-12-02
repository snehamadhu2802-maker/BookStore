import { useEffect, useState } from 'react'
import { FaEye, FaEyeSlash, FaPen, FaPencilAlt } from 'react-icons/fa'
import { FaX } from 'react-icons/fa6'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/useAuth'
import { updateUserProfileAPI } from '../../services/allAPI'
import { getApiErrorMessage, getImageUrl } from '../../api/apiService'

const DEFAULT_AVATAR =
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQG3XD7iDX63JSMMZjuVpVomnpUlT4xAfsoXZjmEt4NZA&s=10'

function Edit() {
  const { user, updateUser } = useAuth()
  const [offCanvas, setOffCanvas] = useState(false)
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [errors, setErrors] = useState({})
  const [isUpdating, setIsUpdating] = useState(false)

  const syncFromUser = () => {
    setUsername(user?.username || '')
    setBio(user?.bio || '')
    setPassword('')
    setConfirmPassword('')
    setSelectedFile(null)
    setPreviewUrl(getImageUrl(user?.picture || user?.profilePic, DEFAULT_AVATAR))
    setErrors({})
  }

  const openOffCanvas = () => {
    syncFromUser()
    setOffCanvas(true)
  }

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
      toast.error('Please select a valid image file (PNG, JPG, WEBP).')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Profile image size must be under 5MB.')
      return
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const validate = () => {
    const nextErrors = {}
    if (!username.trim()) {
      nextErrors.username = 'Username is required'
    } else if (username.trim().length < 3) {
      nextErrors.username = 'Username must be at least 3 characters'
    }

    if (bio.length > 300) {
      nextErrors.bio = 'Bio must be 300 characters or fewer'
    }

    if (password || confirmPassword) {
      if (password.length < 6) {
        nextErrors.password = 'New password must be at least 6 characters'
      }
      if (password !== confirmPassword) {
        nextErrors.confirmPassword = 'Passwords do not match'
      }
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleReset = () => {
    syncFromUser()
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (isUpdating || !validate()) return

    setIsUpdating(true)
    try {
      const formData = new FormData()
      formData.append('username', username.trim())
      formData.append('bio', bio.trim())
      if (password) {
        formData.append('password', password)
      }
      if (selectedFile) {
        formData.append('picture', selectedFile)
      } else if (user?.picture) {
        formData.append('picture', user.picture)
      }

      const result = await updateUserProfileAPI(formData, {
        'Content-Type': 'multipart/form-data',
      })

      if (result?.status === 200) {
        const returnedUser = result.data?.user || result.data
        updateUser({
          username: returnedUser?.username ?? username.trim(),
          bio: returnedUser?.bio ?? bio.trim(),
          picture: returnedUser?.picture ?? returnedUser?.profilePic ?? user?.picture,
        })
        toast.success('Profile updated successfully!')
        setOffCanvas(false)
      } else {
        toast.error(getApiErrorMessage(result, 'Failed to update profile.'))
      }
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div>
      {/* button */}
      <button
        type='button'
        onClick={openOffCanvas}
        className='bg-black text-white px-3 py-2 flex items-center rounded border border-black hover:bg-white hover:text-black transition cursor-pointer'
      >
        <FaPencilAlt className='me-2' /> Edit
      </button>

      {/* off canvas */}
      {offCanvas && (
        <div className='fixed inset-0 z-50 flex'>
          <div
            className='fixed inset-0 bg-gray-900/60'
            onClick={() => setOffCanvas(false)}
          ></div>

          <div className='relative bg-white h-full w-full max-w-sm z-50 overflow-y-auto shadow-2xl flex flex-col'>
            {/* header */}
            <div className='bg-black text-white px-4 py-4 flex justify-between items-center text-xl font-semibold'>
              <h1>Update User Profile</h1>
              <button
                type='button'
                onClick={() => setOffCanvas(false)}
                aria-label='Close edit profile'
                className='p-1 hover:text-gray-300 cursor-pointer'
              >
                <FaX />
              </button>
            </div>

            {/* body */}
            <form onSubmit={handleUpdate} className='flex flex-col items-center p-5 gap-4 flex-1'>
              <label htmlFor='userProfile' className='relative cursor-pointer group my-2'>
                <input
                  type='file'
                  id='userProfile'
                  accept='image/*'
                  onChange={handleFileChange}
                  hidden
                />
                <img
                  className='w-40 h-40 rounded-full object-cover border-2 border-gray-200 shadow'
                  src={previewUrl || DEFAULT_AVATAR}
                  alt='User avatar preview'
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_AVATAR
                  }}
                />
                <span className='bg-black text-white p-2.5 rounded-full absolute bottom-2 right-2 shadow-md group-hover:bg-gray-800 transition'>
                  <FaPen className='text-sm' />
                </span>
              </label>

              {/* username */}
              <div className='w-full'>
                <label className='block text-xs font-semibold text-gray-600 mb-1'>Username</label>
                <input
                  type='text'
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder='Username'
                  className='w-full border border-gray-300 rounded p-2.5 focus:outline-none focus:ring-2 focus:ring-black'
                />
                {errors.username && (
                  <p className='text-xs text-red-600 mt-1'>{errors.username}</p>
                )}
              </div>

              {/* bio */}
              <div className='w-full'>
                <label className='block text-xs font-semibold text-gray-600 mb-1'>Bio</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder='Tell readers a bit about yourself...'
                  className='w-full border border-gray-300 rounded p-2.5 focus:outline-none focus:ring-2 focus:ring-black resize-none'
                />
                {errors.bio && <p className='text-xs text-red-600 mt-1'>{errors.bio}</p>}
              </div>

              {/* optional password change */}
              <div className='w-full pt-2 border-t border-gray-200'>
                <p className='text-xs text-gray-500 mb-2'>
                  Leave password fields empty to keep your current password.
                </p>
                <label className='block text-xs font-semibold text-gray-600 mb-1'>
                  New Password
                </label>
                <div className='relative flex items-center'>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder='New Password'
                    autoComplete='new-password'
                    className='w-full border border-gray-300 rounded p-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-black'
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

              <div className='w-full'>
                <label className='block text-xs font-semibold text-gray-600 mb-1'>
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder='Confirm Password'
                  autoComplete='new-password'
                  className='w-full border border-gray-300 rounded p-2.5 focus:outline-none focus:ring-2 focus:ring-black'
                />
                {errors.confirmPassword && (
                  <p className='text-xs text-red-600 mt-1'>{errors.confirmPassword}</p>
                )}
              </div>

              {/* reset and update button */}
              <div className='flex justify-end w-full pt-4 mt-auto gap-2'>
                <button
                  type='button'
                  onClick={handleReset}
                  disabled={isUpdating}
                  className='bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2.5 rounded font-medium cursor-pointer transition'
                >
                  Reset
                </button>
                <button
                  type='submit'
                  disabled={isUpdating}
                  className='bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white px-4 py-2.5 rounded font-medium cursor-pointer transition'
                >
                  {isUpdating ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Edit
