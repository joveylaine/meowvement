import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function About() {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="terms-page">
      <div className="terms-card">
        <Link to="/" className="terms-back">&larr; Back to Home</Link>
        <img src="/logo.png" alt="Meowvement" className="auth-logo" />
        <h1>About Meowvement</h1>
        <p className="muted">
          Stray Cat Rescue &amp; Adoption Management System<br />
          Created November 2026
        </p>

        <h2>Why I Built This Website</h2>
        <p>
          Stray cats in our communities often go unnoticed, unrecorded, or without timely medical care and shelter
          support. Many kind-hearted people want to report a stray in need or adopt a rescued cat, yet rescuers
          frequently rely on scattered posts and manual records that make follow-ups difficult.
        </p>
        <p>
          <strong>Meowvement</strong> was created to bridge that gap—giving community members an easy way to
          report stray sightings with photos and location details, browse vaccinated cats ready for adoption,
          and track every rescue from initial report to a safe forever home.
        </p>

        <h2>Core Goals of the System</h2>
        <ul>
          <li><strong>Faster Stray Reporting:</strong> Centralize stray sightings with clear descriptions, locations, and status tracking.</li>
          <li><strong>Transparent Adoption Workflow:</strong> Match rescued cats with verified adopters while keeping shelter records organized.</li>
          <li><strong>Accountability &amp; Reporting:</strong> Provide administrators with summary dashboards, SQL-joined exportable reports, and full activity logs.</li>
        </ul>

        <hr style={{ margin: '26px 0', border: 'none', borderTop: '1px solid #EFE4D4' }} />

        <h2>Developer Profile</h2>
        <div className="dev-profile-box">
          {imgError ? (
            <div className="dev-avatar">JD</div>
          ) : (
            <img
              src="/developer.jpg"
              alt="Joveylaine P. De Guzman"
              className="dev-avatar"
              style={{ objectFit: 'cover' }}
              onError={() => setImgError(true)}
            />
          )}
          <div className="dev-info">
            <h3>Joveylaine P. De Guzman</h3>
            <p className="dev-role">Full-Stack Web Developer</p>
            <p className="dev-bio">
              Passionate about combining full-stack software development with clean UI/UX design and visual
              storytelling to build practical web applications that solve real community problems.
            </p>
            <div className="dev-tags">
              <span>Node.js &amp; Express</span>
              <span>React</span>
              <span>MySQL</span>
              <span>UI/UX Design</span>
            </div>
          </div>
        </div>

        <hr style={{ margin: '30px 0', border: 'none', borderTop: '2px solid #EFE4D4' }} />

        <h2>Terms, Conditions &amp; Development Agreement</h2>
        <p className="muted" style={{ textAlign: 'left', marginBottom: '14px' }}>
          Effective Date: November 2026
        </p>

        <h3>1. Acceptance of Terms</h3>
        <p>
          By creating an account or using Meowvement (the &ldquo;System&rdquo;), you agree to these Terms and Conditions.
          If you do not agree, please do not use the System. These terms apply to all users, including
          clients, adopters, and shelter administrators.
        </p>

        <h3>2. User Accounts</h3>
        <ul>
          <li>You must provide accurate and complete information during registration.</li>
          <li>You are responsible for keeping your login credentials confidential and for all activity under your account.</li>
          <li>Administrators reserve the right to suspend or delete accounts that violate these terms.</li>
        </ul>

        <h3>3. Reporting Stray Cats</h3>
        <ul>
          <li>Reports must be truthful and include an authentic photo of the cat observed.</li>
          <li>Do not submit duplicate, fabricated, or misleading reports, or photos you do not have permission to upload.</li>
          <li>Indicate honestly whether the cat appears owned. Staff review every report to determine appropriate action.</li>
          <li>Reports may only be edited or deleted while their status remains &ldquo;Reported&rdquo; prior to staff review.</li>
        </ul>

        <h3>4. Adoption Process &amp; Agreement</h3>
        <ul>
          <li>Submitting an adoption request does not guarantee approval. Meowvement conducts screening and retains final approval authority.</li>
          <li>While a request is pending, the selected cat is reserved and unavailable to other applicants. You may cancel while the request is still pending.</li>
          <li>By adopting, you agree to provide proper nutrition, indoor shelter, and veterinary care (including vaccinations), never abandon or sell the animal, allow welfare follow-ups, and return the cat to Meowvement if you can no longer care for it.</li>
        </ul>

        <h3>5. Data Privacy (Republic Act No. 10173)</h3>
        <p>
          In accordance with the Philippine Data Privacy Act of 2012 (RA 10173), we collect your full name, email address,
          contact number, home address, submitted forms, uploaded photos, and system activity logs strictly to operate
          rescue and adoption workflows. Passwords are stored in encrypted form, and personal data is never sold to third parties.
        </p>

        <h3>6. Software Development &amp; Service Agreement (Company &amp; Developer)</h3>
        <p>
          <strong>Parties:</strong> Meowvement Cat Rescue &amp; Shelter (&ldquo;Company / Client&rdquo;) and Joveylaine P. De Guzman (&ldquo;Developer&rdquo;).
        </p>
        <ul>
          <li><strong>Scope of Work:</strong> The Developer designed, built, tested, and deployed the Meowvement Web Application using Node.js, Express, React, and MySQL, including role-based access (Client and Admin), CRUD modules, search and filtering, SQL-joined exportable reports, activity logging, and live HTTPS hosting.</li>
          <li><strong>Intellectual Property:</strong> Upon final project acceptance, custom source code, database schemas, and UI assets created specifically for Meowvement belong to the Client for operational use.</li>
          <li><strong>Confidentiality &amp; Security:</strong> The Developer agrees to protect all Client credentials and user records and enforce hashed passwords, JWT authentication, and SSL/TLS encryption in production.</li>
          <li><strong>Warranty &amp; Liability:</strong> Includes a thirty (30) day post-deployment bug-fix warranty. Neither the Developer nor the Organization is liable for indirect damages, hosting outages, or inaccurate user-submitted data.</li>
        </ul>

        <div style={{ marginTop: '24px', display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/register" className="btn" style={{ textDecoration: 'none' }}>Sign up to Care</Link>
          <Link to="/login" className="btn secondary" style={{ textDecoration: 'none' }}>Log in</Link>
        </div>
      </div>
    </div>
  );
}