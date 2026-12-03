# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Indian K–10 school staff and families across Classes 1–10 (sections A, B, C):
- **Principal (Admin):** Whole-school oversight, settings, RBAC permissions, notice rules, and escalated complaints.
- **HODs:** Wing/department heads (Primary 1–5, High School 6–10) managing their branch's classes, sections, teachers, and students.
- **Teachers / Class Teachers:** Assigned sections and primary class workflows (academics, attendance, remarks, notices, complaint replies).
- **Fee Management:** Finance and accounts office managing fee structures, concessions, invoices, offline payment recording, and analytics.
- **Parents / Guardians:** Linked children's academics, fees, receipts, notices, and complaints (including multi-child sibling switching).
- **Students:** Dedicated read-only Student Portal for homework, remarks, exams, notices, and dues.

## Product Purpose

ClassBridge replaces paper registers and scattered WhatsApp groups with a single school management platform covering academics (homework, remarks, marks/exams, attendance), student records, fee ledgers and receipts, targeted notices, and parent complaints. The immediate goal is preparing for a live deployment at a single specific school after upcoming feature updates and additions are completed.

## Positioning

Engineered specifically for Indian K–10 institutions on a 100% free-tier architecture—zero cloud hosting fees, zero paid SMS or WhatsApp API fees, and zero payment gateway deductions—combining manual offline fee recording, client-side PDF receipt generation, a 3-day SLA complaint auto-escalation engine, and Admin-editable RBAC and notice rules without code changes.

## Operating Context

- **Deployment model:** Single-school tenancy per deployment (not yet deployed; features are still being updated and added).
- **Fee & receipt workflow:** Offline payments (Cash, UPI reference, Cheque, Bank Transfer) recorded manually by the school office with sequential receipts (`RCP-2026-XXXXX`) and browser-generated PDFs.
- **Notifications:** In-app notification center only (no external SMS/WhatsApp).
- **Demo & testing:** Includes a 1-click Demo Role Switcher and Reset Demo Data control with synthetic seed data.
- **Runtime & backend:** Vite + React static frontend (`npm run dev` / `npm run build`) backed by Supabase (PostgreSQL, Auth, Row-Level Security).

## Capabilities and Constraints

- **Confirmed capabilities:** 6-persona RBAC, interactive Permission Matrix and Notice Rules Editor with audit logging, School Branding customizer, class fee structures and concessions, hierarchical notice targeting with read counts and private reply threads, and 3-day SLA auto-escalation of unanswered parent complaints to the Principal.
- **v1 non-goals / constraints:** No online payment gateway, no paid SMS or WhatsApp Business API notifications, and no payroll, hostel, or multi-school tenancy.
- **Project status:** Do not deploy yet; existing features are being updated and new features are still being added.
- **Undecided / pending:** Final target school branding (name/logo) and the exact scope of upcoming feature additions.

## Brand Commitments

- **Default identity:** ClassBridge by One Bridge Infotech (until customized per school in Admin Settings).
- **Language:** English UI and in-app notifications.

## Evidence on Hand

- Product and engineering docs: `README.md`, `Campusly Specification and Plan.md`, `Campusly Database and Security Design.md`, `Campusly Deployment and Operations Guide.md`, `Campusly Test Plan.md`, `Campusly User Guide and Demo Script.md`.
- Database schema and seed migrations: `supabase/migrations/`.
- Campus photography assets in `public/images/`: `campus-hero.jpg`, `campus-classroom.jpg`, `campus-library.jpg`, `campus-stem-lab.jpg`, `campus-athletics.jpg`.
- No live school customer testimonials, press, or production metrics exist yet; future work must not fabricate them.

## Product Principles

1. **Zero recurring platform cost:** Keep hosting, notifications, offline fee workflows, and PDF generation within 100% free-tier boundaries.
2. **Role-scoped clarity:** Each of the six personas sees and acts only on the workflows and records their school role requires.
3. **Configurable without code:** Permissions, notice targeting rules, and school branding live as data editable in Admin Settings.
4. **Accountability by default:** Fee ledgers, permission changes, and parent complaints maintain clear audit trails and 3-day SLA escalation.

## Accessibility & Inclusion

- English UI and notifications.
- Target standard web accessibility (WCAG AA).
