import type { Metadata, Viewport } from "next";
import { missingEnv } from "@/lib/env";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "プレイヤーカルテ",
  description: "野球選手が自分の状態と成長をひと目で分かるようにするカルテアプリ",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#00bec1",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const missing = missingEnv();
  return (
    <html lang="ja">
      <body>
        {missing.length > 0 ? (
          <main className="container">
            <div className="card">
              <h1>設定が完了していません</h1>
              {missing.map((name) => (
                <p key={name} className="flash ng">
                  環境変数 {name} が設定されていません
                </p>
              ))}
              <p className="muted">
                Vercel のプロジェクト画面で「Settings」→「Environment Variables」を開いて設定し、
                「Deployments」から「Redeploy」してください。詳しくはリポジトリの DEPLOYMENT.md を見てください。
              </p>
            </div>
          </main>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
