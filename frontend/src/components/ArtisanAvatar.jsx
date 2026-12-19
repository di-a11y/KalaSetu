import { useState } from 'react';

/* Round artisan photo with a FIXED size.
   The size is set with inline styles (not Tailwind classes), so a large uploaded
   photo can never stretch the page. If the photo is missing or fails to load,
   the first letter of the artisan's name is shown instead. */
const ArtisanAvatar = ({ src, name, size = 48 }) => {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <div
      style={{
        width: size, height: size, minWidth: size, minHeight: size, flexShrink: 0,
        borderRadius: '50%', overflow: 'hidden',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#f3e3b5', color: '#8b6914', border: '1px solid #e2c98a',
        fontFamily: 'Georgia, serif', fontWeight: 700, fontSize: Math.round(size * 0.4),
      }}
    >
      {showImage ? (
        <img
          src={src}
          alt={name || 'Artisan'}
          onError={() => setFailedSrc(src)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        (name || '?').charAt(0).toUpperCase()
      )}
    </div>
  );
};

export default ArtisanAvatar;
