# Metrics & Instrumentation Plan

## North Star Metric

**Weekly Saved & Shared Reports with Qualified Savings (`>$1,000/mo`)**

Why: A saved report containing `>$1,000/mo` in non-double-counted savings indicates a real engineering team found the analysis credible enough to persist, email, or share internally with stakeholders.

## Three Input Metrics

1. **Workload Completion Rate**: `% of /calculator or /intake visitors who reach /results` (target: `≥ 45%`).
2. **Report Save Rate**: `% of /results sessions that submit POST /api/reports` (target: `≥ 20%`).
3. **Public Report Viral Factor**: `unique /report/[id] views per saved report` (target: `≥ 1.8 views/report`).

## Instrumentation Plan

Add privacy-friendly event tracking (e.g., PostHog or Plausible — cookie-free) at these exact hooks:

| Event Name | Trigger Location | Properties (No PII) |
| :--- | :--- | :--- |
| `calculator_started` | `src/app/calculator/page.tsx` mount | `workload_count` |
| `ai_intake_submitted` | `POST /api/intake` | `char_length`, `status_code`, `fallback_triggered` |
| `results_viewed` | `src/app/results/page.tsx` mount | `savings_band`, `lever_count`, `show_meterline_pitch` |
| `report_saved` | `POST /api/reports` (201) | `savings_band`, `workload_count`, `email_sent` |
| `public_report_viewed` | `src/app/report/[id]/page.tsx` | `report_id` |
| `price_alert_subscribed` | `POST /api/alerts` (201) | `provider_filter`, `target_savings_pct` |

## Direction-Change Threshold

If **after 200 completed `/results` sessions**:
- **Report Save Rate < 8%**: Simplify the save form (email-only default, collapse optional fields behind an expandable toggle) and add a one-click PDF/Markdown export preview.
- **AI Intake Fallback/Error Rate > 15%**: Review prompt validation logs, adjust timeout/model, or tighten example prompts on `/intake`.
- **Average Qualified Savings (`>$1,000/mo`) < 10%**: Shift distribution focus from solo indie communities to Series A/B engineering teams running higher-volume production stacks.
