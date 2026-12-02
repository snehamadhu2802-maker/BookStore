import { useEffect, useState } from 'react'
import Header from '../components/Header'
import { FaCheckCircle, FaEnvelope, FaPowerOff } from 'react-icons/fa'
import Edit from '../components/Edit'
import UploadBook from '../components/UploadBook'
import BookStatus from '../components/BookStatus'
import Purchase from '../components/Purchase'
import { useAuth } from '../../context/useAuth'
import { getUserProfileAPI } from '../../services/allAPI'
import { getImageUrl } from '../../api/apiService'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'

const DEFAULT_AVATAR =
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQUKHnOkuqujsWp2xnfsHSpEkfeTHs5AASRlLpHOq7Jgg&s=10'

function Profile() {
  const { user, updateUser, logout } = useAuth()
  const navigate = useNavigate()
  const [currentTab, setCurrentTab] = useState(1)
  const [profileLoading, setProfileLoading] = useState(false)
  const [bookRefreshKey, setBookRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    const fetchProfile = async () => {
      setProfileLoading(true)
      try {
        const result = await getUserProfileAPI()
        if (!active) return
        if (result?.status === 200 && result?.data) {
          const freshUser = result.data.user || result.data
          if (freshUser && (freshUser.username || freshUser.email)) {
            updateUser(freshUser)
          }
        }
      } finally {
        if (active) setProfileLoading(false)
      }
    }
    fetchProfile()
    return () => {
      active = false
    }
  }, [updateUser])

  const handleLogout = () => {
    logout()
    toast.info('Logged out successfully.')
    navigate('/login')
  }

  const avatarSrc = getImageUrl(user?.picture || user?.profilePic, DEFAULT_AVATAR)

  return (
    <>
      <Header />
      <div className='h-44 sm:h-52 bg-black w-full'></div>

      <div className='max-w-6xl mx-auto px-4 sm:px-8'>
        <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-20 sm:-mt-24'>
          <div className='flex flex-col sm:flex-row items-center sm:items-end gap-4'>
            <div className='w-36 h-36 sm:w-48 sm:h-48 rounded-full bg-white p-2 shadow-lg shrink-0'>
              <img
                className='w-full h-full rounded-full object-cover'
                src={avatarSrc}
                alt={user?.username || 'User profile'}
                onError={(e) => {
                  e.currentTarget.src = DEFAULT_AVATAR
                }}
              />
            </div>

            <div className='text-center sm:text-left pb-2'>
              <div className='flex items-center justify-center sm:justify-start gap-2'>
                <h1 className='text-2xl md:text-3xl font-bold text-gray-900'>
                  {user?.username || 'Reader'}
                </h1>
                <FaCheckCircle className='text-blue-700 shrink-0' title='Verified Account' />
              </div>
              {user?.email && (
                <p className='text-gray-600 text-sm sm:text-base flex items-center justify-center sm:justify-start gap-2 mt-1'>
                  <FaEnvelope className='text-gray-400' />
                  <span>{user.email}</span>
                </p>
              )}
              {profileLoading && (
                <p className='text-xs text-gray-400 mt-1'>Syncing profile...</p>
              )}
            </div>
          </div>

          <div className='flex items-center justify-center sm:justify-end gap-3 pb-2'>
            <Edit />
            <button
              type='button'
              onClick={handleLogout}
              className='bg-red-600 hover:bg-red-700 text-white px-3 py-2 flex items-center rounded transition cursor-pointer'
            >
              <FaPowerOff className='me-2' /> Logout
            </button>
          </div>
        </div>

        <div className='mt-6 bg-gray-50 border border-gray-200 rounded-lg p-5'>
          <h2 className='text-sm uppercase tracking-wider font-bold text-gray-500 mb-2'>Bio</h2>
          <p className='text-gray-700 text-justify leading-relaxed'>
            {user?.bio?.trim()
              ? user.bio
              : 'No bio added yet. Click Edit to update your profile details.'}
          </p>
        </div>

        {/* tabs */}
        <div className='mt-8'>
          <div className='flex flex-wrap items-center justify-center my-6 font-medium text-base sm:text-lg gap-1'>
            <button
              type='button'
              onClick={() => setCurrentTab(1)}
              className={
                currentTab === 1
                  ? 'px-4 py-3 border-gray-400 border-l border-t border-r rounded-t bg-white font-semibold cursor-pointer'
                  : 'px-4 py-3 border-gray-300 border-b text-gray-600 hover:text-black cursor-pointer'
              }
            >
              Upload Book
            </button>
            <button
              type='button'
              onClick={() => setCurrentTab(2)}
              className={
                currentTab === 2
                  ? 'px-4 py-3 border-gray-400 border-l border-t border-r rounded-t bg-white font-semibold cursor-pointer'
                  : 'px-4 py-3 border-gray-300 border-b text-gray-600 hover:text-black cursor-pointer'
              }
            >
              Upload Book Status
            </button>
            <button
              type='button'
              onClick={() => setCurrentTab(3)}
              className={
                currentTab === 3
                  ? 'px-4 py-3 border-gray-400 border-l border-t border-r rounded-t bg-white font-semibold cursor-pointer'
                  : 'px-4 py-3 border-gray-300 border-b text-gray-600 hover:text-black cursor-pointer'
              }
            >
              Purchase History
            </button>
          </div>

          {/* tab contents */}
          <div className='pb-10'>
            {currentTab === 1 && (
              <UploadBook
                onBookUploaded={() => {
                  setBookRefreshKey((k) => k + 1)
                  setCurrentTab(2)
                }}
              />
            )}
            {currentTab === 2 && <BookStatus refreshKey={bookRefreshKey} />}
            {currentTab === 3 && <Purchase />}
          </div>
        </div>
      </div>
    </>
  )
}

export default Profile
