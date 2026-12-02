import { FaPowerOff } from 'react-icons/fa'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/useAuth'

function AdminHeader() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    toast.info('Admin logged out successfully.')
    navigate('/login')
  }

  return (
    <header>
      {/* header top */}
      <div className='flex justify-between items-center p-3 md:mx-20'>
        <Link to='/admin' className='flex items-center'>
          <img
            width='50'
            height='50'
            src='https://w7.pngwing.com/pngs/391/829/png-transparent-diwan-bookstore-logo-publishing-book-angle-text-reading-thumbnail.png'
            alt='BookStore Logo'
          />
          <h1 className='text-2xl font-bold ms-2'>BOOKSTORE</h1>
        </Link>

        <div className='flex items-center gap-3'>
          <Link
            to='/'
            className='text-sm font-medium text-gray-700 hover:text-black underline hidden sm:inline'
          >
            View Store
          </Link>
          <button
            type='button'
            onClick={handleLogout}
            className='flex items-center px-3 py-2 bg-black text-white rounded border border-black hover:bg-white hover:text-black transition cursor-pointer'
          >
            Logout <FaPowerOff className='ms-2' />
          </button>
        </div>
      </div>

      {/* header banner */}
      <div className='w-full p-3 bg-black text-white text-center text-sm sm:text-base'>
        <p>
          Welcome Admin, You are all set to manage and monitor the system. Let&apos;s get into work!
        </p>
      </div>
    </header>
  )
}

export default AdminHeader
