import { useEffect, useState } from 'react'
import Header from '../components/Header'
import { FaSearch } from 'react-icons/fa'
import { Link, useNavigate } from 'react-router-dom'
import { getHomeBooksAPI } from '../../services/allAPI'
import { getApiErrorMessage, getImageUrl } from '../../api/apiService'

const FALLBACK_BOOK_IMG = 'https://mpd-biblio-covers.imgix.net/9780765334787.jpg'

function Home() {
  const navigate = useNavigate()
  const [searchKey, setSearchKey] = useState('')
  const [homeBooks, setHomeBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const fetchHomeBooks = async () => {
      setLoading(true)
      setError('')
      try {
        const result = await getHomeBooksAPI()
        if (!active) return
        if (result?.status === 200) {
          const list = Array.isArray(result.data)
            ? result.data
            : result.data?.books || result.data?.homeBooks || []
          setHomeBooks(list.slice(0, 4))
        } else {
          setHomeBooks([])
          setError(getApiErrorMessage(result, 'Unable to load new arrivals.'))
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchHomeBooks()
    return () => {
      active = false
    }
  }, [])

  const handleHeroSearch = (e) => {
    e.preventDefault()
    const trimmed = searchKey.trim()
    navigate(trimmed ? `/books?search=${encodeURIComponent(trimmed)}` : '/books')
  }

  return (
    <>
      <Header />
      {/* Hero section */}
      <div className='h-[450px] sm:h-[500px] flex flex-col justify-center items-center bg-[url(/landing.png)] bg-cover bg-center text-white relative'>
        <div className='w-full h-full bg-black/50 flex flex-col justify-center items-center px-4 text-center'>
          <h1 className='text-4xl sm:text-6xl font-bold'>Wonderful Books</h1>
          <p className='mt-2 text-base sm:text-lg'>Gift your Family and friends a book</p>
          <form onSubmit={handleHeroSearch} className='mt-6 w-full max-w-md relative'>
            <input
              type='text'
              value={searchKey}
              onChange={(e) => setSearchKey(e.target.value)}
              placeholder='Search a book'
              className='bg-white py-2.5 pl-4 pr-11 rounded-3xl w-full text-black focus:outline-none focus:ring-2 focus:ring-yellow-400'
            />
            <button
              type='submit'
              aria-label='Search books'
              className='absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-black cursor-pointer'
            >
              <FaSearch />
            </button>
          </form>
        </div>
      </div>

      {/* NEW Arrivals */}
      <section className='max-w-7xl mx-auto px-5 md:px-16 my-10 flex flex-col justify-center items-center'>
        <h2 className='text-3xl font-bold text-center'>NEW ARRIVALS</h2>
        <p className='text-xl sm:text-2xl my-2 text-gray-700 text-center'>
          Explore Our Latest Collection
        </p>

        {loading ? (
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full mt-6'>
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className='h-80 bg-gray-100 rounded shadow animate-pulse' />
            ))}
          </div>
        ) : error ? (
          <div className='w-full max-w-xl bg-red-50 border border-red-200 rounded p-5 mt-6 text-center'>
            <p className='text-red-700'>{error}</p>
          </div>
        ) : homeBooks.length === 0 ? (
          <div className='w-full max-w-xl bg-gray-50 border border-gray-200 rounded p-6 mt-6 text-center text-gray-600'>
            No new arrivals available right now.
          </div>
        ) : (
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full mt-6'>
            {homeBooks.map((book) => {
              const cover = getImageUrl(
                book.imageUrl || book.uploadImg?.[0] || book.images?.[0],
                FALLBACK_BOOK_IMG
              )
              return (
                <Link
                  key={book._id}
                  to={`/book/${book._id}`}
                  className='shadow rounded p-3 bg-white hover:shadow-lg transition flex flex-col justify-between'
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
                    <h3 className='text-blue-600 font-bold text-lg'>{book.author}</h3>
                    <h4 className='text-base font-medium line-clamp-1'>{book.title}</h4>
                    <p className='font-bold text-red-500 mt-1'>
                      ${book.dprice ?? book.price}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        )}

        {/* button */}
        <div className='text-center my-10'>
          <Link
            to='/books'
            className='bg-black hover:bg-gray-800 px-5 py-3 text-white font-black rounded transition inline-block'
          >
            Explore More..
          </Link>
        </div>
      </section>

      {/* Authors */}
      <section className='max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 items-center gap-10 p-5 md:px-16 my-8'>
        <div>
          <h2 className='text-2xl font-bold text-center'>FEATURED AUTHORS</h2>
          <h3 className='text-xl text-center text-gray-700 mt-1'>Captivates with every word</h3>
          <p className='my-5 text-justify text-gray-700'>
            Welcome to the Author Spotlight section of our bookstore website! This feature is designed to celebrate writers, showcase their creative journeys, and help readers discover the minds behind their favorite books.
          </p>
          <p className='text-justify font-semibold text-gray-800'>Our Author Features include:</p>

          <p className='my-3 text-justify text-gray-700'>
            <span className='font-black'>✨ Author Profiles :</span> Get to know each author through detailed profiles that highlight their biography, writing style, achievements, and personal inspirations.
          </p>

          <p className='my-3 text-justify text-gray-700'>
            <span className='font-black'>📖 Published Works :</span> Explore a curated list of books written by the author with quick access to book details, reviews, and purchase options.
          </p>

          <p className='my-3 text-justify text-gray-700'>
            <span className='font-black'>🎤 Interviews & Insights : </span>Exclusive interviews, behind-the-scenes stories, and writing tips that offer a deeper look into the author’s creative world.
          </p>
        </div>

        <div className='p-5 flex items-center justify-center'>
          <img
            className='w-full max-w-md rounded-lg shadow-md object-cover'
            src='https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQxFQZrZidFe-Ta1K6K8KTcyvPJUBn_QY_ArVRlIpuMeA&s=10'
            alt='Featured Author'
          />
        </div>
      </section>

      {/* testimonials */}
      <section className='max-w-4xl mx-auto my-10 p-5 flex flex-col justify-center items-center'>
        <h2 className='text-3xl font-bold text-center'>TESTIMONIALS</h2>
        <p className='text-xl sm:text-2xl my-2 text-gray-700 text-center'>
          See What Others Are Saying
        </p>
        <div className='my-5 flex flex-col justify-center items-center'>
          <img
            className='w-44 h-44 rounded-full object-cover shadow'
            src='https://static.vecteezy.com/system/resources/thumbnails/055/451/311/small_2x/professional-businessman-headshot-with-a-white-background-showcasing-confidence-and-approachability-businessman-headshot-free-png.png'
            alt='Reader Luca'
          />
          <h3 className='my-3 font-bold text-lg'>Luca</h3>
          <p className='text-justify text-gray-700 leading-relaxed'>
            This bookstore has completely changed the way I discover new books. The recommendations are always spot-on, and the delivery is super fast. I love the clean interface and the huge collection! The user experience is amazing! Easy navigation, great deals, and beautifully organized categories. I appreciate how quickly customer support responds too.
          </p>
        </div>
      </section>
    </>
  )
}

export default Home
