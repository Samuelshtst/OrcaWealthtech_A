'use client';

import * as React from 'react';
import { AlertCircle, Check, Info } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { PB34_COPY as C, SONAR_REDEMPTION_QUESTIONS } from '../constants/redemption';

interface RedemptionSonarStepProps {
  answers: [boolean | null, boolean | null, boolean | null];
  onChangeAnswer: (index: 0 | 1 | 2, value: boolean) => void;
  showIncompleteError: boolean;
  onBack: () => void;
  onContinue: () => void;
}

/**
 * Langkah 2 PB-34 — Orca Sonar Refleksi Sebelum Menjual sesuai us34 AC-3..AC-5, wf34, & mo34.
 * Wajib dijawab lengkap; jawaban Tidak memicu pengingat edukatif tanpa memblokir transaksi.
 */
export function RedemptionSonarStep({
  answers,
  onChangeAnswer,
  showIncompleteError,
  onBack,
  onContinue,
}: RedemptionSonarStepProps) {
  const allAnswered = answers.every((a) => a !== null);
  const hasNoAnswer = answers.some((a) => a === false);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          Orca Sonar — Refleksi Sebelum Menjual
        </h2>
        <p className="mt-0.5 text-sm text-orca-ink-body">
          Jawab ketiga pertanyaan refleksi berikut sebelum melihat ringkasan final penjualan
          kembali.
        </p>
      </div>

      <div className="space-y-3">
        {SONAR_REDEMPTION_QUESTIONS.map((q, idx) => {
          const answer = answers[idx];
          const typedIndex = idx as 0 | 1 | 2;
          return (
            <Card key={q.key} className="p-5">
              <p className="text-sm font-semibold text-orca-ink-heading">
                {idx + 1}. {q.text}
              </p>
              <div
                role="group"
                aria-label={`Jawaban pertanyaan ${idx + 1}`}
                className="mt-3 grid grid-cols-2 gap-3"
              >
                {[
                  { value: true, label: 'Iya' },
                  { value: false, label: 'Tidak' },
                ].map((opt) => {
                  const selected = answer === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onChangeAnswer(typedIndex, opt.value)}
                      className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn border-[1.5px] px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                        selected
                          ? 'border-orca-accent bg-orca-surface-canvas text-orca-ink-heading ring-2 ring-orca-accent/30'
                          : 'border-orca-border bg-white text-orca-ink-body hover:border-orca-primary'
                      }`}
                    >
                      {selected && (
                        <Check
                          className="h-4 w-4 text-orca-secondary"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      )}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>

      {allAnswered && hasNoAnswer && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-orca-btn border border-orca-status-info/50 bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
        >
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">Pengingat Orca Sonar</p>
            <p className="mt-0.5 text-orca-ink-body">{C.sonarNoAnswerReminder}</p>
          </div>
        </div>
      )}

      {showIncompleteError && !allAnswered && (
        <p
          role="alert"
          className="flex items-center gap-2 text-sm font-medium text-orca-status-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{C.sonarIncompleteError}</span>
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row">
        <Button type="button" variant="secondary" onClick={onBack} className="w-full sm:w-auto">
          Kembali
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={onContinue}
          className="w-full sm:w-auto"
        >
          Lanjutkan
        </Button>
      </div>
    </div>
  );
}
