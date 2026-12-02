import { useEffect, useState } from 'react'
import { getPurchaseHistoryAPI } from '../../services/allAPI'
import { getApiErrorMessage, getImageUrl } from '../../api/apiService'

const FALLBACK_BOOK_IMG =
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ1XLezkmL5ZAQLz0WhUg_Fic8css0SIts8ATs9JNXvfw&s=10'

function Purchase() {
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let active = true
    const loadPurchases = async () => {
      setLoading(true)
      setError('')
      try {
        const result = await getPurchaseHistoryAPI()
        if (!active) return
        if (result?.status === 200) {
          const list = Array.isArray(result.data)
            ? result.data
            : result.data?.purchases || result.data?.books || []
          setPurchases(list)
        } else {
          setPurchases([])
          setError(getApiErrorMessage(result, 'Failed to load purchase history.'))
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadPurchases()
    return () => {
      active = false
    }
  }, [reloadTick])

  return (
    <div className='p-5 sm:p-8 my-6 shadow rounded-lg bg-white'>
      {loading ? (
        <p className='text-center text-gray-500 py-8'>Loading purchase history...</p>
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
      ) : purchases.length === 0 ? (
        <div className='text-center py-10 text-gray-600'>
          <p className='text-lg font-medium'>No purchases yet.</p>
          <p className='text-sm mt-1'>Books you purchase will appear here with transaction details.</p>
        </div>
      ) : (
        <div className='space-y-4'>
          {purchases.map((item) => {
            const book = item.book || item
            const cover = getImageUrl(
              book.imageUrl || book.uploadImg?.[0] || book.images?.[0],
              FALLBACK_BOOK_IMG
            )
            const purchaseDate = item.purchasedAt || item.createdAt || item.updatedAt
            const transactionId = item.transactionId || item.paymentId || item._id

            return (
              <div key={item._id || transactionId} className='p-5 rounded-lg bg-blue-100'>
                <div className='grid grid-cols-1 md:grid-cols-[3fr_1fr] gap-4 items-center'>
                  <div className='px-2'>
                    <h2 className='text-2xl font-bold'>{book.title}</h2>
                    <h3 className='text-lg text-gray-700 mt-1'>{book.author}</h3>
                    <p className='text-lg text-blue-700 font-semibold mt-1'>
                      ${item.amount ?? book.dprice ?? book.price}
                    </p>
                    <p className='text-justify text-gray-700 mt-2'>{book.abstract}</p>

                    <div className='mt-3 text-sm text-gray-700 space-y-1'>
                      {transactionId && (
                        <p>
                          <span className='font-semibold'>Transaction ID:</span> {transactionId}
                        </p>
                      )}
                      {purchaseDate && (
                        <p>
                          <span className='font-semibold'>Purchased On:</span>{' '}
                          {new Date(purchaseDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>

                    <div className='flex my-3'>
                      <img
                        className='w-24 h-24 object-contain rounded'
                        src='https://en.pimg.jp/111/006/006/1/111006006.jpg'
                        alt='Purchased'
                      />
                    </div>
                  </div>

                  <div className='px-2 flex justify-end'>
                    <img
                      className='w-full max-w-44 h-52 object-cover rounded shadow-sm'
                      src={cover}
                      alt={book.title || 'Book'}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_BOOK_IMG
                      }}
                    />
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

export default Purchase
