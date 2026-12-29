
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  PhoneCall,
  X,
  Mic,
  Square,
  Save,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Download,
  Headphones,
} from "lucide-react";

// -----------------------------------------
// TYPES
// -----------------------------------------

type CallResult = "positif" | "neutre" | "negatif";

type ProspectStatus = "nouveau" | "en_cours" | "reticent" | "conclu";

interface CallFormData {
  subject: string;
  date: string;
  time: string;
  duration: string;
  result: CallResult;
  summary: string;
  importantNote: string;
  nextAction: string;
  statusAfterCall: ProspectStatus;
}

interface NewCallModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
}

type RecordingStatus = "idle" | "recording" | "finished";

const INITIAL_CALL_FORM: CallFormData = {
  subject: "",
  date: new Date().toLocaleDateString("en-CA"),
  time: new Date().toTimeString().slice(0, 5),
  duration: "",
  result: "neutre",
  summary: "",
  importantNote: "",
  nextAction: "",
  statusAfterCall: "en_cours",
};

const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-title outline-none transition placeholder:text-text-tertiary focus:border-primary focus:ring-2 focus:ring-primary/10";

// -----------------------------------------
// COMPOSANT FORMULAIRE
// -----------------------------------------

function FormInput({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-text-secondary">
        {label}
        {required && <span className="ml-1 text-error">*</span>}
      </label>
      {children}
    </div>
  );
}

// -----------------------------------------
// MODAL NOUVEL APPEL
// -----------------------------------------

