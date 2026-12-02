# Campusly: User Guide and Demo Script

Prepared for Bhuvan Lolla. Companion to the Campusly specification.

Part 1 is the guide each kind of user needs. Part 2 is a walkthrough for demonstrating Campusly from start to finish. All names and figures in the demo are synthetic.

# Part 1: User Guide

## 1. Signing in

Everyone signs in with the email and password the school gave them. Accounts are created by the school office; there is no public sign-up. After signing in, each person lands on a home screen made for their role, and the left menu shows only the pages they may use.

In the demo, the login screen has a role switcher: one click signs in as Admin, HOD, Teacher, or Parent.

| Role | Home screen shows |
| --- | --- |
| Admin (Principal) | Fee dues, escalated complaints, recent notices, school overview |
| HOD | Their department's sections, notices, complaints |
| Teacher | Their sections, notices, complaints |
| Parent | Each child's fees, notices, complaints |

The bell icon at the top shows in-app notifications. A number on it means unread items.

## 2. Admin (Principal)

**Students and sections.** Open Students to add, edit, or deactivate a student, and to link a student to one or two parents. Each student belongs to one section of one class.

**Fees.**

1. Open Fees, then Structures, and create a structure for a class and academic year. Add its fee heads with amounts and due dates.
2. Choose Generate invoices. One invoice is created for every active student in that class. Running it again does not create duplicates.
3. To give a concession, open the student's invoice, enter the amount and a reason.
4. When money is received, open the invoice and choose Record payment. Enter the amount, mode, and reference. Part payments are fine; the invoice shows partial until the balance is cleared.

**Notices.** Choose New notice, write the title and message, pick who it goes to (whole school, a class, a section, a department, all teachers, or one person), and set an expiry date or pin it if needed. The notice page shows how many people have read it.

**Complaints.** Open Complaints to see every thread. Escalated complaints are those with no staff reply for 3 days; they appear at the top and in your bell. Reply in the thread. The original staff member stays on it.

**Settings.**

- *Permissions:* tick or untick what each role may do. The change applies the next time that role loads a page.
- *Notice rules:* choose which audiences each role may send to.
- *Branding:* set the school name and logo.
- *Demo controls:* the Reset demo data button (demo only).

## 3. HOD (Head of Department)

- **Students:** view students in the sections your department teaches.
- **Notices:** send to your department's teachers, or to parents of the sections your department teaches. Read notices addressed to you.
- **Complaints:** see and reply to complaints about students in those sections.
- You cannot change fees, student records, or settings.

## 4. Teacher

- **Students:** view students in your own sections.
- **Notices:** send to the parents of your own sections. Read notices addressed to you.
- **Complaints:** see and reply to complaints about students in your sections. A complaint with no reply for 3 days goes to the Principal, so reply promptly or pass it up yourself.
- You cannot see other teachers' sections, fees, or settings.

## 5. Parent

One parent account covers all of your children. Each child has a page, which is also where the child's own information is shown: students do not have separate logins.

- **Fees:** see each invoice, what has been paid, what is left, and the status. Open a payment to download its receipt. You get a notification when a payment is recorded or an invoice is overdue.
- **Notices:** read notices sent to you, your child's class, or your child's section. Pinned notices stay at the top.
- **Complaints:** choose New complaint, pick the child and a category (academic, fees, safety, transport, other), and describe the issue. Your child's class teacher is told first. If no one replies for 3 days it goes to the Principal. When the matter is settled, mark it resolved; you can reopen it later.

## 6. Common questions

| Question | Answer |
| --- | --- |
| I cannot see my child | The office has not linked your account to the child yet. Ask them to link it. |
| A menu item is missing | Your role does not include that page. |
| Can a student log in? | No. Students are seen through the parent account. |
| Can I pay online? | Offline payments (Cash, UPI, Cheque, Bank Transfer) are recorded manually by the office. This avoids payment gateway fees (2–3% transaction cuts) and keeps the platform 100% free. |
| Will I get an SMS or WhatsApp message? | No. All notifications and updates are delivered instantly inside Campusly via the in-app notification center, keeping the platform 100% free of telecom SMS DLT and WhatsApp API charges. |
| A notice disappeared | It reached its expiry date. |

# Part 2: Demo Script

The demo tells one story across four roles. Start from a freshly reset demo so the data is the same every time.

## 7. Before you start

- Press Reset demo data as Admin.
- Set the school name and logo to the school you are presenting to.
- Open the login screen in a window you can switch roles from.

## 8. The walkthrough

| Step | Sign in as | Do this | Point out |
| --- | --- | --- | --- |
| 1 | Admin | Open the home screen | One screen for dues, escalations, and notices |
| 2 | Admin | Fees: open a class structure, generate invoices | Invoices created for every student, no duplicates on a second run |
| 3 | Admin | Record a part payment on one invoice | Status becomes partial; the parent is notified |
| 4 | Parent | Open the child's fees | Balance and payment history; download the receipt |
| 5 | Teacher | Post a notice to one section | Only that section's parents will see it |
| 6 | Parent | Open the bell, read the notice | Notification and read tracking |
| 7 | Parent | Raise a complaint about a child | Goes to the class teacher |
| 8 | Teacher | Reply to the complaint | Status changes to replied |
| 9 | Admin | Open the seeded complaint close to escalation | Auto-escalation to the Principal after 3 days with no reply |
| 10 | HOD | Show students and complaints | Limited to the department's sections |
| 11 | Admin | Settings: untick a permission for Teacher, switch to Teacher | Rules are data, and changes apply at once |
| 12 | Admin | Settings: change the school name and logo | Branding for any school |
| 13 | Admin | Press Reset demo data | The demo returns to its starting state |

## 9. Questions to expect

| Question | Suggested answer |
| --- | --- |
| Is this real student data? | No. Every name and number is generated. |
| Can parents pay online? | Payments are recorded manually by the office (Cash, UPI reference, Cheque, Bank Transfer). This keeps the school 100% free from gateway setup fees and 2–3% per-transaction merchant deductions. |
| Can we change who sees what? | Yes, in Settings, without code changes. |
| What stops a parent seeing another family's child? | Database-level row security, tested for each role. |
| Does it work on a phone? | Yes. The layout is built for phone width. |
| What about SMS or WhatsApp? | Notifications are completely in-app via the notification center and bell badge. This eliminates Indian telecom SMS DLT charges and Meta's WhatsApp Business per-conversation API fees, keeping operating costs at zero. |
