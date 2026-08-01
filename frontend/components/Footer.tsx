// frontend/components/Footer.tsx
export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-gray-scale bg-primary/10 mt-auto border-t px-4 py-6">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <nav className="flex flex-col gap-1 text-sm">
          <a href="/contact" className="text-txt-main/80 hover:text-txt-main">
            &rsaquo; お問い合わせ
          </a>
          <a href="/guide" className="text-txt-main/80 hover:text-txt-main">
            &rsaquo; ご利用について
          </a>
        </nav>
        <p className="text-txt-main/50 text-right text-[10px]">&copy; {currentYear} めぐり結び</p>
      </div>
    </footer>
  );
}
