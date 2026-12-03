# Notes for Claude

Practice site for one 5th-grade student preparing for the AMC 8. The tutor (Thomas, SFMA) checks progress weekly. This repo is public: keep family names, passwords and any personal data out of it.

## Rules the code must keep
- Mastery: 4 in a row, first try, no hints (2 after a missed review). A miss resets the streak. Review after 1, 3, 7 days.
- No skipping. Hints come after 2 wrong tries; there are 3 hints and none of them gives the answer. Hints break the streak.
- Every wrong answer is matched to a known mistake with its own message. Check answers by value; expressions are compared as polynomials, and the required form is checked separately.
- Problems come from seeded templates. Every template must pass `npm test` (1000 seeds).
- Plain, friendly wording. No emoji, no shaming. Visuals before symbols. Must work on iPad (big touch targets, on-screen keypad).
- Data always goes to Supabase. localStorage is only an offline queue or the labelled preview mode.
- Ask Thomas before adding features that aren't in the plan.

## Plan
Done: negatives (N), notation (M0), substitution (M1), combining and equivalence (M2), tutor dashboard, weekly PDF report.
Next: M3 function machines and made-up operations, M4 fractions, M5 linear equations (balance-scale visual, step-by-step word problems with a "what is the question asking?" step). Then Phase 2: exponents, percent/ratio/rates, number theory, counting, geometry, SFFT.

## Supabase
Project ref `nwlhcjjkahujzosxrvbh`. Schema is in `supabase/schema.sql`. Change the schema through migrations, and keep RLS on for every table.
