export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-neutral-200 px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <span className="text-sm font-bold tracking-[0.2em] uppercase">
            JEJAKLAB
          </span>
          <span className="text-xs tracking-[0.15em] uppercase text-neutral-500">
            3D FOOTWEAR LAB
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-24">
        <p className="mb-4 text-xs font-medium tracking-[0.2em] uppercase text-neutral-500">
          SEASON 01 / ADDITIVE FOOTWEAR
        </p>

        <h1 className="max-w-3xl text-5xl font-semibold tracking-tight sm:text-7xl">
          Printed for Every Foot.
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-neutral-600 sm:text-lg">
          Eksplorasi siluet sepatu cetak 3D tanpa lem dan tanpa jahitan. Dirancang
          secara digital, dicetak presisi sesuai kontur kakimu.
        </p>

        <div className="mt-10">
          <a
            href="#catalog"
            className="inline-flex items-center bg-neutral-950 px-6 py-3 text-xs font-medium tracking-[0.18em] uppercase text-white transition-colors hover:bg-neutral-800"
          >
            Explore Catalog
          </a>
        </div>
      </main>
    </div>
  );
}