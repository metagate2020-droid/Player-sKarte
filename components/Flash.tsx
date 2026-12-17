const MESSAGES: Record<string, string> = {
  saved: "保存しました",
  deleted: "削除しました",
};

export function Flash({ msg, error }: { msg?: string; error?: string }) {
  if (error) return <p className="flash ng" role="alert">{error}</p>;
  if (msg && MESSAGES[msg]) return <p className="flash ok" role="status">{MESSAGES[msg]}</p>;
  return null;
}
