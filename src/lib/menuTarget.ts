import type { LineResultLinkTarget } from "@/src/services/line/lineFlexMessage";

export const MENU_PATH = "/menu";

/** 知らない値はレポートとして扱う（メニューを押した人を、行き止まりにしないため） */
export function toMenuTarget(value: string | null | undefined): LineResultLinkTarget {
  return value === "purchase" ? "purchase" : "pdf";
}

/**
 * リッチメニューの LIFF URL（https://liff.line.me/{LIFF ID}/menu?to=pdf）は、まずトップページが
 * ?liff.state=/menu?to=pdf 付きで開く。そのときに、開きたい先を取り出す。メニュー以外から来た場合は null。
 */
export function parseMenuLaunch(search: string): LineResultLinkTarget | null {
  const state = new URLSearchParams(search).get("liff.state");
  if (!state) {
    return null;
  }

  const [path, query = ""] = state.split("?");
  if (path.replace(/\/+$/, "") !== MENU_PATH) {
    return null;
  }

  return toMenuTarget(new URLSearchParams(query).get("to"));
}
