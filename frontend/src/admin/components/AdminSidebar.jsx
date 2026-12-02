import { FaChartBar, FaCog, FaDatabase } from 'react-icons/fa'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { getImageUrl } from '../../api/apiService'

const DEFAULT_ADMIN_AVATAR =
  'https://png.pngtree.com/png-clipart/20230927/original/pngtree-man-avatar-image-for-profile-png-image_13001882.png'

function AdminSidebar() {
  const { user } = useAuth()
  const avatarSrc = getImageUrl(user?.picture || user?.profilePic, DEFAULT_ADMIN_AVATAR)

  const linkClass = ({ isActive }) =>
    `flex items-center px-4 py-2.5 rounded-md w-full transition ${
      isActive
        ? 'bg-blue-950 text-white font-semibold shadow-sm'
        : 'text-gray-800 hover:bg-blue-200'
    }`

  return (
    <aside className='bg-blue-100 md:min-h-screen h-fit py-8 px-4'>
      {/* image */}
      <div className='flex justify-center'>
        <img
          className='w-32 h-32 md:w-36 md:h-36 rounded-full object-cover border-4 border-white shadow'
          src={avatarSrc}
          alt={user?.username || 'Admin'}
          onError={(e) => {
            e.currentTarget.src = DEFAULT_ADMIN_AVATAR
          }}
        />
      </div>

      {/* name */}
      <h3 className='text-xl font-bold mt-4 mb-1 text-center'>{user?.username || 'Admin'}</h3>
      {user?.email && (
        <p className='text-xs text-gray-600 text-center truncate px-2'>{user.email}</p>
      )}

      {/* links */}
      <nav className='mt-8 flex md:flex-col justify-center gap-2'>
        <NavLink to='/admin' end className={linkClass}>
          <FaChartBar className='me-2 shrink-0' />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to='/admin/resources' className={linkClass}>
          <FaDatabase className='me-2 shrink-0' />
          <span>Collections</span>
        </NavLink>

        <NavLink to='/admin/settings' className={linkClass}>
          <FaCog className='me-2 shrink-0' />
          <span>Settings</span>
        </NavLink>
      </nav>
    </aside>
  )
}

export default AdminSidebar