export function NewCallModal({
  open,
  onClose,
  userId,
}: NewCallModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [recordingStatus, setRecordingStatus] =
    useState<RecordingStatus>("idle");

  const [form, setForm] = useState<CallFormData>(INITIAL_CALL_FORM);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioFileName, setAudioFileName] = useState("");
  const [error, setError] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  // -----------------------------------------
  // FORMATAGE DE LA DURÉE
  // -----------------------------------------

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds,
    ).padStart(2, "0")}`;
  };

  // -----------------------------------------
  // NETTOYAGE
  // -----------------------------------------

  const clearRecordingTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopMicrophone = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const clearAudioUrl = () => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }

    setAudioUrl(null);
  };

  const resetModal = () => {
    clearRecordingTimer();
    stopMicrophone();

    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }

    mediaRecorderRef.current = null;
    chunksRef.current = [];

    clearAudioUrl();

    setStep(1);
    setRecordingStatus("idle");
    setRecordingTime(0);
    setAudioFileName("");
    setError("");
    setForm(INITIAL_CALL_FORM);
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  // -----------------------------------------
  // DÉMARRER L'ENREGISTREMENT
  // -----------------------------------------

  const startRecording = async () => {
    try {
      setError("");

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Votre navigateur ne prend pas en charge l'enregistrement audio.",
        );
      }

      if (!window.MediaRecorder) {
        throw new Error(
          "L'API MediaRecorder n'est pas disponible sur ce navigateur.",
        );
      }

      // Demande l'autorisation d'utiliser le microphone.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;
      chunksRef.current = [];

      // Choisir un format audio compatible.
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
      ].find((type) => MediaRecorder.isTypeSupported(type));

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        clearRecordingTimer();
        stopMicrophone();

        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        if (blob.size > 0) {
          const extension = blob.type.includes("mp4") ? "mp4" : "webm";
          const fileName = `appel_${userId}_${Date.now()}.${extension}`;
          const url = URL.createObjectURL(blob);

          audioUrlRef.current = url;

          setAudioUrl(url);
          setAudioFileName(fileName);

          // Téléchargement automatique sur le PC.
          const link = document.createElement("a");
          link.href = url;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          link.remove();
        }

        setRecordingStatus("finished");
        setStep(2);
      };

      recorder.start();

      setRecordingStatus("recording");
      setRecordingTime(0);

      timerRef.current = window.setInterval(() => {
        setRecordingTime((previous) => previous + 1);
      }, 1000);
    } catch (err) {
      console.error("Erreur microphone :", err);

      setError(
        err instanceof Error
          ? err.message
          : "Impossible de démarrer l'enregistrement.",
      );

      stopMicrophone();
    }
  };

  // -----------------------------------------
  // TERMINER L'ENREGISTREMENT
  // -----------------------------------------

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state === "recording") {
      recorder.stop();
    }
  };

  // -----------------------------------------
  // MODIFICATION DU FORMULAIRE
  // -----------------------------------------

  const updateField = <K extends keyof CallFormData>(
    field: K,
    value: CallFormData[K],
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // -----------------------------------------
  // ENREGISTRER LES INFORMATIONS DE L'APPEL
  // -----------------------------------------

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const callData = {
      ...form,
      duration: Number(form.duration),
      userId,
      audioFileName,
      audioUrl,
    };

    // TODO : connecter cette action au service de création d'appel.
    console.log("Nouvel appel :", callData);

    handleClose();
  };

  // -----------------------------------------
  // FERMETURE ET NETTOYAGE
  // -----------------------------------------

  useEffect(() => {
    return () => {
      clearRecordingTimer();

      streamRef.current?.getTracks().forEach((track) => track.stop());

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  if (!open) return null;

  // -----------------------------------------
  // AFFICHAGE
  // -----------------------------------------

  return (
    <div
      className="absolute inset-0 z-40 flex items-start justify-center overflow-y-auto rounded-2xl bg-black/35 p-3 pt-8 backdrop-blur-[2px] sm:p-5 sm:pt-12"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-call-title"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
      >
        {/* EN-TÊTE */}
        <div className="flex items-start justify-between border-b border-border p-5">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <PhoneCall size={19} />
            </div>

            <div>
              <h2
                id="new-call-title"
                className="font-bold text-text-title"
              >
                Nouvel appel
              </h2>

              <p className="mt-0.5 text-xs text-text-secondary">
                {step === 1
                  ? "Enregistrement de la conversation"
                  : "Informations sur l'appel"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer"
            className="flex size-8 items-center justify-center rounded-lg text-text-secondary transition hover:bg-background hover:text-text-title"
          >
            <X size={18} />
          </button>
        </div>

        {/* INDICATEUR DES ÉTAPES */}
        <div className="flex items-center gap-2 px-5 pt-4">
          <div
            className={`h-1.5 flex-1 rounded-full ${
              step >= 1 ? "bg-primary" : "bg-border"
            }`}
          />
          <div
            className={`h-1.5 flex-1 rounded-full ${
              step >= 2 ? "bg-primary" : "bg-border"
            }`}
          />
        </div>

        {/* ================================= */}
        {/* ÉTAPE 1 : ENREGISTREMENT AUDIO */}
        {/* ================================= */}

        {step === 1 && (
          <div className="space-y-5 p-5">
            <div className="rounded-xl border border-border bg-background p-4">
              <div className="flex flex-col items-center py-5 text-center">
                <div
                  className={`mb-4 flex size-20 items-center justify-center rounded-full ${
                    recordingStatus === "recording"
                      ? "bg-error/10 text-error"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  {recordingStatus === "recording" ? (
                    <Mic size={32} className="animate-pulse" />
                  ) : (
                    <Headphones size={32} />
                  )}
                </div>

                <h3 className="font-bold text-text-title">
                  {recordingStatus === "recording"
                    ? "Enregistrement en cours"
                    : "Prêt à enregistrer"}
                </h3>

                <p className="mt-1 max-w-xs text-xs text-text-secondary">
                  {recordingStatus === "recording"
                    ? "Le microphone est actif. Vous pouvez terminer l'enregistrement à tout moment."
                    : "Autorisez l'accès au microphone, puis démarrez l'enregistrement de votre conversation."}
                </p>

                <div className="my-5 font-mono text-3xl font-bold tabular-nums text-text-title">
                  {formatDuration(recordingTime)}
                </div>

                {recordingStatus === "recording" && (
                  <div className="flex items-center gap-2 text-xs font-medium text-error">
                    <span className="size-2 animate-pulse rounded-full bg-error" />
                    Enregistrement actif
                  </div>
                )}
              </div>

              {recordingStatus === "idle" && (
                <button
                  type="button"
                  onClick={startRecording}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                >
                  <Mic size={17} />
                  Démarrer l'enregistrement
                </button>
              )}

              {recordingStatus === "recording" && (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-error px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                >
                  <Square size={16} />
                  Terminer l'enregistrement
                </button>
              )}
            </div>

            {/* MESSAGE D'ERREUR */}
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-error/20 bg-error/5 p-3 text-xs text-error">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {/* INFORMATION */}
            <p className="text-center text-[11px] leading-relaxed text-text-tertiary">
              L'enregistrement sera téléchargé sur votre ordinateur lorsque
              vous cliquerez sur « Terminer ».
            </p>
          </div>
        )}

        {/* ================================= */}
        {/* ÉTAPE 2 : INFORMATIONS DE L'APPEL */}
        {/* ================================= */}

        {step === 2 && (
          <form onSubmit={handleSubmit}>
            <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5">
              {/* AUDIO ENREGISTRÉ */}
              <div className="rounded-xl border border-success/20 bg-success/5 p-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={17} className="text-success" />

                  <p className="text-sm font-semibold text-text-title">
                    Enregistrement terminé
                  </p>
                </div>

                {audioFileName && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-text-secondary">
                    <Download size={14} />
                    <span className="min-w-0 truncate">
                      {audioFileName}
                    </span>
                  </div>
                )}

                {audioUrl && (
                  <audio
                    controls
                    src={audioUrl}
                    className="mt-3 w-full"
                  />
                )}
              </div>

              {/* SUJET */}
              <FormInput label="Sujet de l'appel" required>
                <input
                  required
                  value={form.subject}
                  onChange={(event) =>
                    updateField("subject", event.target.value)
                  }
                  placeholder="Ex. Présentation de la plateforme"
                  className={inputClass}
                />
              </FormInput>

              {/* DATE ET HEURE */}
              <div className="grid grid-cols-2 gap-3">
                <FormInput label="Date" required>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(event) =>
                      updateField("date", event.target.value)
                    }
                    className={inputClass}
                  />
                </FormInput>

                <FormInput label="Heure" required>
                  <input
                    type="time"
                    required
                    value={form.time}
                    onChange={(event) =>
                      updateField("time", event.target.value)
                    }
                    className={inputClass}
                  />
                </FormInput>
              </div>

              {/* DURÉE ET RÉSULTAT */}
              <div className="grid grid-cols-2 gap-3">
                <FormInput label="Durée (minutes)" required>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.duration}
                    onChange={(event) =>
                      updateField("duration", event.target.value)
                    }
                    placeholder="Ex. 10"
                    className={inputClass}
                  />
                </FormInput>

                <FormInput label="Résultat">
                  <select
                    value={form.result}
                    onChange={(event) =>
                      updateField(
                        "result",
                        event.target.value as CallResult,
                      )
                    }
                    className={inputClass}
                  >
                    <option value="positif">Positif</option>
                    <option value="neutre">Neutre</option>
                    <option value="negatif">Négatif</option>
                  </select>
                </FormInput>
              </div>

              {/* RÉSUMÉ */}
              <FormInput label="Résumé de l'appel" required>
                <textarea
                  rows={3}
                  required
                  value={form.summary}
                  onChange={(event) =>
                    updateField("summary", event.target.value)
                  }
                  placeholder="Décrivez brièvement le déroulement de l'appel..."
                  className={inputClass}
                />
              </FormInput>

              {/* NOTE IMPORTANTE */}
              <FormInput label="Information importante">
                <textarea
                  rows={2}
                  value={form.importantNote}
                  onChange={(event) =>
                    updateField("importantNote", event.target.value)
                  }
                  placeholder="Une information à retenir..."
                  className={inputClass}
                />
              </FormInput>

              {/* PROCHAINE ACTION */}
              <FormInput label="Prochaine action">
                <input
                  value={form.nextAction}
                  onChange={(event) =>
                    updateField("nextAction", event.target.value)
                  }
                  placeholder="Ex. Relancer dans trois jours"
                  className={inputClass}
                />
              </FormInput>

              {/* STATUT */}
              <FormInput label="Statut après l'appel">
                <select
                  value={form.statusAfterCall}
                  onChange={(event) =>
                    updateField(
                      "statusAfterCall",
                      event.target.value as ProspectStatus,
                    )
                  }
                  className={inputClass}
                >
                  <option value="nouveau">Nouveau</option>
                  <option value="en_cours">En cours</option>
                  <option value="reticent">Réticent</option>
                  <option value="conclu">Conclu</option>
                </select>
              </FormInput>
            </div>

            {/* PIED DE LA MODAL */}
            <div className="flex items-center justify-between gap-2 border-t border-border bg-background/50 p-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium text-text-secondary transition hover:bg-background"
              >
                <ArrowLeft size={15} />
                Retour
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
              >
                <Save size={16} />
                Enregistrer l'appel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
