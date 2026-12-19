import { useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { ShopContext } from '../context/ShopContext';
import ArtisanAvatar from '../components/ArtisanAvatar';

const locationOf = (a) => [a.village, a.state].filter(Boolean).join(', ');

const memberSinceOf = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '';

/* ════════════════════════════════════════
   ARTISAN PROFILE  (/artisan/:artisanId)
   The maker's story, then everything they sell.
════════════════════════════════════════ */
const ArtisanProfile = () => {
  const { artisanId } = useParams();
  const { backendUrl, currency } = useContext(ShopContext);

  const [data,   setData]   = useState(null);          // { artisan, products }
  const [status, setStatus] = useState('loading');     // loading | ok | missing | error

  useEffect(() => {
    window.scrollTo(0, 0);
    let cancelled = false;
    setStatus('loading');

    const load = async () => {
      try {
        const response = await axios.get(`${backendUrl}/api/artisan/${artisanId}`);
        if (cancelled) return;
        if (response.data.success) {
          setData({ artisan: response.data.artisan, products: response.data.products });
          setStatus('ok');
        } else {
          setStatus('missing');   // unknown, not verified yet, or no longer active
        }
      } catch (error) {
        console.log(error);
        if (!cancelled) setStatus('error');
      }
    };
    load();

    return () => { cancelled = true; };
  }, [backendUrl, artisanId]);

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-gray-400 animate-pulse">Loading artisan…</p>
      </div>
    );
  }

  if (status !== 'ok') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Georgia, serif' }}>
          {status === 'missing' ? 'We couldn’t find this artisan' : 'Something went wrong'}
        </h1>
        <p className="text-sm text-gray-500 max-w-md">
          {status === 'missing'
            ? 'This profile may not be available any more. You can meet our other artisans instead.'
            : 'We couldn’t load this profile. Please try again in a moment.'}
        </p>
        <Link to="/artisans" className="px-8 py-3 bg-black text-white text-sm font-bold hover:bg-gray-800 transition-colors">
          Meet the Artisans
        </Link>
      </div>
    );
  }

  const { artisan, products } = data;
  const storyParagraphs = (artisan.story || '').split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const since = memberSinceOf(artisan.memberSince);

  return (
    <div>
      {/* ── Hero ── */}
      <div style={{ background: '#fdf6e3', borderBottom: '1px solid #ecdcae' }}>
        <div className="max-w-screen-xl mx-auto px-4 sm:px-8 py-10 flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
          <ArtisanAvatar src={artisan.photo} name={artisan.name} size={128} />

          <div className="flex flex-col gap-2 items-center sm:items-start">
            <h1 className="text-3xl sm:text-4xl font-bold" style={{ fontFamily: 'Georgia, serif' }}>
              {artisan.name}
            </h1>
            <p className="text-base text-[#8b6914] font-medium">{artisan.craft}</p>
            {locationOf(artisan) && <p className="text-sm text-gray-600">📍 {locationOf(artisan)}</p>}

            <div className="flex flex-wrap gap-2 mt-1 justify-center sm:justify-start">
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-green-50 text-green-800 border border-green-200">
                ✓ Verified artisan
              </span>
              {since && (
                <span className="text-xs px-3 py-1 rounded-full bg-white text-gray-600 border border-gray-200">
                  On KalaSetu since {since}
                </span>
              )}
              {artisan.languages?.length > 0 && (
                <span className="text-xs px-3 py-1 rounded-full bg-white text-gray-600 border border-gray-200">
                  Speaks {artisan.languages.join(', ')}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Story ── */}
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-10">
        <h2 className="text-2xl font-bold mb-4" style={{ fontFamily: 'Georgia, serif' }}>Their story</h2>
        {storyParagraphs.length > 0 ? (
          <div className="space-y-4 text-gray-700 leading-relaxed">
            {storyParagraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
          </div>
        ) : (
          <p className="text-gray-500 text-sm">{artisan.name} hasn’t shared their story yet.</p>
        )}
      </div>

      {/* ── Products ── */}
      <div className="border-t border-gray-200 max-w-screen-xl mx-auto px-4 sm:px-8 py-10">
        <h2 className="text-2xl font-bold mb-6" style={{ fontFamily: 'Georgia, serif' }}>
          Made by {artisan.name.split(' ')[0]}
          <span className="text-gray-400 font-normal text-lg"> ({products.length})</span>
        </h2>

        {products.length === 0 ? (
          <p className="text-sm text-gray-500">No products are listed yet. Check back soon.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((product) => (
              <Link key={product._id} to={`/product/${product._id}`} className="group">
                <div className="overflow-hidden bg-gray-100 mb-2" style={{ aspectRatio: '3/4' }}>
                  <img
                    src={product.images?.[0]}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <p className="text-sm font-medium text-gray-800 group-hover:underline leading-snug">{product.name}</p>
                <p className="text-sm font-semibold">{currency}{Number(product.price).toLocaleString('en-IN')}</p>
                {product.madeToOrder && (
                  <p className="text-[11px] text-[#8b6914] mt-0.5">Made to order · {product.leadTimeDays} days</p>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ArtisanProfile;
