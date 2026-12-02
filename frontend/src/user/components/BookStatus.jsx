import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { deleteUserBookAPI, getUserBooksAPI } from '../../services/allAPI'
import { getApiErrorMessage, getImageUrl } from '../../api/apiService'

const FALLBACK_BOOK_IMG =
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ1XLezkmL5ZAQLz0WhUg_Fic8css0SIts8ATs9JNXvfw&s=10'

const STATUS_BADGE = {
  pending: {
    label: 'Pending Approval',
    className: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQo1ScXkpmiUxnf6T_heJ8zSt1qX_Hem6liWj9RUGxi2LVVxtGOUe0MvOo&s=10',
  },
  approved: {
    label: 'Approved',
    className: 'bg-green-100 text-green-800 border-green-300',
    img: 'https://png.pngtree.com/png-clipart/20230806/original/pngtree-stamp-approved-related-to-approval-label-vector-png-image_9441491.png',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-red-100 text-red-800 border-red-300',
  },
  sold: {
    label: 'Sold',
    className: 'bg-blue-100 text-blue-800 border-blue-300',
    img: 'https://thumbs.dreamstime.com/b/sold-stamp-blue-round-rubber-transparent-background-475411760.jpg',
  },
}

function BookStatus({ refreshKey = 0 }) {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let active = true
    const loadUserBooks = async () => {
      setLoading(true)
      setError('')
      try {
        const result = await getUserBooksAPI()
        if (!active) return
        if (result?.status === 200) {
          const list = Array.isArray(result.data)
            ? result.data
            : result.data?.books || result.data?.userBooks || []
          setBooks(list)
        } else {
          setBooks([])
          setError(getApiErrorMessage(result, 'Failed to load your uploaded books.'))
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadUserBooks()
    return () => {
      active = false
    }
  }, [refreshKey, reloadTick])

  const handleDelete = async (book) => {
    if (!book?._id || deletingId) return
    if (book.status === 'sold') {
      toast.warning('Sold books cannot be deleted.')
      return
    }
    setDeletingId(book._id)
    try {
      const result = await deleteUserBookAPI(book._id)
      if (result?.status === 200) {
        toast.success('Book deleted successfully.')
        setBooks((prev) => prev.filter((item) => item._id !== book._id))
      } else {
        toast.error(getApiErrorMessage(result, 'Failed to delete book.'))
      }
    } finally {
      setDeletingId('')
    }
  }

  return (
    <div className='p-5 sm:p-8 my-6 shadow rounded-lg bg-white'>
      {loading ? (
        <p className='text-center text-gray-500 py-8'>Loading your uploaded books...</p>
      ) : error ? (
        <div className='bg-red-50 border border-red-200 rounded p-6 text-center'>
          <p className='text-red-700 font-medium'>{error}</p>
          <button
            type='button'
            onClick={() => setReloadTick((t) => t + 1)}
            className='mt-3 bg-black text-white px-4 py-2 rounded cursor-pointer'
          >
            Retry
          </button>
        </div>
      ) : books.length === 0 ? (
        <div className='text-center py-10 text-gray-600'>
          <p className='text-lg font-medium'>No books uploaded yet.</p>
          <p className='text-sm mt-1'>Use the Upload Book tab to list a book for sale.</p>
        </div>
      ) : (
        <div className='space-y-4'>
          {books.map((book) => {
            const statusKey = (book.status || 'pending').toLowerCase()
            const statusMeta = STATUS_BADGE[statusKey] || STATUS_BADGE.pending
            const canDelete = statusKey !== 'sold'
            const cover = getImageUrl(
              book.imageUrl || book.uploadImg?.[0] || book.images?.[0],
              FALLBACK_BOOK_IMG
            )

            return (
              <div key={book._id} className='p-5 rounded-lg bg-blue-100'>
                <div className='grid grid-cols-1 md:grid-cols-[3fr_1fr] gap-4 items-center'>
                  <div className='px-2'>
                    <h2 className='text-2xl font-bold'>{book.title}</h2>
                    <h3 className='text-lg text-gray-700 mt-1'>{book.author}</h3>
                    <p className='text-lg text-blue-700 font-semibold mt-1'>
                      ${book.dprice ?? book.price}
                    </p>
                    <p className='text-justify text-gray-700 mt-2'>{book.abstract}</p>

                    <div className='flex flex-wrap items-center gap-3 mt-4'>
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-semibold border ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                      {statusMeta.img && (
                        <img
                          className='w-20 h-20 object-contain rounded'
                          src={statusMeta.img}
                          alt={statusMeta.label}
                        />
                      )}
                    </div>
                  </div>

                  <div className='px-2 flex flex-col items-end'>
                    <img
                      className='w-full max-w-44 h-52 object-cover rounded shadow-sm'
                      src={cover}
                      alt={book.title || 'Book'}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_BOOK_IMG
                      }}
                    />
                    {canDelete && (
                      <div className='mt-4 flex justify-end w-full'>
                        <button
                          type='button'
                          disabled={deletingId === book._id}
                          onClick={() => handleDelete(book)}
                          className='bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white px-4 py-2 rounded font-medium cursor-pointer transition'
                        >
                          {deletingId === book._id ? 'DELETING...' : 'DELETE'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default BookStatus
