"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SubmissionUpload({
  assessmentId,
  replacing,
  primary,
}: {
  assessmentId: string;
  replacing: boolean;
  primary?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string>();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("file");
    if (!(file instanceof File) || file.size === 0) {
      setError("Upload a PDF or DOCX file.");
      return;
    }

    setPending(true);
    setProgress(0);
    setError(undefined);
    const body = new FormData();
    body.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/assessments/${assessmentId}/submissions`);
    xhr.upload.onprogress = (progressEvent) => {
      if (progressEvent.lengthComputable) setProgress(progressEvent.loaded / progressEvent.total);
    };
    xhr.onload = () => {
      const json = parse(xhr.responseText);
      setPending(false);
      if (xhr.status >= 200 && xhr.status < 300) {
        form.reset();
        setProgress(1);
        toast.success(replacing ? "Submission replaced." : "Work submitted.");
        router.replace(`/student/assessments?submitted=${assessmentId}`);
        router.refresh();
        return;
      }
      setProgress(0);
      setError(json.fieldErrors?.file?.[0]);
      if (!json.fieldErrors?.file) toast.error(json.error ?? "Could not upload the file. Please try again.");
    };
    xhr.onerror = () => {
      setPending(false);
      setProgress(0);
      toast.error("Could not upload the file. Please try again.");
    };
    xhr.send(body);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <FormField
        id={`file-${assessmentId}`}
        label={replacing ? "Replacement file" : "File"}
        helper="PDF or DOCX, up to 10 MB."
        error={error}
      >
        <Input
          id={`file-${assessmentId}`}
          name="file"
          type="file"
          required
          disabled={pending}
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="h-auto min-h-11 py-2"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `file-${assessmentId}-error` : undefined}
        />
      </FormField>
      {pending && (
        <div
          className="h-1 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          aria-label="Upload progress"
        >
          <div
            className="h-full bg-primary transition-[width] duration-150 ease-out motion-reduce:transition-none"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      )}
      <Button
        type="submit"
        variant={primary ? "default" : "outline"}
        disabled={pending}
        aria-busy={pending}
        className="w-full sm:w-auto"
      >
        {pending && <Spinner />}
        {replacing ? "Replace file" : "Submit work"}
      </Button>
    </form>
  );
}

function parse(body: string): { error?: string; fieldErrors?: { file?: string[] } } {
  try {
    return JSON.parse(body);
  } catch {
    return {};
  }
}
