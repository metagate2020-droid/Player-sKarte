import { isValidDate, todayJst } from "./date";

/** 入力ミスの時に画面へ表示するエラー */
export class InputError extends Error {}

export function str(fd: FormData, name: string): string {
  const v = fd.get(name);
  return typeof v === "string" ? v.trim() : "";
}

export function dateField(fd: FormData, name = "date"): string {
  const v = str(fd, name);
  if (!isValidDate(v)) throw new InputError("日付を正しく入力してください");
  if (v > todayJst()) throw new InputError("未来の日付は入力できません");
  return v;
}

type NumOpts = { label: string; min?: number; max?: number; integer?: boolean };

export function numField(fd: FormData, name: string, opts: NumOpts & { required: false }): number | null;
export function numField(fd: FormData, name: string, opts: NumOpts & { required?: true }): number;
export function numField(fd: FormData, name: string, opts: NumOpts & { required?: boolean }): number | null {
  const raw = str(fd, name).replace(/[０-９．－]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  if (raw === "") {
    if (opts.required === false) return null;
    throw new InputError(`${opts.label}を入力してください`);
  }
  return parseNum(raw, opts);
}

export function parseNum(raw: string, opts: NumOpts): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new InputError(`${opts.label}は数字で入力してください`);
  if (opts.integer && !Number.isInteger(n)) throw new InputError(`${opts.label}は整数で入力してください`);
  if (opts.min !== undefined && n < opts.min) throw new InputError(`${opts.label}は${opts.min}以上で入力してください`);
  if (opts.max !== undefined && n > opts.max) throw new InputError(`${opts.label}は${opts.max}以下で入力してください`);
  return n;
}

export function intId(v: unknown): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new InputError("不正なIDです");
  return n;
}

/** エラーをユーザー向けの文に変換する */
export function errorText(e: unknown): string {
  if (e instanceof InputError) return e.message;
  console.error(e);
  if (e instanceof Error && e.message.startsWith("環境変数")) return e.message;
  return "保存に失敗しました。時間をおいてもう一度お試しください";
}

/** URLにクエリを付け足す */
export function withQuery(path: string, params: Record<string, string | number | undefined>): string {
  const [base, existing] = path.split("?");
  const sp = new URLSearchParams(existing);
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) sp.delete(k);
    else sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `${base}?${s}` : base;
}
