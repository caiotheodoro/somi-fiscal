"use client";

/**
 * Minimal, unstyled NF-e picker. The file is read and parsed in this tab only;
 * nothing is uploaded, stored or logged. Styling is left to the host via
 * `className`; the parent receives only the masked summary.
 */
import { useCallback, useId, useState, type ChangeEvent } from "react";
import { DEFAULT_LIMITS } from "./limits";
import { readNfeFile } from "./parse";
import type { NfeParseResult } from "./types";

export interface NfeUploadProps {
  onResult: (result: NfeParseResult) => void;
  className?: string;
  label?: string;
}

export function NfeUpload({ onResult, className, label = "Abrir XML da NF-e (processado só neste navegador)" }: NfeUploadProps) {
  const id = useId();
  const [status, setStatus] = useState<string>("");

  const onChange = useCallback(
    async (ev: ChangeEvent<HTMLInputElement>) => {
      const input = ev.currentTarget;
      const file = input.files && input.files[0];
      if (!file) return;
      const result = await readNfeFile(file);
      // Drop the browser's handle to the file as soon as it has been read.
      input.value = "";
      setStatus(result.ok ? `NF-e lida: ${result.summary.items.length} item(ns).` : result.error.message);
      onResult(result);
    },
    [onResult],
  );

  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <input id={id} type="file" accept=".xml,text/xml,application/xml" onChange={onChange} />
      <p role="status" aria-live="polite">
        {status}
      </p>
      <small>
        Limite de {Math.round(DEFAULT_LIMITS.maxBytes / (1024 * 1024))} MB. CPF e CNPJ são mascarados; a assinatura digital não é
        verificada.
      </small>
    </div>
  );
}
