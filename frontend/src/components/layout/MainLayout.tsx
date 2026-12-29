import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'

export default function MainLayout() {
  const { pathname } = useLocation()

  // Yangi sahifaga o'tganda yuqoriga qaytish
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main key={pathname} className="mx-auto w-full max-w-6xl flex-1 animate-fade-up px-4 py-8 sm:py-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
