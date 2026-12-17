"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container">
      <div className="card">
        <h1>エラーが発生しました</h1>
        <p className="muted">
          データベースに接続できない可能性があります。Vercel の環境変数 DATABASE_URL と、Neon で schema.sql・seed.sql
          を実行済みかを確認してください。
        </p>
        <button className="btn" onClick={() => reset()}>
          もう一度読み込む
        </button>
      </div>
    </main>
  );
}
