"use client";

import { useEffect, useState } from "react";
import { createLineIdentityService, getLiffAccessToken } from "@/src/services/identity/lineIdentityService";
import type { LineResultLinkTarget } from "@/src/services/line/lineFlexMessage";

type MenuApiResponse = {
  ok: boolean;
  url?: string;
  reason?: string;
};

type MenuState =
  | { kind: "loading" }
  | { kind: "opening"; url: string }
  | { kind: "not_registered" }
  | { kind: "error"; message: string };

const RETRY_MESSAGE = "ページを開けませんでした。LINEのメニューから、もう一度お試しください。";

const LABELS: Record<LineResultLinkTarget, string> = {
  pdf: "診断結果レポート",
  purchase: "おすすめサプリ"
};

export function MenuOpener({ target }: { target: LineResultLinkTarget }) {
  const [state, setState] = useState<MenuState>({ kind: "loading" });

  useEffect(() => {
    let active = true;

    async function open() {
      const identity = await createLineIdentityService().resolveLineUserId();
      if (!active) {
        return;
      }

      if (!identity.lineUserId) {
        // message が無いのは、LINEログインの画面へ移動している途中
        if (identity.message) {
          setState({ kind: "error", message: identity.message });
        }
        return;
      }

      try {
        const response = await fetch("/api/line/menu", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken: getLiffAccessToken(), target })
        });
        const data = (await response.json()) as MenuApiResponse;
        if (!active) {
          return;
        }

        if (data.ok && data.url) {
          setState({ kind: "opening", url: data.url });
          // 戻るボタンでこの画面に戻り、また開き直すのを防ぐ
          window.location.replace(data.url);
          return;
        }

        setState(data.reason === "not_registered" ? { kind: "not_registered" } : { kind: "error", message: RETRY_MESSAGE });
      } catch {
        if (active) {
          setState({ kind: "error", message: RETRY_MESSAGE });
        }
      }
    }

    void open();

    return () => {
      active = false;
    };
  }, [target]);

  return (
    <main className="main">
      <div className="card stack">
        <h2>{LABELS[target]}</h2>
        {state.kind === "loading" && <p className="subtle">開いています...</p>}
        {state.kind === "opening" && (
          <>
            <p className="subtle">開いています...</p>
            <a href={state.url} className="outlineBtn">
              開かない場合はこちら
            </a>
          </>
        )}
        {state.kind === "not_registered" && (
          <>
            <p>ご覧いただくには、氏名とシリアルIDの入力が必要です。</p>
            <a href="/serial" className="linkButton">
              氏名とシリアルIDを入力する
            </a>
          </>
        )}
        {state.kind === "error" && <p className="status danger">{state.message}</p>}
      </div>
    </main>
  );
}
