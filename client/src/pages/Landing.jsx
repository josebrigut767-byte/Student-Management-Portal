import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <h1>Register once. Your school record stays in one safe place.</h1>
            <p className="lead">
              Students create an account, submit their details and passport photograph, and receive a
              registration ID. Administrators manage every class from one dashboard.
            </p>
            <div className="hero-actions">
              <Link to="/register" className="btn btn-gold">Register as a student</Link>
              <Link to="/login" className="btn btn-outline">Student login</Link>
            </div>
          </div>

          <div className="id-card" aria-label="Example of a student registration card">
            <div className="id-card-top"><strong>Student Registration</strong><span>Example</span></div>
            <div className="id-card-body">
              <div className="id-photo">Passport photograph</div>
              <div className="id-lines">
                <div><small>Registration ID</small><b className="id-reg">SMP-2026-00001</b></div>
                <div><small>Full name</small><b>Surname, First name</b></div>
                <div><small>Class</small><b>JSS1 to SS3</b></div>
              </div>
            </div>
            <div className="id-card-foot">Your ID is generated automatically after registration.</div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2>How registration works</h2>
          <div className="steps">
            <div className="step"><h3>Create your account</h3><p className="muted">Enter your email and choose a password.</p></div>
            <div className="step"><h3>Fill in your details</h3><p className="muted">Name, address, phone number, gender, class and a passport photograph.</p></div>
            <div className="step"><h3>Get your registration ID</h3><p className="muted">View and update your record any time after you sign in.</p></div>
          </div>
        </div>
      </section>

      <section className="section section-white">
        <div className="container split">
          <div>
            <h2>For students</h2>
            <ul className="checklist">
              <li>See your submitted information and registration ID</li>
              <li>Update your address, phone number and photograph</li>
              <li>Change your password whenever you need</li>
              <li>Only you can see your own record</li>
            </ul>
          </div>
          <div>
            <h2>For administrators</h2>
            <ul className="checklist">
              <li>Totals by gender, junior and senior classes</li>
              <li>Search by name or registration ID, filter by class and gender</li>
              <li>View, edit and delete records with confirmation</li>
              <li>Export student records to CSV</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
