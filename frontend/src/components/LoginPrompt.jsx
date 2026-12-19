import { useContext, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShopContext } from '../context/ShopContext';

/* ─────────────────────────────────────────────
   "Please sign in" message
   Shown when a visitor who is not signed in tries to add to the bag, save a favourite,
   open the bag, or open their profile. The same card is used as a pop-up (LoginPrompt)
   and as a full page for direct links (RequireLogin).
───────────────────────────────────────────── */

const REASONS = {
  cart: {
    icon: 'bag',
    title: 'Sign in to add to your bag',
    text: 'Create a free KalaSetu account or sign in to save this piece to your bag and check out securely.',
  },
  wishlist: {
    icon: 'heart',
    title: 'Sign in to save your favourites',
    text: 'Keep the crafts you love in one place. Sign in or create a free account to start your wishlist.',
  },
  viewCart: {
    icon: 'bag',
    title: 'Sign in to view your bag',
    text: 'Your bag is saved to your account, so it is waiting for you on any device.',
  },
  checkout: {
    icon: 'bag',
    title: 'Sign in to check out',
    text: 'Sign in or create an account so we can place your order and keep you updated.',
  },
  orders: {
    icon: 'bag',
    title: 'Sign in to see your orders',
    text: 'Track your orders and see everything you have bought from our artisans.',
  },
  profile: {
    icon: 'user',
    title: 'Welcome to KalaSetu',
    text: 'Sign in to see your profile and orders, or create an account. It takes under a minute.',
  },
};

const ICON_PATHS = {
  bag: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 11H4L5 9z',
  heart: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z',
  user: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
};

/* The card itself */
export const LoginPromptCard = ({ reason = 'profile', onSignIn, onDismiss, dismissLabel = 'Continue browsing', titleId }) => {
  const copy = REASONS[reason] || REASONS.profile;

  return (
    <div
      className="w-full max-w-md overflow-hidden shadow-2xl"
      style={{ background: '#fdf6e3', border: '1px solid #c9a96e' }}
    >
      {/* Brand band */}
      <div className="px-6 py-4 flex items-baseline justify-between" style={{ background: '#B7A167' }}>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold font-serif tracking-tight">कला</span>
          <span className="text-lg font-serif tracking-wide">SETU</span>
        </div>
        <span className="text-[11px] italic" style={{ color: '#2f2616' }}>Every Purchase Preserves a Tradition.</span>
      </div>

      <div className="px-6 sm:px-8 py-8 text-center">
        <div
          className="mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-4"
          style={{ background: '#EACD84', border: '1px solid #c9a96e' }}
        >
          <svg className="w-7 h-7" fill="none" stroke="#2f2616" strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS[copy.icon]} />
          </svg>
        </div>

        <h2 id={titleId} className="text-2xl font-bold mb-2" style={{ fontFamily: 'Georgia, serif', color: '#2c1a0e' }}>
          {copy.title}
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: '#6b5a3a' }}>{copy.text}</p>

        <button
          onClick={onSignIn}
          autoFocus
          className="mt-6 w-full py-3.5 bg-black text-white text-sm font-bold uppercase tracking-wide hover:bg-gray-800 active:scale-[.98] transition-all duration-150"
        >
          Sign In / Register
        </button>

        <p className="text-xs mt-3" style={{ color: '#8a7650' }}>
          New here? Registering takes under a minute. All we need is your email.
        </p>

        <button
          onClick={onDismiss}
          className="mt-4 text-xs underline hover:opacity-70 transition-opacity"
          style={{ color: '#6b5a3a' }}
        >
          {dismissLabel}
        </button>
      </div>
    </div>
  );
};

/* Opens the sign-in page and remembers where the visitor was, so they come back there afterwards */
const useGoToLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  return () => navigate('/login', { state: { from: location.pathname + location.search } });
};

/* Pop-up version. Render once, in App. */
export const LoginPrompt = () => {
  const { loginPrompt, closeLoginPrompt } = useContext(ShopContext);
  const goToLogin = useGoToLogin();

  useEffect(() => {
    if (!loginPrompt) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') closeLoginPrompt(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loginPrompt, closeLoginPrompt]);

  if (!loginPrompt) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center px-4 py-6 overflow-y-auto"
      style={{ background: 'rgba(44,26,14,0.55)' }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) closeLoginPrompt(); }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-prompt-title"
    >
      <LoginPromptCard
        reason={loginPrompt}
        titleId="login-prompt-title"
        onSignIn={() => { closeLoginPrompt(); goToLogin(); }}
        onDismiss={closeLoginPrompt}
      />
    </div>
  );
};

export default LoginPrompt;
