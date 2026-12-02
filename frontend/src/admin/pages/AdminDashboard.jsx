import { useEffect, useState } from 'react'
import { FaBook, FaCheckCircle, FaClock, FaShoppingBag, FaUsers } from 'react-icons/fa'
import AdminHeader from '../components/AdminHeader'
import AdminSidebar from '../components/AdminSidebar'
import {
  getAdminBooksAPI,
  getAdminDashboardAPI,
  getAdminUsersAPI,
} from '../../services/allAPI'
import { getApiErrorMessage } from '../../api/apiService'

function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let active = true
    const loadStats = async () => {
      setLoading(true)
      setError('')
      try {
        const dashRes = await getAdminDashboardAPI()
        if (!active) return
        if (dashRes?.status === 200 && dashRes?.data) {
          const d = dashRes.data.stats || dashRes.data
          setStats({
            totalUsers: d.totalUsers ?? d.usersCount ?? 0,
            totalBooks: d.totalBooks ?? d.booksCount ?? 0,
            pendingBooks: d.pendingBooks ?? d.pendingCount ?? 0,
            approvedBooks: d.approvedBooks ?? d.approvedCount ?? 0,
            soldBooks: d.soldBooks ?? d.soldCount ?? 0,
          })
          return
        }

        const [booksRes, usersRes] = await Promise.all([
          getAdminBooksAPI(),
          getAdminUsersAPI(),
        ])
        if (!active) return

        if (booksRes?.status === 200 && usersRes?.status === 200) {
          const books = Array.isArray(booksRes.data)
            ? booksRes.data
            : booksRes.data?.books || []
          const users = Array.isArray(usersRes.data)
            ? usersRes.data
            : usersRes.data?.users || []

          setStats({
            totalUsers: users.length,
            totalBooks: books.length,
            pendingBooks: books.filter((b) => (b.status || '').toLowerCase() === 'pending').length,
            approvedBooks: books.filter((b) => (b.status || '').toLowerCase() === 'approved').length,
            soldBooks: books.filter(
              (b) => (b.status || '').toLowerCase() === 'sold' || Boolean(b.boughtBy)
            ).length,
          })
        } else {
          setStats(null)
          setError(
            getApiErrorMessage(
              dashRes?.status === 404 ? booksRes : dashRes,
              'Unable to fetch admin dashboard statistics from the server.'
            )
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadStats()
    return () => {
      active = false
    }
  }, [reloadTick])

  const cards = stats
    ? [
        {
          label: 'Total Users',
          value: stats.totalUsers,
          icon: <FaUsers className='text-3xl text-blue-700' />,
          bg: 'bg-blue-50 border-blue-200',
        },
        {
          label: 'Total Books',
          value: stats.totalBooks,
          icon: <FaBook className='text-3xl text-indigo-700' />,
          bg: 'bg-indigo-50 border-indigo-200',
        },
        {
          label: 'Pending Books',
          value: stats.pendingBooks,
          icon: <FaClock className='text-3xl text-yellow-600' />,
          bg: 'bg-yellow-50 border-yellow-200',
        },
        {
          label: 'Approved Books',
          value: stats.approvedBooks,
          icon: <FaCheckCircle className='text-3xl text-green-700' />,
          bg: 'bg-green-50 border-green-200',
        },
        {
          label: 'Sold Books',
          value: stats.soldBooks,
          icon: <FaShoppingBag className='text-3xl text-purple-700' />,
          bg: 'bg-purple-50 border-purple-200',
        },
      ]
    : []

  return (
    <>
      <AdminHeader />
      <div className='grid grid-cols-1 md:grid-cols-5 gap-2'>
        <div className='md:col-span-1'>
          <AdminSidebar />
        </div>
        <main className='md:col-span-4 p-6 sm:p-8'>
          <h1 className='text-3xl font-bold mb-6'>Admin Dashboard</h1>

          {loading ? (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className='h-32 bg-gray-100 rounded-lg animate-pulse' />
              ))}
            </div>
          ) : error ? (
            <div className='bg-red-50 border border-red-200 rounded-lg p-6 text-center max-w-2xl'>
              <p className='text-red-700 font-medium'>{error}</p>
              <button
                type='button'
                onClick={() => setReloadTick((t) => t + 1)}
                className='mt-4 bg-black text-white px-4 py-2 rounded cursor-pointer'
              >
                Retry
              </button>
            </div>
          ) : (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
              {cards.map((card) => (
                <div
                  key={card.label}
                  className={`border rounded-lg p-6 shadow-sm flex items-center justify-between ${card.bg}`}
                >
                  <div>
                    <p className='text-sm font-semibold text-gray-600 uppercase tracking-wide'>
                      {card.label}
                    </p>
                    <p className='text-3xl font-bold text-gray-900 mt-2'>{card.value}</p>
                  </div>
                  <div className='p-3 bg-white rounded-full shadow-xs'>{card.icon}</div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </>
  )
}

export default AdminDashboard
