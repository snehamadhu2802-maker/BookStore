import { useEffect, useState } from 'react'
import Header from '../components/Header'
import { FaBackward, FaCamera, FaEye } from 'react-icons/fa'
import { FaX } from 'react-icons/fa6'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { buyBookAPI, getBookByIdAPI } from '../../services/allAPI'
import { getApiErrorMessage, getImageUrl } from '../../api/apiService'
import { useAuth } from '../../context/useAuth'

const FALLBACK_BOOK_IMG =
  'https://i.pinimg.com/1200x/a9/ec/44/a9ec44fa28ab776cada621716d4e8a25.jpg'

function View() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const [book, setBook] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    if (!id) return
    let active = true
    const loadBook = async () => {
      setLoading(true)
      setError('')
      try {
        const result = await getBookByIdAPI(id)
        if (!active) return
        if (result?.status === 200 && result?.data) {
          const fetched = result.data.book || result.data
          setBook(fetched)
        } else {
          setBook(null)
          setError(getApiErrorMessage(result, 'Unable to load book details.'))
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadBook()
    return () => {
      active = false
    }
  }, [id, reloadTick])

  const handleBuy = async () => {
    if (!isAuthenticated) {
      toast.info('Please login to purchase this book.')
      navigate('/login', { state: { from: `/book/${id}` } })
      return
    }
    if (!book?._id || isBuying) return

    setIsBuying(true)
    try {
      const result = await buyBookAPI(book._id)
      if (result?.status === 200 || result?.status === 201) {
        if (result.data?.url) {
          window.location.href = result.data.url
          return
        }
        toast.success(result?.data?.message || 'Book purchased successfully!')
        setReloadTick((t) => t + 1)
      } else {
        toast.error(getApiErrorMessage(result, 'Unable to complete purchase.'))
      }
    } finally {
      setIsBuying(false)
    }
  }

  const galleryImages = (() => {
    if (!book) return []
    const imgs = []
    if (Array.isArray(book.uploadImg)) imgs.push(...book.uploadImg)
    if (Array.isArray(book.images)) imgs.push(...book.images)
    if (book.imageUrl) imgs.push(book.imageUrl)
    return Array.from(new Set(imgs.filter(Boolean))).map((img) =>
      getImageUrl(img, FALLBACK_BOOK_IMG)
    )
  })()

  const mainImage = galleryImages[0] || FALLBACK_BOOK_IMG
  const displayPrice = book?.dprice ?? book?.price
  const isSold = book?.status === 'sold' || Boolean(book?.boughtBy)

  return (
    <>
      <Header />
      <div className='max-w-6xl mx-auto md:my-10 my-5 px-4'>
        {loading ? (
          <div className='border p-10 shadow border-gray-200 rounded text-center text-gray-500'>
            Loading book details...
          </div>
        ) : error || !book ? (
          <div className='border border-red-200 bg-red-50 p-8 rounded text-center'>
            <p className='text-red-700 font-medium'>{error || 'Book not found.'}</p>
            <div className='mt-4 flex justify-center gap-3'>
              <Link
                to='/books'
                className='bg-blue-900 text-white px-4 py-2 rounded font-medium inline-flex items-center'
              >
                <FaBackward className='me-2' /> Back to Books
              </Link>
              <button
                type='button'
                onClick={() => setReloadTick((t) => t + 1)}
                className='bg-black text-white px-4 py-2 rounded font-medium cursor-pointer'
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
          <div className='border p-5 sm:p-8 shadow border-gray-300 rounded-lg bg-white'>
            <div className='grid grid-cols-1 md:grid-cols-4 gap-8'>
              {/* image */}
              <div className='md:col-span-1'>
                <img
                  className='w-full max-h-96 object-cover rounded shadow-sm'
                  src={mainImage}
                  alt={book.title || 'Book cover'}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_BOOK_IMG
                  }}
                />
              </div>

              {/* book details */}
              <div className='md:col-span-3 flex flex-col justify-between'>
                <div>
                  <div className='flex justify-between items-start gap-4'>
                    <h1 className='text-2xl sm:text-3xl font-bold text-gray-900'>
                      {book.title}
                    </h1>
                    {galleryImages.length > 0 && (
                      <button
                        type='button'
                        onClick={() => setModal(true)}
                        title='View Book Images'
                        aria-label='View book images'
                        className='text-gray-500 hover:text-black text-xl p-2 cursor-pointer'
                      >
                        <FaEye />
                      </button>
                    )}
                  </div>

                  <h2 className='text-blue-800 font-bold text-xl mt-2'>{book.author}</h2>

                  <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 my-6 text-sm sm:text-base'>
                    <p>
                      <span className='font-bold'>Publisher:</span> {book.publisher || 'N/A'}
                    </p>
                    <p>
                      <span className='font-bold'>Language:</span> {book.language || 'N/A'}
                    </p>
                    <p>
                      <span className='font-bold'>No. of Pages:</span>{' '}
                      {book.noofpages || book.pages || 'N/A'}
                    </p>
                    <p>
                      <span className='font-bold'>Category:</span> {book.category || 'N/A'}
                    </p>
                    <p>
                      <span className='font-bold'>ISBN:</span> {book.isbn || 'N/A'}
                    </p>
                    <p>
                      <span className='font-bold'>Seller:</span>{' '}
                      {book.userMail || book.seller?.email || book.seller || 'N/A'}
                    </p>
                  </div>

                  {book.price !== undefined && (
                    <div className='flex items-center gap-3 mb-4'>
                      <span className='text-2xl font-bold text-green-700'>
                        ${displayPrice}
                      </span>
                      {book.dprice !== undefined && book.price > book.dprice && (
                        <span className='text-gray-400 line-through text-lg'>
                          ${book.price}
                        </span>
                      )}
                    </div>
                  )}

                  <div>
                    <h3 className='font-bold text-lg mb-1'>Abstract:</h3>
                    <p className='text-gray-700 text-justify leading-relaxed'>
                      {book.abstract || 'No description provided.'}
                    </p>
                  </div>
                </div>

                <div className='flex flex-wrap justify-end gap-3 mt-8'>
                  <Link
                    to='/books'
                    className='bg-blue-900 hover:bg-blue-950 text-white px-4 py-2.5 rounded font-bold flex items-center transition'
                  >
                    <FaBackward className='me-2' /> Back
                  </Link>
                  <button
                    type='button'
                    disabled={isBuying || isSold}
                    onClick={handleBuy}
                    className={`px-5 py-2.5 rounded font-bold text-white transition ${
                      isSold
                        ? 'bg-gray-500 cursor-not-allowed'
                        : 'bg-green-800 hover:bg-green-900 cursor-pointer disabled:opacity-60'
                    }`}
                  >
                    {isSold
                      ? 'Sold Out'
                      : isBuying
                      ? 'Processing...'
                      : `Buy${displayPrice !== undefined ? ` $${displayPrice}` : ''}`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* modal */}
        {modal && (
          <div
            className='fixed inset-0 z-50 bg-gray-900/75 flex justify-center items-center p-4 overflow-y-auto'
            onClick={() => setModal(false)}
          >
            <div
              className='bg-white rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl'
              onClick={(e) => e.stopPropagation()}
            >
              <div className='bg-black text-white px-5 py-3 flex justify-between items-center'>
                <h3 className='font-semibold text-lg'>Book Images</h3>
                <button
                  type='button'
                  onClick={() => setModal(false)}
                  aria-label='Close modal'
                  className='cursor-pointer hover:text-gray-300'
                >
                  <FaX />
                </button>
              </div>

              <div className='p-5'>
                <p className='text-blue-600 flex items-center font-medium'>
                  <FaCamera className='me-2' /> Camera Clicks of the Book
                </p>
                <div className='grid grid-cols-1 sm:grid-cols-3 gap-4 my-4'>
                  {galleryImages.map((src, idx) => (
                    <img
                      key={`${src}-${idx}`}
                      className='w-full h-56 object-cover rounded border'
                      src={src}
                      alt={`${book?.title || 'Book'} photo ${idx + 1}`}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_BOOK_IMG
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

export default View
