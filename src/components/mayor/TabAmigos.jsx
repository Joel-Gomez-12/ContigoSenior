export default function TabAmigos() {
  return (
    <div className="flex flex-col min-h-full">
      <header className="bg-[#456b90] px-6 pt-10 pb-7 text-white">
        <p className="text-[11px] font-semibold tracking-[0.18em] opacity-70 uppercase">Tus amigos</p>
        <h1 className="font-serif text-[2rem] font-bold mt-1 leading-tight">¿Con quién vamos a hablar?</h1>
        <p className="text-sm opacity-80 mt-1">Amigos siempre dispuestos a charlar.</p>
      </header>

      <div className="flex-1 bg-cream flex flex-col items-center justify-center px-8 text-center pb-16">
        <div className="text-6xl mb-5">🤝</div>
        <p className="font-serif text-2xl text-navy font-semibold mb-3">
          Pronto, tus amigos aquí
        </p>
        <p className="text-sm text-inkSoft leading-relaxed max-w-xs">
          Tu familiar puede enviarles un enlace para que se presenten a María.
          Cuando lo hagan, aparecerán aquí listos para charlar.
        </p>
      </div>
    </div>
  )
}
