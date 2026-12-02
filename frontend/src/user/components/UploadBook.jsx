import { useEffect, useState } from 'react'
import { FaPlus, FaTimes } from 'react-icons/fa'
import { toast } from 'react-toastify'
import { addBookAPI } from '../../services/allAPI'
import { getApiErrorMessage } from '../../api/apiService'

const INITIAL_BOOK = {
  title: '',
  author: '',
  imageUrl: '',
  noofpages: '',
  price: '',
  dprice: '',
  abstract: '',
  publisher: '',
  isbn: '',
  language: '',
  category: '',
}

function UploadBook({ onBookUploaded }) {
  const [bookDetails, setBookDetails] = useState(INITIAL_BOOK)
  const [uploadFiles, setUploadFiles] = useState([])
  const [previewUrls, setPreviewUrls] = useState([])
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [previewUrls])

  const handleChange = (e) => {
    const { name, value } = e.target
    setBookDetails((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    const remainingSlots = 3 - uploadFiles.length
    if (remainingSlots <= 0) {
      toast.warning('You can upload a maximum of 3 book images.')
      e.target.value = ''
      return
    }

    const validFiles = []
    for (const file of files.slice(0, remainingSlots)) {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not a valid image file.`)
        continue
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds the 5MB size limit.`)
        continue
      }
      validFiles.push(file)
    }

    if (validFiles.length) {
      const nextPreviews = validFiles.map((f) => URL.createObjectURL(f))
      setUploadFiles((prev) => [...prev, ...validFiles])
      setPreviewUrls((prev) => [...prev, ...nextPreviews])
      if (errors.cover) {
        setErrors((prev) => ({ ...prev, cover: '' }))
      }
    }
    e.target.value = ''
  }

  const removeImage = (index) => {
    URL.revokeObjectURL(previewUrls[index])
    setUploadFiles((prev) => prev.filter((_, i) => i !== index))
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index))
  }

  const handleReset = () => {
    previewUrls.forEach((url) => URL.revokeObjectURL(url))
    setBookDetails(INITIAL_BOOK)
    setUploadFiles([])
    setPreviewUrls([])
    setErrors({})
  }

  const validate = () => {
    const next = {}
    if (!bookDetails.title.trim()) next.title = 'Book title is required'
    if (!bookDetails.author.trim()) next.author = 'Author name is required'
    if (!bookDetails.publisher.trim()) next.publisher = 'Publisher is required'
    if (!bookDetails.isbn.trim()) next.isbn = 'ISBN is required'
    if (!bookDetails.language.trim()) next.language = 'Language is required'
    if (!bookDetails.category.trim()) next.category = 'Category is required'
    if (!bookDetails.abstract.trim()) next.abstract = 'Abstract is required'

    const pages = Number(bookDetails.noofpages)
    if (!bookDetails.noofpages || Number.isNaN(pages) || pages <= 0) {
      next.noofpages = 'Enter a valid page count'
    }

    const origPrice = Number(bookDetails.price)
    if (!bookDetails.price || Number.isNaN(origPrice) || origPrice <= 0) {
      next.price = 'Enter a valid original price'
    }

    const discPrice = Number(bookDetails.dprice)
    if (bookDetails.dprice === '' || Number.isNaN(discPrice) || discPrice < 0) {
      next.dprice = 'Enter a valid discount price'
    } else if (!Number.isNaN(origPrice) && discPrice > origPrice) {
      next.dprice = 'Discount price cannot exceed original price'
    }

    if (!bookDetails.imageUrl.trim() && uploadFiles.length === 0) {
      next.cover = 'Provide a cover image URL or upload at least one book image'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting || !validate()) return

    setIsSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('title', bookDetails.title.trim())
      formData.append('author', bookDetails.author.trim())
      formData.append('imageUrl', bookDetails.imageUrl.trim())
      formData.append('noofpages', String(Number(bookDetails.noofpages)))
      formData.append('price', String(Number(bookDetails.price)))
      formData.append('dprice', String(Number(bookDetails.dprice)))
      formData.append('abstract', bookDetails.abstract.trim())
      formData.append('publisher', bookDetails.publisher.trim())
      formData.append('isbn', bookDetails.isbn.trim())
      formData.append('language', bookDetails.language.trim())
      formData.append('category', bookDetails.category.trim())

      uploadFiles.forEach((file) => {
        formData.append('uploadImg', file)
      })

      const result = await addBookAPI(formData, {
        'Content-Type': 'multipart/form-data',
      })

      if (result?.status === 200 || result?.status === 201) {
        toast.success(result?.data?.message || 'Book uploaded successfully!')
        handleReset()
        if (onBookUploaded) onBookUploaded()
      } else {
        toast.error(getApiErrorMessage(result, 'Failed to upload book.'))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className='p-6 sm:p-10 my-6 bg-gray-200 rounded-lg shadow-sm'>
      <h1 className='text-center text-2xl sm:text-3xl font-medium'>Upload Book Details</h1>

      <div className='grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 w-full'>
        <div className='space-y-3'>
          <div>
            <input
              type='text'
              name='title'
              value={bookDetails.title}
              onChange={handleChange}
              placeholder='Book Title'
              className='w-full p-2.5 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
            />
            {errors.title && <p className='text-xs text-red-600 mt-1'>{errors.title}</p>}
          </div>

          <div>
            <input
              type='text'
              name='author'
              value={bookDetails.author}
              onChange={handleChange}
              placeholder='Author'
              className='w-full p-2.5 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
            />
            {errors.author && <p className='text-xs text-red-600 mt-1'>{errors.author}</p>}
          </div>

          <div>
            <input
              type='url'
              name='imageUrl'
              value={bookDetails.imageUrl}
              onChange={handleChange}
              placeholder='Book Cover Image URL'
              className='w-full p-2.5 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
            />
          </div>

          <div>
            <input
              type='number'
              min='1'
              name='noofpages'
              value={bookDetails.noofpages}
              onChange={handleChange}
              placeholder='Total Pages'
              className='w-full p-2.5 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
            />
            {errors.noofpages && <p className='text-xs text-red-600 mt-1'>{errors.noofpages}</p>}
          </div>

          <div>
            <input
              type='number'
              min='1'
              step='0.01'
              name='price'
              value={bookDetails.price}
              onChange={handleChange}
              placeholder='Original Price'
              className='w-full p-2.5 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
            />
            {errors.price && <p className='text-xs text-red-600 mt-1'>{errors.price}</p>}
          </div>

          <div>
            <input
              type='number'
              min='0'
              step='0.01'
              name='dprice'
              value={bookDetails.dprice}
              onChange={handleChange}
              placeholder='Discount Price'
              className='w-full p-2.5 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
            />
            {errors.dprice && <p className='text-xs text-red-600 mt-1'>{errors.dprice}</p>}
          </div>

          <div>
            <textarea
              rows={4}
              name='abstract'
              value={bookDetails.abstract}
              onChange={handleChange}
              placeholder='Abstract'
              className='w-full p-2.5 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none'
            />
            {errors.abstract && <p className='text-xs text-red-600 mt-1'>{errors.abstract}</p>}
          </div>
        </div>

        <div className='space-y-3'>
          <div>
            <input
              type='text'
              name='publisher'
              value={bookDetails.publisher}
              onChange={handleChange}
              placeholder='Publisher'
              className='w-full p-2.5 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
            />
            {errors.publisher && <p className='text-xs text-red-600 mt-1'>{errors.publisher}</p>}
          </div>

          <div>
            <input
              type='text'
              name='isbn'
              value={bookDetails.isbn}
              onChange={handleChange}
              placeholder='ISBN'
              className='w-full p-2.5 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
            />
            {errors.isbn && <p className='text-xs text-red-600 mt-1'>{errors.isbn}</p>}
          </div>

          <div>
            <input
              type='text'
              name='language'
              value={bookDetails.language}
              onChange={handleChange}
              placeholder='Language'
              className='w-full p-2.5 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
            />
            {errors.language && <p className='text-xs text-red-600 mt-1'>{errors.language}</p>}
          </div>

          <div>
            <input
              type='text'
              name='category'
              value={bookDetails.category}
              onChange={handleChange}
              placeholder='Category (e.g., Fiction, Science, Biography)'
              className='w-full p-2.5 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
            />
            {errors.category && <p className='text-xs text-red-600 mt-1'>{errors.category}</p>}
          </div>

          {/* upload book cover / images */}
          <div className='flex flex-col justify-center items-center pt-4'>
            <label htmlFor='bookImage' className='cursor-pointer flex flex-col items-center'>
              <input
                type='file'
                id='bookImage'
                accept='image/*'
                multiple
                onChange={handleImageSelect}
                hidden
              />
              <img
                className='w-40 h-40 object-contain rounded border border-dashed border-gray-400 bg-white p-2'
                src={
                  previewUrls[0] ||
                  bookDetails.imageUrl.trim() ||
                  'https://www.clipartmax.com/png/middle/198-1986166_blue-up-file-circle-document-upload-icon-upload-icon-png.png'
                }
                alt='Book cover preview'
              />
              <span className='text-xs text-gray-600 mt-2'>
                Click to upload book cover / photos (max 3)
              </span>
            </label>
          </div>

          {/* preview of uploaded books */}
          {previewUrls.length > 0 && (
            <div className='flex flex-wrap justify-center items-center gap-3 pt-2'>
              {previewUrls.map((url, idx) => (
                <div key={url} className='relative'>
                  <img
                    className='w-16 h-16 object-cover rounded border border-gray-300'
                    src={url}
                    alt={`Uploaded preview ${idx + 1}`}
                  />
                  <button
                    type='button'
                    onClick={() => removeImage(idx)}
                    aria-label='Remove image'
                    className='absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 text-xs cursor-pointer'
                  >
                    <FaTimes />
                  </button>
                </div>
              ))}
              {previewUrls.length < 3 && (
                <label
                  htmlFor='bookUpload'
                  className='w-16 h-16 border-2 border-dashed border-gray-400 rounded flex items-center justify-center cursor-pointer bg-white hover:bg-gray-100'
                  title='Add another photo'
                >
                  <input
                    type='file'
                    id='bookUpload'
                    accept='image/*'
                    onChange={handleImageSelect}
                    hidden
                  />
                  <FaPlus className='text-xl text-gray-600' />
                </label>
              )}
            </div>
          )}

          {errors.cover && <p className='text-xs text-red-600 text-center'>{errors.cover}</p>}
        </div>
      </div>

      <div className='flex md:justify-end justify-center w-full pt-6 gap-3'>
        <button
          type='button'
          onClick={handleReset}
          disabled={isSubmitting}
          className='bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded font-medium cursor-pointer transition'
        >
          Reset
        </button>
        <button
          type='submit'
          disabled={isSubmitting}
          className='bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white px-5 py-2.5 rounded font-medium cursor-pointer transition'
        >
          {isSubmitting ? 'Uploading...' : 'Add Books'}
        </button>
      </div>
    </form>
  )
}

export default UploadBook
