import Image from "next/image";
import Link from "next/link";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/60 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/safeton-logo.png"
            alt="SafeTon"
            width={40}
            height={40}
            className="rounded-full"
          />
          <div>
            <p className="text-sm font-bold text-white leading-tight">NFTon</p>
            <p className="text-[11px] text-gray-400">Layered NFT collection generator</p>
          </div>
        </Link>
        <a
          href="https://safeton.fun"
          target="_blank"
          rel="noreferrer"
          className="rounded-2xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-gray-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          SafeTon / Moonpad
        </a>
      </div>
    </header>
  );
}
