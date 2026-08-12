export function SafetyNotice() {
  return (
    <aside
      aria-label="安全に関するご案内"
      className="bg-accent/25 text-txt-main rounded-xl px-4 py-3 text-sm leading-relaxed"
    >
      <p className="font-bold">安全に関するご案内</p>
      <p className="mt-1">
        最新の天気・登山道・交通・災害情報は、自治体や山岳管理者などの公式サービスで確認してください。
      </p>
    </aside>
  );
}
