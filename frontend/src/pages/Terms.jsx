import { Link } from 'react-router-dom';

export default function Terms() {
  return (
    <div className="terms-page">
      <div className="terms-card">
        <Link to="/login" className="terms-back">&larr; Back</Link>
        <img src="/logo.png" alt="Meowvement" className="auth-logo" />
        <h1>Terms, Conditions &amp; Development Agreement</h1>
        <p className="muted">
          Meowvement: Stray Cat Rescue and Adoption Management System<br />
          Effective Date: November 2026
        </p>

        <h2>Part I: User Terms and Conditions</h2>

        <h3>1. Acceptance of Terms</h3>
        <p>
          By creating an account or using Meowvement (the &ldquo;System&rdquo;), you agree to these Terms and Conditions.
          If you do not agree, please do not use the System. These terms apply to all users, including
          clients, adopters, and shelter administrators.
        </p>

        <h3>2. About the System</h3>
        <p>
          Meowvement is operated by Meowvement Cat Rescue &amp; Shelter (the &ldquo;Organization&rdquo;) to receive stray cat
          reports, maintain records of rescued cats, and process adoption applications.
        </p>

        <h3>3. User Accounts</h3>
        <ul>
          <li>You must provide accurate and complete information during registration.</li>
          <li>You are responsible for keeping your login credentials confidential and for all activity under your account.</li>
          <li>Notify Meowvement immediately if you suspect unauthorized access to your account.</li>
          <li>Administrators reserve the right to suspend or delete accounts that violate these terms.</li>
        </ul>

        <h3>4. Reporting Stray Cats</h3>
        <ul>
          <li>Reports must be truthful and include an authentic photo of the cat observed.</li>
          <li>Do not submit duplicate, fabricated, or misleading reports, or photos you do not have permission to upload.</li>
          <li>Indicate honestly whether the cat appears owned (e.g., wearing a collar or well-groomed). Staff review every report to determine appropriate action.</li>
          <li>Submitting a report does not guarantee immediate rescue; never put yourself in physical danger to capture an animal.</li>
          <li>Reports may only be edited or deleted while their status remains &ldquo;Reported&rdquo; prior to staff review.</li>
        </ul>

        <h3>5. Adoption Process &amp; Agreement</h3>
        <ul>
          <li>Submitting an adoption request does not guarantee approval. Meowvement conducts screening and retains final approval authority.</li>
          <li>While a request is pending, the selected cat is reserved and unavailable to other applicants. You may cancel while the request is still pending.</li>
          <li>System use is free of charge. Any adoption fees or voluntary donations are settled directly with the Organization outside the System.</li>
          <li>Physical handover of the cat occurs in person at the shelter.</li>
          <li>By adopting, you agree to provide proper nutrition, indoor shelter, and veterinary care (including vaccinations), never abandon or sell the animal, allow welfare follow-ups, and return the cat to Meowvement if you can no longer care for it.</li>
        </ul>

        <h3>6. Data Privacy (Republic Act No. 10173)</h3>
        <p>
          In accordance with the Philippine Data Privacy Act of 2012 (RA 10173), we collect your full name, email address,
          contact number, home address, submitted forms, uploaded photos, and system activity logs strictly to operate
          rescue and adoption workflows.
        </p>
        <ul>
          <li>Your personal data is accessible only to you and authorized Meowvement administrators and is never sold to third parties.</li>
          <li>Passwords are encrypted using cryptographic hashing and cannot be viewed in plain text.</li>
          <li>You may update your profile details or request record correction/deletion, subject to retention of completed adoption logs.</li>
        </ul>

        <h3>7. Prohibited Conduct</h3>
        <ul>
          <li>Submitting false, abusive, or unlawful content or non-image/malicious files.</li>
          <li>Using the System to sell, trade, or harm animals.</li>
          <li>Attempting to bypass authentication, access restricted admin routes, or tamper with system records.</li>
        </ul>

        <hr style={{ margin: '28px 0', border: 'none', borderTop: '1px solid #e5e7eb' }} />

        <h2>Part II: Software Development &amp; Service Agreement</h2>
        <p className="muted" style={{ textAlign: 'left', marginBottom: '12px' }}>
          Contract between Meowvement Cat Rescue &amp; Shelter (&ldquo;Client / Company&rdquo;) and Joveylaine P. De Guzman (&ldquo;Developer&rdquo;)
        </p>

        <h3>1. Scope of Work &amp; Deliverables</h3>
        <p>
          The Developer agrees to design, build, test, and deploy the Meowvement Web Application using Node.js, Express,
          React, and a relational SQL database. Core deliverables include role-based authentication (Client and Admin),
          CRUD management modules (Cats, Breeds, Stray Reports, Adoption Requests, Users), search and filtering,
          SQL-joined exportable reports, system activity logging, and live HTTPS web deployment.
        </p>

        <h3>2. Intellectual Property &amp; Ownership</h3>
        <p>
          Upon final project completion and acceptance, all custom source code, database schemas, and user interface
          assets created specifically for Meowvement are transferred to the Client for operational use, while third-party
          open-source libraries remain governed by their respective licenses.
        </p>

        <h3>3. Confidentiality &amp; Data Security</h3>
        <p>
          The Developer agrees to keep all Client credentials, database configurations, and user records strictly
          confidential and to implement industry-standard security controls including hashed passwords, JWT session
          authentication, role-based access control, and SSL/TLS encryption in production.
        </p>

        <h3>4. Warranty, Maintenance &amp; Limitation of Liability</h3>
        <p>
          The Developer provides a thirty (30) day post-deployment bug-fix warranty covering defects in documented features.
          Neither the Developer nor the Organization shall be liable for indirect damages, third-party hosting outages,
          or losses resulting from unauthorized credential sharing or inaccurate user-submitted data.
        </p>

        <h3>5. Contact &amp; Execution</h3>
        <p>
          For inquiries regarding these Terms or the Development Agreement, contact Meowvement Administration at{' '}
          <strong>meowvement.rescue@gmail.com</strong> or reach out through the Shelter Desk.
        </p>
      </div>
    </div>
  );
}