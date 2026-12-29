"use client";

import { useLayoutEffect, useState } from "react";
import SerialPage from "@/app/serial/page";
import { MenuOpener } from "@/src/components/menuOpener";
import { parseMenuLaunch } from "@/src/lib/menuTarget";
import type { LineResultLinkTarget } from "@/src/services/line/lineFlexMessage";

export default function HomePage() {
  const [menuTarget, setMenuTarget] = useState<LineResultLinkTarget | null>(null);

  // サーバー側で判定するとトップページが静的でなくなり、登録に来た人の表示まで遅くなるので、画面側で見る
  useLayoutEffect(() => {
    setMenuTarget(parseMenuLaunch(window.location.search));
  }, []);

  return menuTarget ? <MenuOpener target={menuTarget} /> : <SerialPage />;
}
