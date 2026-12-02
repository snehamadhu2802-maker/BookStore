function Preloader1() {
  return (
    <div className='flex flex-col justify-center items-center w-full h-screen bg-white px-4'>
      <img
        className='max-w-xs w-full object-contain'
        src='https://usagif.com/wp-content/uploads/gifs/book-75.gif'
        alt='Loading BookStore'
      />
      <p className='mt-3 text-gray-600 font-medium tracking-wide'>Loading BookStore...</p>
    </div>
  )
}

export default Preloader1
