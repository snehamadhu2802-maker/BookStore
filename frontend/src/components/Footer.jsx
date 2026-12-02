import { useState } from 'react'
import { FaArrowRight, FaEnvelope, FaFacebook, FaInstagram, FaTwitter } from 'react-icons/fa'
import { toast } from 'react-toastify'

function Footer() {
  const [newsletterEmail, setNewsletterEmail] = useState('')

  const handleSubscribe = (e) => {
    e.preventDefault()
    const trimmed = newsletterEmail.trim()
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error('Please enter a valid email address.')
      return
    }
    toast.info('Newsletter subscription is not connected to a backend endpoint yet.')
    setNewsletterEmail('')
  }

  return (
    <footer>
      <div className='grid grid-cols-1 md:grid-cols-3 md:gap-10 gap-8 bg-black text-white p-8 md:p-10'>
        <div>
          <h4 className='font-bold tracking-wide'>ABOUT US</h4>
          <p className='text-justify mt-4 text-gray-300 text-sm leading-relaxed'>
            We believe books are more than pages — they connect readers, spark curiosity, and preserve stories worth sharing across communities. Discover curated collections and share your own shelf with fellow readers.
          </p>
        </div>

        <div className='flex flex-col'>
          <h4 className='font-bold tracking-wide'>NEWS LETTER</h4>
          <p className='my-4 text-gray-300 text-sm'>Stay Updated with our latest trends</p>
          <form onSubmit={handleSubscribe} className='flex max-w-sm'>
            <input
              type='email'
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder='Email'
              className='border border-gray-300 p-2 bg-white text-black flex-1 rounded-l focus:outline-none'
            />
            <button
              type='submit'
              aria-label='Subscribe to newsletter'
              className='bg-yellow-500 hover:bg-yellow-600 text-black px-3 py-2 rounded-r cursor-pointer transition'
            >
              <FaArrowRight />
            </button>
          </form>
        </div>

        <div className='flex flex-col'>
          <h4 className='font-bold tracking-wide'>FOLLOW US</h4>
          <p className='my-4 text-gray-300 text-sm'>Let us be social</p>
          <div className='flex items-center gap-5 text-lg'>
            <a href='#facebook' aria-label='Facebook' className='hover:text-yellow-400 transition'>
              <FaFacebook />
            </a>
            <a href='#instagram' aria-label='Instagram' className='hover:text-yellow-400 transition'>
              <FaInstagram />
            </a>
            <a href='#twitter' aria-label='Twitter' className='hover:text-yellow-400 transition'>
              <FaTwitter />
            </a>
            <a
              href='mailto:bookstore@gmail.com'
              aria-label='Email BookStore'
              className='hover:text-yellow-400 transition'
            >
              <FaEnvelope />
            </a>
          </div>
        </div>
      </div>

      <p className='bg-black border-t border-gray-800 p-3 text-gray-300 text-sm text-center'>
        Copyright 2026 all rights reserved | BookStore
      </p>
    </footer>
  )
}

export default Footer
