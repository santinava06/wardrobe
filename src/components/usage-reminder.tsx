"use client";
import { useEffect } from "react";

export function UsageReminder({
  userId,
  enabled,
}: {
  userId: string;
  enabled: boolean;
}) {
  useEffect(() => {
    if (
      !enabled ||
      !("Notification" in window) ||
      Notification.permission !== "granted"
    )
      return;
    const key = "wardrobe-reminder-" + userId;
    let timer: number | undefined;
    const check = async () => {
      const now = new Date();
      const date = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
      ].join("-");
      try {
        if (now.getHours() < 20 || localStorage.getItem(key) === date) return;
        const registration =
          "serviceWorker" in navigator
            ? await navigator.serviceWorker.getRegistration()
            : undefined;
        if (registration)
          await registration.showNotification("Wardrobe", {
            body: "Registrá el outfit que usaste hoy.",
            icon: "/icon-192.png",
          });
        else
          new Notification("Wardrobe", {
            body: "Registrá el outfit que usaste hoy.",
            icon: "/icon-192.png",
          });
        localStorage.setItem(key, date);
      } catch (error) {
        console.error("Wardrobe notification", error);
      }
    };
    check();
    const schedule = () => {
      const now = new Date();
      const next = new Date(now);
      next.setHours(20, 0, 0, 0);
      if (next <= now) next.setDate(next.getDate() + 1);
      timer = window.setTimeout(async () => {
        await check();
        schedule();
      }, next.getTime() - now.getTime() + 500);
    };
    schedule();
    const onFocus = () => void check();
    window.addEventListener("focus", onFocus);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [userId, enabled]);
  return null;
}
