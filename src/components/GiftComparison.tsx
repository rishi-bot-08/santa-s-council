import React from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { GiftRecommendation, formatInr } from '../types/council';

interface GiftComparisonProps {
  gifts: GiftRecommendation[];
  budgetLabel: string;
}

export const GiftComparison: React.FC<GiftComparisonProps> = ({
  gifts,
  budgetLabel,
}) => {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#FFD700]/25 bg-[#12201B]/95 shadow-xl">
      <div className="border-b border-white/10 px-5 py-4">
        <h3 className="font-['Fraunces'] text-xl font-bold text-[#FFD700]">
          Side-by-Side Gift Comparison
        </h3>
        <p className="mt-1 text-xs text-[#FFFDF5]/70">
          Comparing all three elf proposals against your {budgetLabel} budget.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-[#0E1915] text-xs font-semibold text-[#FFFDF5]/75">
              <th className="px-5 py-3.5">Criteria</th>
              {gifts.map((gift) => (
                <th key={gift.elfId} className="px-5 py-3.5 text-[#FFFDF5]">
                  <span className="font-['Fraunces'] text-base text-[#FFD700]">
                    {gift.elfName}
                  </span>
                  <span className="block text-[11px] font-normal text-[#FFFDF5]/65">
                    {gift.elfRole}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 text-xs sm:text-sm">
            <tr>
              <td className="px-5 py-3.5 font-semibold text-[#FFFDF5]/80">Gift Idea</td>
              {gifts.map((g) => (
                <td key={g.elfId} className="px-5 py-3.5 font-semibold text-[#FFFDF5]">
                  {g.giftName}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-5 py-3.5 font-semibold text-[#FFFDF5]/80">Estimated Price</td>
              {gifts.map((g) => (
                <td
                  key={g.elfId}
                  className="font-tabular px-5 py-3.5 font-bold text-[#FFD700]"
                >
                  {formatInr(g.estimatedPriceInr)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-5 py-3.5 font-semibold text-[#FFFDF5]/80">Budget Check</td>
              {gifts.map((g) => (
                <td key={g.elfId} className="px-5 py-3.5">
                  {g.withinBudget ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#34D399]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Within {budgetLabel}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#FCA5A5]">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>Outside {budgetLabel}</span>
                    </span>
                  )}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-5 py-3.5 font-semibold text-[#FFFDF5]/80">Interest Match</td>
              {gifts.map((g) => (
                <td key={g.elfId} className="px-5 py-3.5 text-[#FFFDF5]/80">
                  {g.interestMatch}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-5 py-3.5 font-semibold text-[#FFFDF5]/80">Why It Fits</td>
              {gifts.map((g) => (
                <td key={g.elfId} className="px-5 py-3.5 text-[#FFFDF5]/80">
                  {g.whySuitable}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
