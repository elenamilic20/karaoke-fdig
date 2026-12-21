"use client";
import { useEffect, useState } from "react";
import { signInAnonymously } from "firebase/auth";
import { collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";

export default function Judge() {
  const [eventId, setEventId] = useState(null);
  const [uid, setUid] = useState(null);
  const [ev, setEv] = useState(null);
  const [teams, setTeams] = useState([]);
  const [mine, setMine] = useState({});
  const [input, setInput] = useState({});
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      await auth.authStateReady();
      if (!auth.currentUser) await signInAnonymously(auth);
      setUid(auth.currentUser.uid);
      setEventId(new URLSearchParams(window.location.search).get("e"));
    })();
  }, []);

  useEffect(() => {
    if (!eventId || !uid) return;
    getDoc(doc(db, "events", eventId)).then((s) => setEv(s.data()));
    const u1 = onSnapshot(query(collection(db, "events", eventId, "teams"), orderBy("order")), (s) =>
      setTeams(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const u2 = onSnapshot(
      query(collection(db, "events", eventId, "scores"), where("judgeId", "==", uid)),
      (s) => {
        const m = {};
        s.docs.forEach((d) => (m[d.data().teamId] = d.data().points));
        setMine(m);
      }
    );
    return () => { u1(); u2(); };
  }, [eventId, uid]);

  async function save(teamId) {
    setMsg("");
    const points = Number(input[teamId]);
    if (isNaN(points) || points < 0 || points > ev.maxScore) return setMsg("Poeni moraju biti od 0 do " + ev.maxScore);
    try {
      await setDoc(doc(db, "events", eventId, "scores", uid + "_" + teamId), {
        judgeId: uid, teamId, points, updatedAt: serverTimestamp(),
      });
    } catch (e) {
      setMsg("Nije sacuvano (mozda je takmicenje zatvoreno).");
    }
  }

  if (!ev) return <main style={{ padding: 16 }}>Ucitavanje...</main>;

  return (
    <main style={{ maxWidth: 500, margin: "20px auto", padding: 16, fontFamily: "sans-serif" }}>
      <h1>{ev.name}</h1>
      <p>Poeni: 0 do {ev.maxScore} {ev.status === "closed" && "(ZATVORENO)"}</p>
      {msg && <p style={{ color: "red" }}>{msg}</p>}
      {teams.map((t) => (
        <div key={t.id} style={{ border: "1px solid #888", borderRadius: 8, padding: 12, marginBottom: 10 }}>
          <strong>{t.name}</strong>
          <div>Tvoja ocena: {mine[t.id] ?? "nije ocenjeno"}</div>
          <input
            type="number" min="0" max={ev.maxScore} step="0.5"
            style={{ width: 80 }}
            value={input[t.id] ?? ""}
            onChange={(e) => setInput({ ...input, [t.id]: e.target.value })}
          />
          <button onClick={() => save(t.id)} disabled={ev.status === "closed"}>Sacuvaj</button>
        </div>
      ))}
    </main>
  );
}
