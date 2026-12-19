import { useState, useContext } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import search_icon from "../assets/frontend_assets/search_icon.png";
import profile_icon from "../assets/frontend_assets/profile_icon.png";
import cart_icon from "../assets/frontend_assets/cart_icon.png";
import menu_icon from "../assets/frontend_assets/menu_icon.png";
import dropdown_icon from "../assets/frontend_assets/dropdown_icon.png";
import { ShopContext } from "../context/ShopContext";
import SearchBar from "./SearchBar";
// FIX: Orders is a PAGE, navigated to via the router — it should never be
// imported directly into Navbar. That import was also pointing at the
// wrong folder (Orders.jsx lives in src/pages, not src/components), which
// is what Vite's "Failed to resolve import" error was complaining about.

const Navbar = () => {
  const [visible, setVisible] = useState(false);

  // ✅ FIX: all from ONE useContext call — no more double declaration
  const {
    search,
    setSearch,
    showSearch,
    setShowSearch,
    getCartCount,
    token,
    requireLogin = () => true,   // shows the "please sign in" message for visitors who are not signed in
  } = useContext(ShopContext);

  const navigate = useNavigate();
  const { setToken } = useContext(ShopContext);   // or however you expose it

  const handleLogout = () => {
    setToken('');                    // clear token from context
    localStorage.removeItem('token'); // clear from storage
    navigate('/login');              // redirect to login page
  };

  return (
    <>
      {/*
        SearchBar lives OUTSIDE the <header> so it can overlay
        the entire page with its backdrop. It self-hides when
        showSearch is false (returns null).
      */}
      <SearchBar />

      <header className="w-full font-medium bg-[#B7A167] relative z-40">

        <div className="flex items-center justify-between px-8 py-5">

          {/* Logo */}
          <Link to="/">
            <div>
              <div className="flex items-baseline gap-2 cursor-pointer">
                <h1 className="text-4xl font-bold font-serif tracking-tight">कला</h1>
                <span className="text-2xl font-serif tracking-wide">SETU</span>
              </div>
              <p className="italic text-sm mt-1 text-[#2f2616]">
                Bridging artisans to the world
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-6">

            {/*
              ✅ Search icon — clicking sets showSearch=true which
              renders the full SearchBar overlay (like Adidas)
            */}
            <button
              onClick={() => { setShowSearch(true); setSearch(''); }}
              className="p-1 hover:opacity-60 transition-opacity"
              title="Search"
            >
              <img src={search_icon} alt="search" className="w-5" />
            </button>

            {/* Profile dropdown */}
            <div className="group relative">
              <img
                src={profile_icon}
                alt="profile"
                className="w-5 cursor-pointer"
                onClick={() => requireLogin('profile')}
              />
              {/* The menu is only for signed-in customers. Everyone else gets the sign-in message when they click the icon. */}
              <div className={`${token ? 'group-hover:block' : ''} hidden absolute dropdown-menu right-0 pt-4 z-50`}>
                <div className="flex flex-col gap-2 w-36 py-3 px-5 bg-amber-100 text-gray-500 rounded">
                  <NavLink to="/Profile" className="cursor-pointer hover:text-black">My Profile</NavLink>
                  {/*
                    FIX: was onClick={Orders} — passing the Orders component
                    itself as a click handler, which doesn't navigate or
                    render anything. Orders is a routed page, so this just
                    links to it like every other nav item below.
                  */}
                  <NavLink to="/orders" className="cursor-pointer hover:text-black">Orders</NavLink>
                  <p onClick={handleLogout} className="cursor-pointer hover:text-black">Logout</p>
                </div>
              </div>
            </div>

            {/* ✅ FIX: lowercase /cart */}
            <Link
              to="/cart"
              className="relative"
              onClick={(e) => { if (!requireLogin('viewCart')) e.preventDefault(); }}
            >
              <img src={cart_icon} alt="cart" className="w-5 min-w-5" />
              <p className="absolute right-[-5px] bottom-[-5px] w-4 text-center leading-4 bg-black text-white aspect-square rounded-full text-[8px]">
                {getCartCount()}
              </p>
            </Link>

            {/* Mobile menu toggle */}
            <img
              onClick={() => setVisible(true)}
              src={menu_icon}
              alt="menu"
              className="w-5 cursor-pointer sm:hidden"
            />
          </div>

          {/* Mobile sidebar */}
          <div className={`fixed top-0 right-0 bottom-0 z-50 overflow-hidden bg-white transition-all duration-300 ${visible ? 'w-full' : 'w-0'}`}>
            <div className="flex flex-col text-gray-600">
              <div onClick={() => setVisible(false)} className="flex items-center gap-4 p-3 cursor-pointer">
                <img className="h-4 rotate-180" src={dropdown_icon} alt="back" />
                <p>Back</p>
              </div>
              <NavLink onClick={() => setVisible(false)} className="py-2 pl-6 border" to="/About">About</NavLink>
              <NavLink onClick={() => setVisible(false)} className="py-2 pl-6 border" to="/Handicrafts">Handicrafts</NavLink>
              <NavLink onClick={() => setVisible(false)} className="py-2 pl-6 border" to="/Clothing">Clothing</NavLink>
              <NavLink onClick={() => setVisible(false)} className="py-2 pl-6 border" to="/Endangered">Endangered</NavLink>
              <NavLink onClick={() => setVisible(false)} className="py-2 pl-6 border" to="/Artisans">Artisans</NavLink>
              <NavLink onClick={() => setVisible(false)} className="py-2 pl-6 border" to="/Stories">Stories</NavLink>
            </div>
          </div>
        </div>

        {/* Desktop nav */}
        <nav className="hidden sm:block bg-[#EACD84] px-8 py-2 relative z-10">
          <ul className="flex space-x-6 text-sm md:text-base text-black">

            <li className="relative group cursor-pointer">
              <span className="hover:underline">About</span>
              <div className="absolute hidden group-hover:block top-full left-0 pt-3 z-50">
                <div className="flex flex-col gap-2 w-44 py-3 px-4 bg-amber-100 text-gray-700 rounded shadow-lg">
                  <NavLink to="/About" className="hover:text-black">Our Mission</NavLink>
                  <NavLink to="/About/team" className="hover:text-black">Team</NavLink>
                </div>
              </div>
            </li>

            <li className="relative group cursor-pointer">
              <span className="hover:underline">Handicrafts</span>
              <div className="absolute hidden group-hover:block top-full left-0 pt-3 z-50">
                <div className="flex flex-col gap-2 w-44 py-3 px-4 bg-amber-100 text-gray-700 rounded shadow-lg">
                  <NavLink to="/handicrafts/all" className="hover:text-black">All Items</NavLink>
                  <NavLink to="/handicrafts/popular" className="hover:text-black">Popular</NavLink>
                </div>
              </div>
            </li>

            <li className="relative group cursor-pointer">
              <span className="hover:underline">Clothing</span>
              <div className="absolute left-0 top-full pt-4 hidden group-hover:block z-50">
                <div className="w-[750px] bg-amber-100 shadow-lg rounded p-6">
                  <div className="grid grid-cols-4 gap-10 text-sm">
                    <div>
                      <h3 className="font-semibold mb-3">Women</h3>
                      <ul className="space-y-2 text-gray-600">
                        <li><NavLink to="/NewArrivals" className="hover:text-black">New Arrivals</NavLink></li>
                        <li><NavLink to="/KurtasSets" className="hover:text-black">Kurtas & Sets</NavLink></li>
                        <li><NavLink to="/Dresses" className="hover:text-black">Dresses</NavLink></li>
                        <li><NavLink to="/topsBlouses" className="hover:text-black">Tops & Blouses</NavLink></li>
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold mb-3">Men</h3>
                      <ul className="space-y-2 text-gray-600">
                        <li><NavLink to="/handicrafts/allClothing" className="hover:text-black">All Clothing</NavLink></li>
                        <li><NavLink to="/handicrafts/men/kurtas" className="hover:text-black">Kurtas</NavLink></li>
                        <li><NavLink to="/handicrafts/men/shirts" className="hover:text-black">Shirts</NavLink></li>
                        <li><NavLink to="/handicrafts/men/shorts" className="hover:text-black">Shorts</NavLink></li>
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold mb-3">Kids</h3>
                      <ul className="space-y-2 text-gray-600">
                        <li><NavLink to="/handicrafts/kids/clothing" className="hover:text-black">Kids Clothing</NavLink></li>
                        <li><NavLink to="/handicrafts/kids/furnishing" className="hover:text-black">Furnishing</NavLink></li>
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold mb-3">Crafts</h3>
                      <ul className="space-y-2 text-gray-600">
                        <li><NavLink to="/handicrafts/crafts/allReds" className="hover:text-black">All Reds</NavLink></li>
                        <li><NavLink to="/handicrafts/crafts/mirror-work" className="hover:text-black">Mirror Work</NavLink></li>
                        <li><NavLink to="/handicrafts/crafts/applique" className="hover:text-black">Applique</NavLink></li>
                        <li><NavLink to="/handicrafts/crafts/hand-embroidery" className="hover:text-black">Hand Embroidery</NavLink></li>
                        <li><NavLink to="/handicrafts/crafts/ikat" className="hover:text-black">Ikat</NavLink></li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </li>

            <li className="relative group cursor-pointer">
              <span className="hover:underline">Endangered</span>
            </li>

            <li className="relative group cursor-pointer">
              <span className="hover:underline">Accessories</span>
              <div className="absolute hidden group-hover:block top-full left-0 pt-3 z-50">
                <div className="flex flex-col gap-2 w-44 py-3 px-4 bg-amber-100 text-gray-700 rounded shadow-lg">
                  <NavLink to="/stories/latest" className="hover:text-black">Neckpiece</NavLink>
                  <NavLink to="/stories/artisans" className="hover:text-black">Earrings</NavLink>
                </div>
              </div>
            </li>

            <li className="relative group cursor-pointer">
              <NavLink to="/artisans" className="hover:underline">Artisans</NavLink>
            </li>

            <li className="relative group cursor-pointer">
              <span className="hover:underline">Stories</span>
              <div className="absolute hidden group-hover:block top-full left-0 pt-3 z-50">
                <div className="flex flex-col gap-2 w-44 py-3 px-4 bg-amber-100 text-gray-700 rounded shadow-lg">
                  <NavLink to="/stories/latest" className="hover:text-black">Latest</NavLink>
                  <NavLink to="/stories/artisans" className="hover:text-black">Artisan Stories</NavLink>
                </div>
              </div>
            </li>

          </ul>
        </nav>
      </header>
    </>
  );
};

export default Navbar;
