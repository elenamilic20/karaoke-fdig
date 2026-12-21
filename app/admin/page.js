"use client";
import { useEffect, useState } from "react";
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";

export default function Admin() {
  const [user, setUser] = useState(undefined);
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState(null);
  const [teams, setTeams] = useState([]);
  const [scores, setScores] = useState([]);
  const [name, setName] = useState("");
  const [max, setMax] = useState(10);
  const [teamName, setTeamName] = useState("");

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  const real = user && !user.isAnonymous;

  useEffect(() => {
    if (!real) return;
    const q = query(collection(db, "events"), where("ownerId", "==", user.uid));
    return onSnapshot(q, (s) => setEvents(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, [user]);

  useEffect(() => {
    if (!real || !eventId) return;
    const u1 = onSnapshot(query(collection(db, "events", eventId, "teams"), orderBy("order")), (s) =>
      setTeams(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const u2 = onSnapshot(collection(db, "events", eventId, "scores"), (s) =>
      setScores(s.docs.map((d) => d.data()))
    );
    return () => { u1(); u2(); };
  }, [user, eventId]);

  const ev = events.find((e) => e.id === eventId);

  async function login() {
    await signInWithPopup(auth, new GoogleAuthProvider());
  }

  async function createEvent(e) {
    e.preventDefault();
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const ref = await addDoc(collection(db, "events"), {
      name, ownerId: user.uid, joinCode: code, status: "open",
      maxScore: Number(max), createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, "joinCodes", code), { eventId: ref.id, ownerId: user.uid });
    setName("");
    setEventId(ref.id);
  }

  async function addTeam(e) {
    e.preventDefault();
    await addDoc(collection(db, "events", eventId, "teams"), {
      name: teamName, order: teams.length + 1, createdAt: serverTimestamp(),
    });
    setTeamName("");
  }

  const rows = teams
    .map((t) => {
      const s = scores.filter((x) => x.teamId === t.id);
      const sum = s.reduce((a, b) => a + b.points, 0);
      return { ...t, sum, count: s.length, avg: s.length ? sum / s.length : 0 };
    })
    .sort((a, b) => b.avg - a.avg);

  const box = { maxWidth: 600, margin: "20px auto", padding: 16, fontFamily: "sans-serif" };

  if (user === undefined) return <main style={box}>Ucitavanje...</main>;
  if (!real)
    return (
      <main style={box}>
        <h1>Admin</h1>
        <button onClick={login}>Prijavi se preko Google-a</button>
      </main>
    );

  return (
    <main style={box}>
      <h1>Admin <button onClick={() => signOut(auth)}>Odjava</button></h1>

      <h2>Novo takmicenje</h2>
      <form onSubmit={createEvent} style={{ display: "flex", gap: 8 }}>
        <input placeholder="Naziv" value={name} onChange={(e) => setName(e.target.value)} required />
        <input type="number" value={max} onChange={(e) => setMax(e.target.value)} style={{ width: 60 }} title="Max poena" />
        <button type="submit">Napravi</button>
      </form>

      <h2>Moja takmicenja</h2>
      {events.map((e) => (
        <div key={e.id}>
          <button onClick={() => setEventId(e.id)}>{e.name}</button> kod: <b>{e.joinCode}</b> ({e.status})
        </div>
      ))}

      {ev && (
        <>
          <hr />
          <h2>{ev.name}</h2>
          <p>Kod za ocenjivace: <b style={{ fontSize: 24 }}>{ev.joinCode}</b></p>
          <button onClick={() => updateDoc(doc(db, "events", ev.id), { status: ev.status === "open" ? "closed" : "open" })}>
            {ev.status === "open" ? "Zatvori ocenjivanje" : "Ponovo otvori"}
          </button>

          <h3>Dodaj tim</h3>
          <form onSubmit={addTeam} style={{ display: "flex", gap: 8 }}>
            <input placeholder="Ime tima" value={teamName} onChange={(e) => setTeamName(e.target.value)} required />
            <button type="submit">Dodaj</button>
          </form>

          <h3>Rang lista (po proseku)</h3>
          <ol>
            {rows.map((r) => (
              <li key={r.id}>
                <b>{r.name}</b>: prosek {r.avg.toFixed(2)}, zbir {r.sum}, ocena: {r.count}{" "}
                <button onClick={() => deleteDoc(doc(db, "events", ev.id, "teams", r.id))}>obrisi</button>
              </li>
            ))}
          </ol>
        </>
      )}
    </main>
  );
}
