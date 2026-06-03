// Para usar una foto real coloca la imagen en public/maria.jpg
// El componente la intentará cargar y mostrará esta ilustración SVG si falla.
import { useState } from 'react'

function MariaIllustration() {
  return (
    <svg viewBox="0 0 280 360" xmlns="http://www.w3.org/2000/svg" className="w-full h-full" aria-label="María">
      {/* Cuerpo / jersey */}
      <ellipse cx="140" cy="380" rx="130" ry="80"   fill="#3d5470" />
      <rect    x="62"   y="278" width="156" height="90" rx="18" fill="#3d5470" />
      {/* Cuello */}
      <rect    x="122"  y="238" width="36"  height="48" rx="8"  fill="#dba896" />
      {/* Cabeza */}
      <ellipse cx="140" cy="193" rx="68"   ry="72"   fill="#dba896" />
      {/* Pelo base */}
      <ellipse cx="140" cy="142" rx="70"   ry="58"   fill="#b2b2b2" />
      <ellipse cx="86"  cy="173" rx="22"   ry="36"   fill="#b2b2b2" />
      <ellipse cx="194" cy="173" rx="22"   ry="36"   fill="#b2b2b2" />
      {/* Moño */}
      <circle  cx="140" cy="110" r="26" fill="#a4a4a4" />
      <circle  cx="140" cy="94"  r="16" fill="#9c9c9c" />
      {/* Cejas */}
      <path d="M108 163 Q120 158 130 163" stroke="#8a7060" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M150 163 Q160 158 172 163" stroke="#8a7060" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* Ojos */}
      <ellipse cx="120" cy="175" rx="10" ry="9"  fill="white" />
      <ellipse cx="160" cy="175" rx="10" ry="9"  fill="white" />
      <circle  cx="121" cy="175" r="6"            fill="#5a4a3a" />
      <circle  cx="161" cy="175" r="6"            fill="#5a4a3a" />
      <circle  cx="123" cy="173" r="2.5"          fill="white" />
      <circle  cx="163" cy="173" r="2.5"          fill="white" />
      {/* Nariz */}
      <path d="M140 188 Q136 196 138 198 Q140 199 142 198 Q145 196 140 188" fill="#c89076" opacity="0.65" />
      {/* Sonrisa */}
      <path d="M124 212 Q140 225 156 212" stroke="#c07866" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* Colorete */}
      <ellipse cx="106" cy="190" rx="15" ry="9"  fill="#e8a090" opacity="0.35" />
      <ellipse cx="174" cy="190" rx="15" ry="9"  fill="#e8a090" opacity="0.35" />
    </svg>
  )
}

export default function MariaAvatar({ className = 'w-60 h-72 mx-auto' }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return <div className={className}><MariaIllustration /></div>
  }

  return (
    <img
      src="/maria.jpg"
      alt="María, tu compañera"
      onError={() => setFailed(true)}
      className={`${className} object-cover object-[center_15%]`}
    />
  )
}
