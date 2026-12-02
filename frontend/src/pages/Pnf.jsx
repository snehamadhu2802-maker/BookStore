import { Link } from 'react-router-dom'

function Pnf() {
  return (
    <div className='min-h-screen flex justify-center items-center flex-col px-4 text-center'>
      <img
        className='w-full max-w-sm rounded'
        src='https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSVFB-e5Ik94wwx6I1-Rs6XFwUtV5ANx56IZLopjbPJlA&s=10'
        alt='Page Not Found'
      />
      <h1 className='text-2xl font-bold mt-4'>Ohh Noo!!!</h1>
      <p className='text-gray-600 mt-1'>The page you are looking for is not available.</p>
      <Link
        to='/'
        className='bg-black hover:bg-gray-800 mt-5 px-5 py-2.5 text-white rounded font-medium transition'
      >
        Back to Home
      </Link>
    </div>
  )
}

export default Pnf
