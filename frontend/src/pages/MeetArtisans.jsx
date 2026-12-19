import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ShopContext } from '../context/ShopContext';
import ArtisanAvatar from '../components/ArtisanAvatar';

const locationOf = (a) => [a.village, a.state].filter(Boolean).join(', ');

/* ════════════════════════════════════════
   MEET THE ARTISANS  (/artisans)
   Every verified artisan on KalaSetu.
════════════════════════════════════════ */
const MeetArtisans = () => {
  const { backendUrl } = useContext(ShopContext);

  const [artisans, setArtisans] = useState([]);
  const [status,   setStatus]   = useState('loading');   // loading | ok | error
  const [query,    setQuery]    = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    let cancelled = false;

    const load = async () => {
      try {
        const response = await axios.get(backendUrl + '/api/artisan/list');
        if (cancelled) return;
        if (response.data.success) {
          setArtisans(response.data.artisans);
          setStatus('ok');
        } else {
          setStatus('error');
        }
      } catch (error) {
        console.log(error);
        if (!cancelled) setStatus('error');
      }
    };
    load();

    return () => { cancelled = true; };
  }, [backendUrl]);

  const q = query.trim().toLowerCase();
  const visible = q
    ? artisans.filter((a) => [a.name, a.craft, a.state, a.village].filter(Boolean).join(' ').toLowerCase().includes(q))
    : artisans;

  return (
    <div className="max-w-screen-xl mx-auto px-4 sm:px-8 py-10">

      {/* Heading */}
      <div className="text-center max-w-2xl mx-auto mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold mb-3" style={{ fontFamily: 'Georgia, serif' }}>
          Meet the Artisans
        </h1>
        <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
          Every piece on KalaSetu is made by a real person. Get to know the hands, the villages
          and the traditions behind them.
        </p>
      </div>

      {/* Search */}
      {status === 'ok' && artisans.length > 0 && (
        <div className="max-w-md mx-auto mb-8">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, craft or state"
            aria-label="Search artisans"
            className="w-full border border-gray-300 rounded-full px-5 py-2.5 text-sm outline-none focus:border-black"
          />
        </div>
      )}

      {/* Loading */}
      {status === 'loading' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="border border-gray-200 rounded-xl p-6 animate-pulse">
              <div className="flex gap-4 items-center">
                <div className="w-16 h-16 rounded-full bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-200 rounded w-2/3" />
                  <div className="h-2 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {status === 'error' && (
        <p className="text-center text-sm text-gray-500 py-16">
          We couldn’t load the artisans right now. Please try again in a moment.
        </p>
      )}

      {/* Empty */}
      {status === 'ok' && artisans.length === 0 && (
        <p className="text-center text-sm text-gray-500 py-16">
          Our first artisans are joining soon. Check back shortly.
        </p>
      )}

      {status === 'ok' && artisans.length > 0 && visible.length === 0 && (
        <p className="text-center text-sm text-gray-500 py-16">No artisans match “{query}”.</p>
      )}

      {/* Grid */}
      {status === 'ok' && visible.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((artisan) => (
            <Link
              key={artisan._id}
              to={`/artisan/${artisan._id}`}
              className="group flex items-center gap-4 border border-gray-200 rounded-xl p-5 hover:border-black hover:shadow-md transition-all"
            >
              <ArtisanAvatar src={artisan.photo} name={artisan.name} size={64} />
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 truncate group-hover:underline">{artisan.name}</p>
                <p className="text-sm text-[#8b6914] truncate">{artisan.craft}</p>
                {locationOf(artisan) && (
                  <p className="text-xs text-gray-500 truncate mt-0.5">{locationOf(artisan)}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default MeetArtisans;
