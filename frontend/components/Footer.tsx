import Link from 'next/link';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-gray-scale bg-primary/10 mt-auto border-t px-4 py-6">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <nav className="flex flex-col gap-1 text-sm">
          <Link href="/contact" className="text-txt-main/80 hover:text-txt-main">
            &rsaquo; お問い合わせ
          </Link>
          <Link href="/terms" className="text-txt-main/80 hover:text-txt-main">
            &rsaquo; ご利用について
          </Link>
        </nav>
        <p className="text-txt-main/50 text-left text-[10px] md:text-right">
          &copy; {currentYear} めぐり結び
        </p>
      </div>
    </footer>
  );
}
