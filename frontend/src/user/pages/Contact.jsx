import { useState } from 'react'
import Header from '../components/Header'
import { FaLocationPin } from 'react-icons/fa6'
import { FaPaperPlane, FaPhoneAlt } from 'react-icons/fa'
import { MdEmail } from 'react-icons/md'
import { useFormik } from 'formik'
import * as Yup from 'yup'
import { toast } from 'react-toastify'
import { submitContactAPI } from '../../services/allAPI'
import { getApiErrorMessage } from '../../api/apiService'

function Contact() {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const formik = useFormik({
    initialValues: {
      name: '',
      email: '',
      message: '',
    },
    validationSchema: Yup.object({
      name: Yup.string().trim().min(2, 'Name must be at least 2 characters').required('Name is required'),
      email: Yup.string().trim().email('Please enter a valid email').required('Email is required'),
      message: Yup.string()
        .trim()
        .min(10, 'Message must be at least 10 characters')
        .required('Message is required'),
    }),
    onSubmit: async (values, { resetForm }) => {
      if (isSubmitting) return
      setIsSubmitting(true)
      try {
        const result = await submitContactAPI({
          name: values.name.trim(),
          email: values.email.trim(),
          message: values.message.trim(),
        })
        if (result?.status === 200 || result?.status === 201) {
          toast.success(result?.data?.message || 'Message sent successfully!')
          resetForm()
        } else {
          toast.error(getApiErrorMessage(result, 'Failed to send message.'))
        }
      } finally {
        setIsSubmitting(false)
      }
    },
  })

  return (
    <>
      <Header />
      <div className='max-w-7xl mx-auto md:px-16 p-5 my-5'>
        <h1 className='text-center my-5 font-bold text-3xl'>Contact Us</h1>
        <p className='text-justify text-gray-700 max-w-4xl mx-auto'>
          Have questions about buying, selling, or managing your books on BookStore? Reach out to our team using the contact details below or send us a direct message.
        </p>

        <div className='grid grid-cols-1 md:grid-cols-3 gap-6 items-center max-w-5xl mx-auto py-8'>
          <div className='flex items-center'>
            <div className='w-12 h-12 rounded-full flex items-center justify-center bg-gray-200 shrink-0'>
              <FaLocationPin />
            </div>
            <p className='ms-4 text-gray-800'>123 Main Street, 12345678</p>
          </div>

          <div className='flex items-center'>
            <div className='w-12 h-12 rounded-full flex items-center justify-center bg-gray-200 shrink-0'>
              <FaPhoneAlt />
            </div>
            <p className='ms-4 text-gray-800'>1234567891</p>
          </div>

          <div className='flex items-center'>
            <div className='w-12 h-12 rounded-full flex items-center justify-center bg-gray-200 shrink-0'>
              <MdEmail />
            </div>
            <p className='ms-4 text-gray-800'>bookstore@gmail.com</p>
          </div>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-2 gap-10 my-5 max-w-5xl mx-auto items-stretch'>
          <div className='bg-gray-200 p-6 rounded-lg shadow-sm'>
            <h2 className='font-semibold text-2xl text-center mb-6'>Send Us Message</h2>
            <form onSubmit={formik.handleSubmit} noValidate className='space-y-4'>
              <div>
                <input
                  type='text'
                  name='name'
                  value={formik.values.name}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder='Name'
                  className='bg-white w-full p-2.5 rounded focus:outline-none focus:ring-2 focus:ring-black'
                />
                {formik.touched.name && formik.errors.name && (
                  <p className='text-xs text-red-600 mt-1'>{formik.errors.name}</p>
                )}
              </div>

              <div>
                <input
                  type='email'
                  name='email'
                  value={formik.values.email}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder='Email'
                  className='bg-white w-full p-2.5 rounded focus:outline-none focus:ring-2 focus:ring-black'
                />
                {formik.touched.email && formik.errors.email && (
                  <p className='text-xs text-red-600 mt-1'>{formik.errors.email}</p>
                )}
              </div>

              <div>
                <textarea
                  rows={5}
                  name='message'
                  value={formik.values.message}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder='Message'
                  className='bg-white w-full p-2.5 rounded focus:outline-none focus:ring-2 focus:ring-black resize-none'
                />
                {formik.touched.message && formik.errors.message && (
                  <p className='text-xs text-red-600 mt-1'>{formik.errors.message}</p>
                )}
              </div>

              <div>
                <button
                  type='submit'
                  disabled={isSubmitting}
                  className='bg-black hover:bg-gray-800 disabled:opacity-60 p-2.5 w-full text-white text-lg flex justify-center items-center rounded cursor-pointer transition'
                >
                  <FaPaperPlane className='me-2' />
                  {isSubmitting ? 'Sending...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>

          <div className='rounded-lg overflow-hidden shadow-sm min-h-[380px]'>
            <iframe
              title='BookStore Location Map'
              src='https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d8094208.571792176!2d82.37510368710939!3d7.868858051238832!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3b080ffce877d5ef%3A0x8bef6870ad11b98!2sLuminar%20Technolab!5e0!3m2!1sen!2sin!4v1789548904500!5m2!1sen!2sin'
              width='100%'
              height='100%'
              style={{ border: 0, minHeight: '380px' }}
              allowFullScreen
              loading='lazy'
              referrerPolicy='strict-origin-when-cross-origin'
            ></iframe>
          </div>
        </div>
      </div>
    </>
  )
}

export default Contact
