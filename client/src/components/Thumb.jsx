export default function Thumb({ url, className = 'thumb' }) {
  return url ? <img className={className} src={url} alt="" loading="lazy" /> : <div className={className} />;
}
