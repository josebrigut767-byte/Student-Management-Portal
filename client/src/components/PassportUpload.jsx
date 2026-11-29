import { useEffect, useRef, useState } from 'react';
import { validatePassport } from '../utils/validators';

export default function PassportUpload({ file, error, onChange }) {
  const [preview, setPreview] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!file) { setPreview(null); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handle = (e) => {
    const picked = e.target.files?.[0] || null;
    const problem = validatePassport(picked);
    onChange(picked, problem);
    if (problem && inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className={`field${error ? ' invalid' : ''}`}>
      <label htmlFor="passport">Passport photograph</label>
      <div className="upload">
        <div className="upload-preview">
          {preview ? <img src={preview} alt="Passport preview" /> : <span>Preview appears here</span>}
        </div>
        <div>
          <input ref={inputRef} id="passport" name="passport" type="file" accept="image/jpeg,image/png" onChange={handle} aria-invalid={!!error} />
          <p className="hint muted" style={{ margin: '.4rem 0 0', fontSize: '.8rem' }}>JPG, JPEG or PNG, up to 2 MB. Use a clear, front-facing photo.</p>
          {file && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { if (inputRef.current) inputRef.current.value = ''; onChange(null, ''); }}>Remove photo</button>}
        </div>
      </div>
      {error && <span className="error-text">{error}</span>}
    </div>
  );
}
