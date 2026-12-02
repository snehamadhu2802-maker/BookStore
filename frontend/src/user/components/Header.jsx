import { useEffect, useRef, useState } from 'react'
import { FaFacebookF, FaInstagram, FaPowerOff, FaTachometerAlt, FaTwitter, FaUser } from 'react-icons/fa'
import { IoMenu } from 'react-icons/io5'
import { FaGear } from 'react-icons/fa6'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/useAuth'
import { getImageUrl } from '../../api/apiService'

const DEFAULT_AVATAR =
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQUKHnOkuqujsWp2xnfsHSpEkfeTHs5AASRlLpHOq7Jgg&s=10'

function Header() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [toggle, setToggle] = useState(false)
  const [dropDown, setDropDown] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropDown(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const handleLogout = () => {
    setDropDown(false)
    setToggle(false)
    logout()
    toast.info('Logged out successfully.')
    navigate('/login')
  }

  const avatarSrc = getImageUrl(user?.picture || user?.profilePic, DEFAULT_AVATAR)
  const profilePath = `/profile/${user?._id || 'me'}`

  const navLinkClass = ({ isActive }) =>
    `block md:mx-4 py-1.5 md:py-0 transition hover:text-yellow-400 ${
      isActive ? 'text-yellow-400 font-semibold' : ''
    }`

  return (
    <header>
      {/* Header Top part */}
      <div className='grid grid-cols-2 md:grid-cols-3 items-center px-5 py-4 max-w-7xl mx-auto'>
        {/* logo */}
        <Link to='/' className='flex items-center w-fit'>
          <img
            width='50'
            height='50'
            src='https://w7.pngwing.com/pngs/391/829/png-transparent-diwan-bookstore-logo-publishing-book-angle-text-reading-thumbnail.png'
            alt='BookStore Logo'
          />
          <span className='text-2xl font-bold ms-2 md:hidden'>BOOKSTORE</span>
        </Link>

        {/* title */}
        <div className='md:flex justify-center items-center hidden'>
          <Link to='/' className='text-3xl font-bold tracking-wide'>
            BOOKSTORE
          </Link>
        </div>

        {/* social + login/profile */}
        <div className='flex justify-end items-center gap-3'>
          <div className='hidden md:flex items-center gap-3 text-gray-700'>
            <a href='#instagram' aria-label='Instagram' className='hover:text-black'>
              <FaInstagram />
            </a>
            <a href='#twitter' aria-label='Twitter' className='hover:text-black'>
              <FaTwitter />
            </a>
            <a href='#facebook' aria-label='Facebook' className='hover:text-black'>
              <FaFacebookF />
            </a>
          </div>

          {/* desktop login / profile dropdown */}
          <div className='hidden md:block relative' ref={dropdownRef}>
            {!isAuthenticated ? (
              <Link
                to='/login'
                className='border border-black rounded px-3 py-1.5 ms-2 flex items-center hover:bg-black hover:text-white transition'
              >
                <FaUser className='me-1.5' /> Login
              </Link>
            ) : (
              <div>
                <button
                  type='button'
                  onClick={() => setDropDown((prev) => !prev)}
                  aria-label='Account menu'
                  className='shadow-sm rounded-full p-0.5 hover:bg-gray-100 border border-gray-200 cursor-pointer flex items-center'
                >
                  <img
                    className='w-10 h-10 rounded-full object-cover'
                    src={avatarSrc}
                    alt={user?.username || 'Profile'}
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_AVATAR
                    }}
                  />
                </button>
                {dropDown && (
                  <div className='absolute right-0 z-30 mt-2 w-48 bg-white shadow-lg rounded-md ring-1 ring-black/10 p-1.5'>
                    <div className='px-3 py-2 border-b border-gray-100'>
                      <p className='text-sm font-semibold text-gray-900 truncate'>
                        {user?.username || 'User'}
                      </p>
                      <p className='text-xs text-gray-500 truncate'>{user?.email}</p>
                    </div>
                    <Link
                      to={profilePath}
                      onClick={() => setDropDown(false)}
                      className='flex items-center text-gray-700 hover:bg-gray-100 rounded text-sm px-3 py-2 mt-1'
                    >
                      <FaGear className='me-2' /> Profile
                    </Link>
                    {isAdmin && (
                      <Link
                        to='/admin'
                        onClick={() => setDropDown(false)}
                        className='flex items-center text-gray-700 hover:bg-gray-100 rounded text-sm px-3 py-2'
                      >
                        <FaTachometerAlt className='me-2' /> Admin Panel
                      </Link>
                    )}
                    <button
                      type='button'
                      onClick={handleLogout}
                      className='w-full flex items-center text-red-600 hover:bg-red-50 rounded text-sm px-3 py-2 cursor-pointer'
                    >
                      <FaPowerOff className='me-2' /> Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation part */}
      <nav className='bg-black w-full px-4 py-3 text-white md:flex justify-center items-center'>
        {/* mobile menu button & auth */}
        <div className='flex justify-between items-center text-xl md:hidden'>
          <button
            type='button'
            onClick={() => setToggle((prev) => !prev)}
            aria-label='Toggle navigation menu'
            className='p-1 cursor-pointer'
          >
            <IoMenu className='text-2xl' />
          </button>

          {!isAuthenticated ? (
            <Link
              to='/login'
              className='border border-white rounded px-3 py-1 text-base flex items-center hover:bg-white hover:text-black transition'
            >
              <FaUser className='me-1.5' /> Login
            </Link>
          ) : (
            <div className='flex items-center gap-3 text-sm'>
              <Link
                to={profilePath}
                onClick={() => setToggle(false)}
                className='flex items-center gap-1.5 hover:text-yellow-400'
              >
                <img
                  className='w-7 h-7 rounded-full object-cover border border-white/50'
                  src={avatarSrc}
                  alt={user?.username || 'Profile'}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_AVATAR
                  }}
                />
                <span>Profile</span>
              </Link>
              <button
                type='button'
                onClick={handleLogout}
                className='border border-red-400 text-red-300 rounded px-2.5 py-1 flex items-center hover:bg-red-600 hover:text-white cursor-pointer'
              >
                <FaPowerOff className='me-1' /> Logout
              </button>
            </div>
          )}
        </div>

        <ul className={`${toggle ? 'flex flex-col mt-3 pt-2 border-t border-gray-800' : 'hidden'} md:flex md:flex-row md:mt-0 md:pt-0 md:border-0`}>
          <li>
            <NavLink to='/' onClick={() => setToggle(false)} className={navLinkClass}>
              HOME
            </NavLink>
          </li>
          <li>
            <NavLink to='/books' onClick={() => setToggle(false)} className={navLinkClass}>
              BOOKS
            </NavLink>
          </li>
          <li>
            <NavLink to='/contact' onClick={() => setToggle(false)} className={navLinkClass}>
              CONTACT
            </NavLink>
          </li>
          {isAdmin && (
            <li className='md:hidden'>
              <NavLink to='/admin' onClick={() => setToggle(false)} className={navLinkClass}>
                ADMIN DASHBOARD
              </NavLink>
            </li>
          )}
        </ul>
      </nav>
    </header>
  )
}

export default Header
