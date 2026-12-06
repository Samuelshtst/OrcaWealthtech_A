'use client';

import * as React from 'react';
import { Lightbulb } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  INVESTMENT_ORDER_COPY as C,
  SONAR_PURCHASE_QUESTIONS,
} from '../constants/investment-order';

export type TriAnswer = boolean | null;

interface InvestmentOrderSonarStepProps {
  answers: [TriAnswer, TriAnswer, TriAnswer];
  reminderAcknowledged: boolean;
  onChangeAnswer: (index: 0 | 1 | 2, value: boolean) => void;
  onChangeReminderAcknowledged: (checked: boolean) => void;
  onContinue: () => void;
  onBack: () => void;
}

/**
 * Langkah 2 PB-29 (Refleksi Orca Sonar — 3 pertanyaan wajib Iya/Tidak, non-blocking)
 * sesuai us29 AC-6/AC-7/AC-8, wf29 C/D, & mo29 v2.
 */
export function InvestmentOrderSonarStep({
  answers,
  reminderAcknowledged,
  onChangeAnswer,
  onChangeReminderAcknowledged,
  onContinue,
  onBack,
}: InvestmentOrderSonarStepProps) {
  const questionsRef = React.useRef<HTMLDivElement>(null);

  const allAnswered = answers.every((ans) => ans !== null);
  const noCount = answers.filter((ans) => ans === false).length;
  const needsReminderAck = allAnswered && noCount > 0;
  const isContinueDisabled = !allAnswered || (needsReminderAck && !reminderAcknowledged);

  return (
    <Card className="p-5 lg:p-8">
      <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
        {C.step2Heading}
      </h2>
      <p className="mt-1 text-sm text-orca-ink-body">{C.step2Intro}</p>

      <div ref={questionsRef} className="mt-5 space-y-5">
        {SONAR_PURCHASE_QUESTIONS.map((q, idx) => {
          const index = idx as 0 | 1 | 2;
          const current = answers[index];
          return (
            <div key={q.key}>
              <p className="mb-2 text-sm font-semibold text-orca-ink-heading">
                {idx + 1}. {q.text}
              </p>
              <div
                role="group"
                aria-label={`Jawaban pertanyaan ${idx + 1}`}
                className="flex gap-1.5 rounded-orca-input bg-orca-surface-muted p-1"
              >
                {[
                  { value: true, label: 'Iya' },
                  { value: false, label: 'Tidak' },
                ].map((opt) => {
                  const isActive = current === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onChangeAnswer(index, opt.value)}
                      className={`min-h-[48px] flex-1 rounded-md px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                        isActive
                          ? 'border border-orca-accent bg-white text-orca-primary shadow-sm'
                          : 'text-orca-ink-muted hover:text-orca-ink-heading'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {!allAnswered && (
        <p className="mt-4 text-xs font-medium text-orca-ink-muted">{C.sonarIncompleteHint}</p>
      )}

      {/* A7 / AC-7: Pengingat edukatif netral non-blocking bila ada jawaban Tidak */}
      {needsReminderAck && (
        <div className="mt-5 space-y-3">
          <div
            role="note"
            className="rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
          >
            <div className="flex items-start gap-3">
              <Lightbulb
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
                strokeWidth={2}
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-orca-ink-heading">{C.sonarReminderTitle}</p>
                <p className="mt-1 text-orca-ink-body">{C.sonarReminderBody(noCount)}</p>
                <p className="mt-1.5 text-xs font-medium text-orca-ink-muted">
                  {C.sonarNeutralNote}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                questionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="mt-3 min-h-[48px]"
            >
              {C.sonarEditAnswersButton}
            </Button>
          </div>

          {/* AC-8: Checkbox pengakuan pengingat untuk melanjutkan */}
          <label
            className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-btn border-[1.5px] p-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
              reminderAcknowledged
                ? 'border-orca-accent bg-[#F0FDFA]'
                : 'border-orca-border bg-white'
            }`}
          >
            <input
              type="checkbox"
              checked={reminderAcknowledged}
              onChange={(e) => onChangeReminderAcknowledged(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-orca-primary"
            />
            <span className="text-sm text-orca-ink-heading">{C.sonarAcknowledgeLabel}</span>
          </label>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button
          type="button"
          variant="primary"
          disabled={isContinueDisabled}
          onClick={onContinue}
          className="w-full sm:w-auto sm:min-w-[200px]"
        >
          {C.continueButton}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={onBack}
          className="w-full sm:w-auto"
        >
          {C.backButton}
        </Button>
      </div>
    </Card>
  );
}
