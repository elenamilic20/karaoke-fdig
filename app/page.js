"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInAnonymously } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

export default function Home() {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const router = useRouter();

  async function join(e) {
    e.preventDefault();
    setErr("");
    try {
      await auth.authStateReady();
      if (!auth.currentUser) await signInAnonymously(auth);
      const uid = auth.currentUser.uid;
      const c = code.trim().toUpperCase();

      const codeSnap = await getDoc(doc(db, "joinCodes", c));
      if (!codeSnap.exists()) return setErr("Pogresan kod.");
      const { eventId } = codeSnap.data();

      const jRef = doc(db, "events", eventId, "judges", uid);
      const jSnap = await getDoc(jRef);
      if (!jSnap.exists()) {
        await setDoc(jRef, { name: name.trim(), code: c, joinedAt: serverTimestamp() });
      }
      router.push("/judge?e=" + eventId);
    } catch (e2) {
      setErr("Greska: " + e2.message);
    }
  }

  return (
    <main style={{ maxWidth: 400, margin: "40px auto", padding: 16, fontFamily: "sans-serif" }}>
      <h1>Karaoke ocenjivanje</h1>
      <form onSubmit={join} style={{ display: "grid", gap: 10 }}>
        <input placeholder="Tvoje ime" value={name} onChange={(e) => setName(e.target.value)} required />
        <input placeholder="Kod takmicenja" value={code} onChange={(e) => setCode(e.target.value)} required />
        <button type="submit">Udji kao ocenjivac</button>
      </form>
      {err && <p style={{ color: "red" }}>{err}</p>}
      <p style={{ marginTop: 40 }}><a href="/admin">Admin prijava</a></p>
    </main>
  );
}
