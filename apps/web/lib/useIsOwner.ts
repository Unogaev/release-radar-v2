"use client";

import { useEffect, useState } from "react";
import { getSession } from "next-auth/react";

/** Only decides what to show. The server checks every owner action itself. */
export function useIsOwner(): boolean {
  const [owner, setOwner] = useState(false);
  useEffect(() => {
    getSession().then((s) => setOwner(Boolean(s?.user))).catch(() => {});
  }, []);
  return owner;
}
