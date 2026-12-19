import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShopContext } from '../context/ShopContext';
import { LoginPromptCard } from './LoginPrompt';
import { useLocation } from 'react-router-dom';

/* Wraps a page that needs an account (bag, checkout, orders, profile).
   Signed-in visitors see the page. Everyone else sees the same friendly sign-in card,
   so a direct link or a bookmark never shows a half-working page. */
const RequireLogin = ({ reason = 'profile', children }) => {
  const { token } = useContext(ShopContext);
  const navigate = useNavigate();
  const location = useLocation();

  if (token) return children;

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12" style={{ background: '#fbf6ea' }}>
      <LoginPromptCard
        reason={reason}
        onSignIn={() => navigate('/login', { state: { from: location.pathname + location.search } })}
        onDismiss={() => navigate('/')}
        dismissLabel="Back to Home"
      />
    </div>
  );
};

export default RequireLogin;
