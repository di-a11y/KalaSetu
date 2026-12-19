import React from 'react'
import {Routes,Route} from 'react-router-dom'
import Home from './pages/Home'
import Clothing from './pages/Clothing'
import About from './pages/About'
import Contact from './pages/Contact'
import Product from './pages/Product'
import Cart from './pages/Cart'
import Login from './pages/Login'
import Profile from './pages/Profile'
import PlaceOrder from './pages/PlaceOrder'
import Orders from './pages/Orders'
import MeetArtisans from './pages/MeetArtisans'
import ArtisanProfile from './pages/ArtisanProfile'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import NewArrivals from "./pages/Clothing/NewArrivals"; 
import KurtasSets from './pages/Clothing/KurtasSets'
import Dresses from './pages/Clothing/Dresses'
import TopsBlouses from './pages/Clothing/TopsBlouses'
import SearchBar from './components/SearchBar'
import LoginPrompt from './components/LoginPrompt'
import RequireLogin from './components/RequireLogin'
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const App = () => {
  return (
    <div >
      <ToastContainer />
      <LoginPrompt />
      <Navbar />
      <SearchBar />
      <Routes>
        <Route path='/' element={<Home/>} />
        <Route path='/clothing' element={<Clothing/>} />
        <Route path='/about' element={<About/>} />
        <Route path='/about/team' element={<About focus="team"/>} />
        <Route path='/contact' element={<Contact/>} />
        <Route path='/product/:productId' element={<Product/>} />
        <Route path='/artisans' element={<MeetArtisans/>} />
        <Route path='/artisan/:artisanId' element={<ArtisanProfile/>} />
        <Route path='/Cart' element={<RequireLogin reason="viewCart"><Cart/></RequireLogin>} />
        <Route path='/login' element={<Login/>} />
        <Route path='/place-order' element={<RequireLogin reason="checkout"><PlaceOrder/></RequireLogin>} />
        <Route path='/orders' element={<RequireLogin reason="orders"><Orders/></RequireLogin>} />
        <Route path='/profile' element={<RequireLogin reason="profile"><Profile/></RequireLogin>} />
        <Route path="/NewArrivals" element={<NewArrivals />} />
        <Route path="/KurtasSets" element={<KurtasSets />} />
        <Route path="/Dresses" element={<Dresses />} />
        <Route path="/topsBlouses" element={<TopsBlouses />} />
      </Routes>
      <Footer />

      
      
    </div>
  )
}

export default App
