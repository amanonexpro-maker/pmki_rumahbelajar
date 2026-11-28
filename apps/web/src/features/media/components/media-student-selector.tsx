"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Icon, Input } from "@/components/ui";
import type { MediaStudentOptionDTO } from "../types/media-types";

export interface MediaStudentSelectorProps {
  id: string;
  studentOptions: MediaStudentOptionDTO[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
}

export function MediaStudentSelector({
  id,
  studentOptions,
  selectedIds,
  onChange,
}: MediaStudentSelectorProps) {
  const [query, setQuery] = React.useState("");

  if (studentOptions.length === 0) return null;

  const selectedSet = new Set(selectedIds);
  const selectedStudents = studentOptions.filter((s) => selectedSet.has(s.id));
  const normalizedQuery = query.trim().toLowerCase();
  const filteredOptions = studentOptions.filter(
    (s) =>
      !normalizedQuery ||
      s.fullName.toLowerCase().includes(normalizedQuery) ||
      s.registrationNumber.toLowerCase().includes(normalizedQuery)
  );

  function toggleStudent(studentId: string) {
    if (selectedSet.has(studentId)) {
      onChange(selectedIds.filter((existing) => existing !== studentId));
    } else {
      onChange([...selectedIds, studentId]);
    }
  }

  return (
    <div className="space-y-2">
      <div className="space-y-0.5">
        <label
          htmlFor={id}
          className="block text-xs font-medium text-foreground"
        >
          Peserta didik yang tampak di foto (opsional)
        </label>
        <p className="text-[11px] text-muted-foreground">
          Jika ditautkan, izin foto &amp; video peserta didik diperiksa otomatis
          saat penayangan publik.
        </p>
      </div>

      {selectedStudents.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedStudents.map((student) => (
            <span
              key={student.id}
              className="inline-flex items-center gap-1 rounded-pill border border-primary/30 bg-primary-soft/50 px-2.5 py-0.5 text-xs text-primary font-medium"
            >
              <span>{student.fullName}</span>
              <button
                type="button"
                onClick={() => toggleStudent(student.id)}
                aria-label={`Hapus tautan ${student.fullName}`}
                className="rounded-full hover:bg-primary/15 p-0.5 focus-ring"
              >
                <Icon icon={X} size="xs" />
              </button>
            </span>
          ))}
        </div>
      )}

      <Input
        id={id}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari peserta didik untuk ditautkan..."
      />

      <div className="max-h-32 overflow-y-auto rounded-control border border-border bg-surface-subtle/50 divide-y divide-border-subtle">
        {filteredOptions.length === 0 ? (
          <p className="px-3 py-2 text-xs text-muted-foreground">
            Tidak ada peserta didik yang cocok.
          </p>
        ) : (
          filteredOptions.slice(0, 40).map((student) => {
            const checked = selectedSet.has(student.id);
            return (
              <label
                key={student.id}
                className="flex items-center gap-2.5 px-3 py-2 text-xs cursor-pointer hover:bg-surface transition-colors"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleStudent(student.id)}
                  className="h-4 w-4 rounded border-border accent-primary"
                />
                <span className="font-medium text-foreground truncate">
                  {student.fullName}
                </span>
                <span className="text-[11px] font-mono text-muted-foreground ml-auto shrink-0">
                  {student.registrationNumber}
                </span>
              </label>
            );
          })
        )}
      </div>
    </div>
  );
}

