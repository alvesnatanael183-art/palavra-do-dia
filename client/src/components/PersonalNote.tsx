import { useEffect, useMemo, useState } from "react";
import { Check, Lock, Pencil } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { authenticatedAppUrl, isGithubPagesStatic } from "@/lib/deployment";
import { trpc } from "@/lib/trpc";

type PersonalNoteProps = {
  storageId: string;
  title: string;
  description: string;
  placeholder?: string;
};

export default function PersonalNote({
  storageId,
  title,
  description,
  placeholder = "Escreva uma anotação pessoal sobre esta leitura...",
}: PersonalNoteProps) {
  const { user } = useAuth();
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const accountKey = user?.openId ?? user?.email ?? "";
  const key = useMemo(
    () => accountKey ? `palavra-viva-personal-note:${accountKey}:${storageId}` : null,
    [accountKey, storageId]
  );
  const noteQuery = trpc.personalNotes.get.useQuery(
    { storageId },
    { enabled: Boolean(user && key && !isGithubPagesStatic), retry: false },
  );
  const saveMutation = trpc.personalNotes.save.useMutation();

  useEffect(() => {
    if (!user || !key) {
      setNote("");
      return;
    }
    try {
      setNote(localStorage.getItem(key) ?? "");
    } catch {
      setNote("");
    }
  }, [key, user]);

  useEffect(() => {
    if (noteQuery.data?.note !== undefined) setNote(noteQuery.data.note);
  }, [noteQuery.data]);

  function save() {
    if (!user || !key) return;
    localStorage.setItem(key, note);
    if (!isGithubPagesStatic) saveMutation.mutate({ storageId, note });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }

  function login() {
    if (isGithubPagesStatic) {
      window.location.href = `${authenticatedAppUrl}/?login=1`;
      return;
    }
    startLogin();
  }

  return (
    <section className="personal-note" aria-label={title}>
      <div className="personal-note-heading">
        <div>
          <span className="section-kicker"><Pencil size={13} /> ANOTAÇÃO PESSOAL</span>
          <h3>{title}</h3>
        </div>
        {!user && <Lock size={15} aria-label="Disponível após login" />}
      </div>
      <p className="personal-note-description">{description}</p>
      {user ? (
        <>
          <textarea
            value={note}
            onChange={event => setNote(event.target.value)}
            placeholder={placeholder}
            rows={4}
            aria-label={title}
          />
          <button type="button" className="personal-note-save" onClick={save}>
            <Check size={14} /> {saved ? "Anotação salva" : "Guardar anotação"}
          </button>
        </>
      ) : (
        <button type="button" className="personal-note-login" onClick={login}>
          Fazer login para guardar esta anotação
        </button>
      )}
    </section>
  );
}
