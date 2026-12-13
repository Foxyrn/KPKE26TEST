"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import {
  getIntroStage,
  getServerIntroStage,
  startIntro,
  subscribeIntro,
} from "@/lib/intro-stage";

function subscribeNever(): () => void {
  return () => {};
}

function getMounted(): boolean {
  return true;
}

function getServerMounted(): boolean {
  return false;
}

// Dipasang di halaman utama bila pemilih belum menonton intro. Bila intro sudah
// dimulai dari halaman login (kartu terbelah), tidak ada yang perlu dilakukan.
// Bila tidak (mis. login Google), intro dimulai di sini dengan kemunculan halus.
export default function IntroTrigger() {
  const stage = useSyncExternalStore(
    subscribeIntro,
    getIntroStage,
    getServerIntroStage,
  );
  const mounted = useSyncExternalStore(
    subscribeNever,
    getMounted,
    getServerMounted,
  );

  useLayoutEffect(() => {
    startIntro("fade");
  }, []);

  // Selama render server dan hidrasi, layar sudah hitam agar halaman tidak berkedip.
  if (stage.active || mounted) return null;
  return (
    <div aria-hidden="true" className="fixed inset-0 z-[999] bg-black" />
  );
}
