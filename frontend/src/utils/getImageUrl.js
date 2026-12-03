import { API_URL } from '../constants/config.js';

const API_ORIGIN = new URL(API_URL, window.location.origin).origin;

export const NO_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#211d19"/>' +
      '<text x="200" y="158" font-family="sans-serif" font-size="16" letter-spacing="3" fill="#c2a46899" text-anchor="middle">NO IMAGE</text></svg>'
  );

// Stored paths are relative (/uploads/images/x.jpg); external URLs pass through unchanged.
export const getImageUrl = (path) => {
  if (!path) return NO_IMAGE;
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
};

export const handleImageError = (event) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = NO_IMAGE;
};
