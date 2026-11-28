import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Services from '../components/Services'
import About from '../components/About'
import InstagramShowcase from '../components/InstagramShowcase'
import GlobalPointerLight from '../components/GlobalPointerLight'

export default function HomePage() {
  return (
    <div className="app">
      <GlobalPointerLight />
      <Navbar />
      <main>
        <Hero />
        <Services />
        <InstagramShowcase />
        <About />
      </main>
    </div>
  )
}
