import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import AdminHeader from '../components/AdminHeader'
import AdminSidebar from '../components/AdminSidebar'
import {
  deleteAdminBookAPI,
  getAdminBooksAPI,
  getAdminUsersAPI,
  updateBookStatusAPI,
} from '../../services/allAPI'
import { getApiErrorMessage, getImageUrl } from '../../api/apiService'

const FALLBACK_BOOK_IMG = 'https://mpd-biblio-covers.imgix.net/9780765334787.jpg'
const FALLBACK_USER_IMG =
  'https://png.pngtree.com/png-clipart/20230927/original/pngtree-man-avatar-image-for-profile-png-image_13001882.png'

function AdminResource() {
  const [currentTab, setCurrentTab] = useState(1)
  const [books, setBooks] = useState([])
  const [users, setUsers] = useState([])
  const [booksLoading, setBooksLoading] = useState(true)
  const [usersLoading, setUsersLoading] = useState(true)
  const [booksError, setBooksError] = useState('')
  const [usersError, setUsersError] = useState('')
  const [searchKey, setSearchKey] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [actionBookId, setActionBookId] = useState('')
  const [booksReloadTick, setBooksReloadTick] = useState(0)
  const [usersReloadTick, setUsersReloadTick] = useState(0)

  useEffect(() => {
    let active = true
    const loadBooks = async () => {
      setBooksLoading(true)
      setBooksError('')
      try {
        const result = await getAdminBooksAPI()
        if (!active) return
        if (result?.status === 200) {
          const list = Array.isArray(result.data)
            ? result.data
            : result.data?.books || []
          setBooks(list)
        } else {
          setBooks([])
          setBooksError(getApiErrorMessage(result, 'Failed to load books from server.'))
        }
      } finally {
        if (active) setBooksLoading(false)
      }
    }
    loadBooks()
    return () => {
      active = false
    }
  }, [booksReloadTick])

  useEffect(() => {
    let active = true
    const loadUsers = async () => {
      setUsersLoading(true)
      setUsersError('')
      try {
        const result = await getAdminUsersAPI()
        if (!active) return
        if (result?.status === 200) {
          const list = Array.isArray(result.data)
            ? result.data
            : result.data?.users || []
          setUsers(list)
        } else {
          setUsers([])
          setUsersError(getApiErrorMessage(result, 'Failed to load users from server.'))
        }
      } finally {
        if (active) setUsersLoading(false)
      }
    }
    loadUsers()
    return () => {
      active = false
    }
  }, [usersReloadTick])

  const filteredBooks = useMemo(() => {
    const q = searchKey.trim().toLowerCase()
    return books.filter((book) => {
      const bookStatus = (book.status || 'pending').toLowerCase()
      const matchesStatus = statusFilter === 'all' || bookStatus === statusFilter
      const matchesSearch =
        !q ||
        (book.title || '').toLowerCase().includes(q) ||
        (book.author || '').toLowerCase().includes(q) ||
        (book.category || '').toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [books, searchKey, statusFilter])

  const filteredUsers = useMemo(() => {
    const q = searchKey.trim().toLowerCase()
    return users.filter((u) => {
      if (!q) return true
      return (
        (u.username || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
      )
    })
  }, [users, searchKey])

  const handleStatusChange = async (bookId, nextStatus) => {
    if (!bookId || actionBookId) return
    setActionBookId(bookId)
    try {
      const result = await updateBookStatusAPI(bookId, nextStatus)
      if (result?.status === 200) {
        toast.success(`Book marked as ${nextStatus}.`)
        setBooks((prev) =>
          prev.map((b) => (b._id === bookId ? { ...b, status: nextStatus } : b))
        )
      } else {
        toast.error(getApiErrorMessage(result, `Failed to update book status.`))
      }
    } finally {
      setActionBookId('')
    }
  }

  const handleDeleteBook = async (bookId) => {
    if (!bookId || actionBookId) return
    setActionBookId(bookId)
    try {
      const result = await deleteAdminBookAPI(bookId)
      if (result?.status === 200) {
        toast.success('Book deleted successfully.')
        setBooks((prev) => prev.filter((b) => b._id !== bookId))
      } else {
        toast.error(getApiErrorMessage(result, 'Failed to delete book.'))
      }
    } finally {
      setActionBookId('')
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
          <h1 className='text-3xl font-bold text-center mb-6'>All Resources</h1>

          {/* tabs */}
          <div className='flex items-center justify-center my-6 font-medium text-lg'>
            <button
              type='button'
              onClick={() => setCurrentTab(1)}
              className={
                currentTab === 1
                  ? 'px-5 py-3 border-gray-400 border-l border-t border-r rounded-t bg-white font-semibold cursor-pointer'
                  : 'px-5 py-3 border-gray-300 border-b text-gray-600 cursor-pointer'
              }
            >
              Books
            </button>
            <button
              type='button'
              onClick={() => setCurrentTab(2)}
              className={
                currentTab === 2
                  ? 'px-5 py-3 border-gray-400 border-l border-t border-r rounded-t bg-white font-semibold cursor-pointer'
                  : 'px-5 py-3 border-gray-300 border-b text-gray-600 cursor-pointer'
              }
            >
              Users
            </button>
          </div>

          {/* search & filter controls */}
          <div className='flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 mb-6'>
            <input
              type='text'
              value={searchKey}
              onChange={(e) => setSearchKey(e.target.value)}
              placeholder={
                currentTab === 1
                  ? 'Search books by title, author, or category...'
                  : 'Search users by username or email...'
              }
              className='border border-gray-300 rounded p-2.5 flex-1 max-w-md focus:outline-none focus:ring-2 focus:ring-blue-700'
            />

            {currentTab === 1 && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label='Filter books by status'
                className='border border-gray-300 rounded p-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700'
              >
                <option value='all'>All Statuses</option>
                <option value='pending'>Pending</option>
                <option value='approved'>Approved</option>
                <option value='rejected'>Rejected</option>
                <option value='sold'>Sold</option>
              </select>
            )}
          </div>

          {/* Books Tab */}
          {currentTab === 1 && (
            <>
              {booksLoading ? (
                <p className='text-center text-gray-500 py-8'>Loading books...</p>
              ) : booksError ? (
                <div className='bg-red-50 border border-red-200 rounded p-6 text-center'>
                  <p className='text-red-700 font-medium'>{booksError}</p>
                  <button
                    type='button'
                    onClick={() => setBooksReloadTick((t) => t + 1)}
                    className='mt-3 bg-black text-white px-4 py-2 rounded cursor-pointer'
                  >
                    Retry
                  </button>
                </div>
              ) : filteredBooks.length === 0 ? (
                <div className='bg-gray-50 border border-gray-200 rounded p-8 text-center text-gray-600'>
                  No books found.
                </div>
              ) : (
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'>
                  {filteredBooks.map((book) => {
                    const status = (book.status || 'pending').toLowerCase()
                    const busy = actionBookId === book._id
                    const cover = getImageUrl(
                      book.imageUrl || book.uploadImg?.[0] || book.images?.[0],
                      FALLBACK_BOOK_IMG
                    )

                    return (
                      <div
                        key={book._id}
                        className='shadow rounded-lg p-4 bg-white border border-gray-100 flex flex-col justify-between'
                      >
                        <div>
                          <img
                            className='w-full h-56 object-cover rounded'
                            src={cover}
                            alt={book.title || 'Book'}
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_BOOK_IMG
                            }}
                          />
                          <div className='mt-3 text-center'>
                            <h2 className='text-blue-600 font-bold text-base'>
                              {book.author}
                            </h2>
                            <h3 className='text-lg font-semibold line-clamp-1'>
                              {book.title}
                            </h3>
                            <p className='font-bold text-red-500 mt-1'>
                              ${book.dprice ?? book.price}
                            </p>
                            <span className='inline-block mt-2 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-gray-100 text-gray-700 uppercase'>
                              {status}
                            </span>
                          </div>
                        </div>

                        <div className='mt-4 space-y-2'>
                          {status !== 'approved' && status !== 'sold' && (
                            <button
                              type='button'
                              disabled={busy}
                              onClick={() => handleStatusChange(book._id, 'approved')}
                              className='bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white py-2 px-3 rounded w-full font-medium cursor-pointer transition'
                            >
                              {busy ? 'Updating...' : 'APPROVE'}
                            </button>
                          )}
                          {status !== 'rejected' && status !== 'sold' && (
                            <button
                              type='button'
                              disabled={busy}
                              onClick={() => handleStatusChange(book._id, 'rejected')}
                              className='bg-yellow-600 hover:bg-yellow-700 disabled:opacity-60 text-white py-2 px-3 rounded w-full font-medium cursor-pointer transition'
                            >
                              {busy ? 'Updating...' : 'REJECT'}
                            </button>
                          )}
                          {status !== 'sold' && (
                            <button
                              type='button'
                              disabled={busy}
                              onClick={() => handleDeleteBook(book._id)}
                              className='bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white py-2 px-3 rounded w-full font-medium cursor-pointer transition'
                            >
                              DELETE
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}

          {/* Users Tab */}
          {currentTab === 2 && (
            <>
              {usersLoading ? (
                <p className='text-center text-gray-500 py-8'>Loading users...</p>
              ) : usersError ? (
                <div className='bg-red-50 border border-red-200 rounded p-6 text-center'>
                  <p className='text-red-700 font-medium'>{usersError}</p>
                  <button
                    type='button'
                    onClick={() => setUsersReloadTick((t) => t + 1)}
                    className='mt-3 bg-black text-white px-4 py-2 rounded cursor-pointer'
                  >
                    Retry
                  </button>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className='bg-gray-50 border border-gray-200 rounded p-8 text-center text-gray-600'>
                  No users found.
                </div>
              ) : (
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
                  {filteredUsers.map((u) => {
                    const avatar = getImageUrl(
                      u.picture || u.profilePic,
                      FALLBACK_USER_IMG
                    )
                    return (
                      <div
                        key={u._id}
                        className='shadow rounded-lg p-4 bg-blue-100 border border-blue-200'
                      >
                        <p className='text-red-600 font-bold text-xs truncate'>
                          ID: {u._id}
                        </p>
                        <div className='flex mt-3 items-center gap-3'>
                          <img
                            className='w-12 h-12 rounded-full object-cover shrink-0 bg-white'
                            src={avatar}
                            alt={u.username || 'User'}
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_USER_IMG
                            }}
                          />
                          <div className='min-w-0'>
                            <h4 className='text-blue-700 font-bold text-base truncate'>
                              {u.username}
                            </h4>
                            <p className='text-xs text-gray-700 truncate'>{u.email}</p>
                            {u.role && (
                              <span className='text-[11px] uppercase font-semibold text-gray-600'>
                                {u.role}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </>
  )
}

export default AdminResource
