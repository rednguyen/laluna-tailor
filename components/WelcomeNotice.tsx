"use client";

import { useState, useSyncExternalStore } from "react";
import Modal from "./Modal";

// Shown once per browser session, the first time a guest opens the app.
const STORAGE_KEY = "laluna-shop-notice-seen";

const subscribe = () => () => {};
const getSeen = () => {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};
// On the server, render nothing; the client decides after hydration.
const getServerSeen = () => true;

export default function WelcomeNotice() {
  const seen = useSyncExternalStore(subscribe, getSeen, getServerSeen);
  const [dismissed, setDismissed] = useState(false);

  if (seen || dismissed) return null;

  const close = () => {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Storage unavailable (e.g. private mode): just close for now.
    }
    setDismissed(true);
  };

  return (
    <Modal title="A friendly note from Laluna" onClose={close}>
      <div className="flex gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-tint text-xl"
        >
          ⚠️
        </span>
        <div className="space-y-3 text-sm text-gray-700">
          <p>
            Hoi An has many shops, and some are not what they seem. Please be
            careful with <strong>unknown shops</strong> or people on the street
            who approach you, offer to guide you, or claim to work with our
            hotel.
          </p>
          <p>
            Laluna Hoi An Riverside Hotel &amp; Spa only recommends the shops
            listed in this app. We cannot guarantee the quality, prices, or
            service of any other shop.
          </p>
          <p>
            If you are unsure about a shop, please ask our reception team
            first. We are always happy to help.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={close}
        className="mt-6 w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-brand-contrast transition-all duration-150 hover:bg-brand-hover active:scale-95 active:bg-brand-active"
      >
        I understand
      </button>
    </Modal>
  );
}
