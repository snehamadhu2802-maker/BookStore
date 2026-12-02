import { useEffect, useMemo, useState } from 'react'
import Header from '../components/Header'
import { FaBars } from 'react-icons/fa'
import { Link, useSearchParams } from 'react-router-dom'
import { getAllBooksAPI } from '../../services/allAPI'
import { getApiErrorMessage, getImageUrl } from '../../api/apiService'

const FALLBACK_BOOK_IMG =
  'https://i.pinimg.com/1200x/a9/ec/44/a9ec44fa28ab776cada621716d4e8a25.jpg'

function BooksContent({ initialQuery, setSearchParams }) {
  const [toggle, setToggle] = useState(false)
  const [books, setBooks] = useState([])
  const [searchInput, setSearchInput] = useState(initialQuery)
  const [activeSearch, setActiveSearch] = useState(initialQuery)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let active = true
    const loadBooks = async () => {
      setLoading(true)
      setError('')
      try {
        const result = await getAllBooksAPI(initialQuery)
        if (!active) return
        if (result?.status === 200) {
          const list = Array.isArray(result.data)
            ? result.data
            : result.data?.books || result.data?.allBooks || []
          setBooks(list)
        } else {
          setBooks([])
          setError(getApiErrorMessage(result, 'Failed to load books from the server.'))
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadBooks()
    return () => {
      active = false
    }
  }, [initialQuery, reloadTick])

  const categories = useMemo(() => {
    const map = new Map()
    books.forEach((book) => {
      const raw = book?.category?.trim()
      if (raw) {
        const key = raw.toLowerCase()
        if (!map.has(key)) map.set(key, raw)
      }
    })
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }))
  }, [books])

  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      const matchesCategory =
        selectedCategory === 'all' ||
        (book?.category || '').trim().toLowerCase() === selectedCategory
      const matchesSearch =
        !activeSearch.trim() ||
        (book?.title || '').toLowerCase().includes(activeSearch.trim().toLowerCase()) ||
        (book?.author || '').toLowerCase().includes(activeSearch.trim().toLowerCase())
      return matchesCategory && matchesSearch
    })
  }, [books, selectedCategory, activeSearch])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const trimmed = searchInput.trim()
    setActiveSearch(trimmed)
    if (trimmed) {
      setSearchParams({ search: trimmed })
    } else {
      setSearchParams({})
    }
  }

  const handleClearFilters = () => {
    setSearchInput('')
    setActiveSearch('')
    setSelectedCategory('all')
    setSearchParams({})
  }

  return (
    <div className='max-w-7xl mx-auto px-4 sm:px-8'>
      <div className='flex flex-col justify-center items-center my-6'>
        <h1 className='text-3xl font-bold my-4'>All Books</h1>
        <form onSubmit={handleSearchSubmit} className='flex w-full max-w-md my-3'>
          <input
            type='text'
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value)
              setActiveSearch(e.target.value)
            }}
            className='p-2.5 border border-gray-300 flex-1 rounded-l focus:outline-none focus:ring-2 focus:ring-blue-700'
            placeholder='Search by Book Title'
          />
          <button
            type='submit'
            className='px-4 py-2.5 bg-blue-800 hover:bg-blue-900 text-white rounded-r font-medium cursor-pointer transition'
          >
            Search
          </button>
        </form>
      </div>

      {/* grid - filter & book cards */}
      <div className='grid grid-cols-1 md:grid-cols-4 gap-8 mb-12'>
        {/* filter */}
        <aside className='md:col-span-1'>
          <div className='flex justify-between items-center border-b pb-2'>
            <h2 className='text-2xl font-bold'>Filter</h2>
            <button
              type='button'
              onClick={() => setToggle((prev) => !prev)}
              aria-label='Toggle category filters'
              className='font-bold text-2xl md:hidden cursor-pointer'
            >
              <FaBars />
            </button>
          </div>

          <div className={`${toggle ? 'block' : 'hidden'} md:block mt-3 space-y-2.5`}>
            <label className='flex items-center cursor-pointer'>
              <input
                type='radio'
                name='filter'
                checked={selectedCategory === 'all'}
                onChange={() => setSelectedCategory('all')}
                className='cursor-pointer'
              />
              <span className='ms-3'>No Filter</span>
            </label>

            {categories.map((cat) => (
              <label key={cat.key} className='flex items-center cursor-pointer'>
                <input
                  type='radio'
                  name='filter'
                  checked={selectedCategory === cat.key}
                  onChange={() => setSelectedCategory(cat.key)}
                  className='cursor-pointer'
                />
                <span className='ms-3'>{cat.label}</span>
              </label>
            ))}
          </div>
        </aside>

        {/* book cards */}
        <div className='md:col-span-3'>
          {loading ? (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
              {[1, 2, 3].map((n) => (
                <div key={n} className='shadow rounded p-4 animate-pulse bg-gray-100 h-80' />
              ))}
            </div>
          ) : error ? (
            <div className='bg-red-50 border border-red-200 rounded-lg p-6 text-center'>
              <p className='text-red-700 font-medium'>{error}</p>
              <button
                type='button'
                onClick={() => setReloadTick((t) => t + 1)}
                className='mt-4 bg-blue-800 hover:bg-blue-900 text-white px-4 py-2 rounded cursor-pointer'
              >
                Retry
              </button>
            </div>
          ) : filteredBooks.length === 0 ? (
            <div className='bg-gray-50 border border-gray-200 rounded-lg p-8 text-center'>
              <p className='text-gray-600 text-lg'>No books found matching your search or filter.</p>
              {(activeSearch || selectedCategory !== 'all') && (
                <button
                  type='button'
                  onClick={handleClearFilters}
                  className='mt-4 bg-black text-white px-4 py-2 rounded cursor-pointer'
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
              {filteredBooks.map((book) => {
                const cover = getImageUrl(
                  book.imageUrl || book.uploadImg?.[0] || book.images?.[0],
                  FALLBACK_BOOK_IMG
                )
                return (
                  <div
                    key={book._id}
                    className='shadow-md rounded-lg p-4 flex flex-col justify-between bg-white border border-gray-100 hover:shadow-lg transition'
                  >
                    <img
                      className='w-full h-64 object-cover rounded'
                      src={cover}
                      alt={book.title || 'Book cover'}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_BOOK_IMG
                      }}
                    />
                    <div className='flex flex-col justify-center items-center mt-4 text-center'>
                      <h3 className='text-blue-600 font-bold text-base'>{book.author}</h3>
                      <h4 className='text-lg font-semibold mt-1 line-clamp-1'>{book.title}</h4>
                      {book.dprice !== undefined && (
                        <p className='text-red-600 font-bold mt-1'>${book.dprice}</p>
                      )}
                      <Link
                        to={`/book/${book._id}`}
                        className='font-bold bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded text-white mt-3 transition'
                      >
                        View Book
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Books() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('search') || ''

  return (
    <>
      <Header />
      <BooksContent
        key={initialQuery}
        initialQuery={initialQuery}
        setSearchParams={setSearchParams}
      />
    </>
  )
}

export default Books
