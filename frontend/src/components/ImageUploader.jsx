import { useEffect, useId, useRef, useState } from 'react';
import { getImageUrl } from '../utils/getImageUrl.js';

export const MAX_IMAGE_MB = 5;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

// Controlled file input with a live preview. `currentImage` is the stored path shown while editing.
export default function ImageUploader({ file, onChange, currentImage, error }) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [localError, setLocalError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Clearing the file from the parent (after save / cancel) must also clear the native input.
  useEffect(() => {
    if (!file && inputRef.current) inputRef.current.value = '';
  }, [file]);

  const handleChange = (event) => {
    const picked = event.target.files?.[0];
    if (!picked) return;

    let problem = '';
    if (!ALLOWED_TYPES.has(picked.type)) problem = 'Choose a JPEG, PNG, GIF, or WebP image.';
    else if (picked.size > MAX_IMAGE_MB * 1024 * 1024) problem = `Image must be ${MAX_IMAGE_MB} MB or smaller.`;

    setLocalError(problem);
    if (problem) {
      event.target.value = '';
      onChange(null);
      return;
    }
    onChange(picked);
  };

  const shownSrc = previewUrl || (currentImage ? getImageUrl(currentImage) : '');
  const message = localError || error;

  return (
    <div className="image-uploader">
      <label htmlFor={inputId}>Product image</label>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        onChange={handleChange}
        aria-invalid={Boolean(message)}
      />
      <small className="muted">JPEG, PNG, GIF, or WebP; maximum {MAX_IMAGE_MB} MB.</small>
      {message && <small className="field-error">{message}</small>}
      {shownSrc && (
        <figure className="preview-figure">
          <img className="image-preview" src={shownSrc} alt={previewUrl ? 'New image preview' : 'Current product image'} />
          <figcaption className="muted">
            {previewUrl ? 'New image (not saved yet)' : 'Current image'}
            {previewUrl && (
              <button type="button" className="link-button" onClick={() => onChange(null)}>Remove selection</button>
            )}
          </figcaption>
        </figure>
      )}
    </div>
  );
}
