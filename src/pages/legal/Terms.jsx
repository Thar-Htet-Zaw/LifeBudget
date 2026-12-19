import { Link } from 'react-router-dom'
import LegalPage, { Contact, TEAM } from './LegalPage.jsx'

export default function Terms() {
  return (
    <LegalPage
      title="Terms of Use"
      intro={<>
        <h2>The short version</h2>
        <ul>
          <li>LifeBudget is a free student project. Its numbers are estimates to help you plan, not financial advice.</li>
          <li>Please enter honest numbers and don’t misuse the app.</li>
          <li>The app may change or stop when the project ends.</li>
        </ul>
      </>}
    >
      <h2>1. About LifeBudget</h2>
      <p>
        LifeBudget is a free web app made by {TEAM} as a university senior project. By using it, you agree to these terms.
        How we handle your data is explained in the <Link to="/privacy">Privacy Policy</Link>.
      </p>

      <h2>2. Estimates only</h2>
      <p>
        All results — monthly costs, comparisons, simulations and suggested values — are estimates based on the numbers you
        enter and, for suggestions, on what other users have shared. Real prices vary. LifeBudget is not financial advice;
        please check important numbers, such as rent and contract terms, with the landlord or provider before you decide.
      </p>

      <h2>3. Your account</h2>
      <ul>
        <li>You can use LifeBudget without an account. If you create one, keep your password private; you are responsible for activity on your account.</li>
        <li>Give a real email address so you can reset your password.</li>
        <li>You can delete your account at any time in Settings (see the Privacy Policy for how deletion works).</li>
      </ul>

      <h2>4. Shared accommodation information</h2>
      <p>
        If you share an accommodation, you allow LifeBudget to use its numbers in combined, anonymous suggestions for other users.
        Only share figures you believe are accurate, and don’t include anyone’s personal details. We may remove entries that
        look false or inappropriate.
      </p>

      <h2>5. Please don’t</h2>
      <ul>
        <li>enter false data on purpose, for example to distort shared accommodation figures;</li>
        <li>try to access other people’s accounts or data, or break or overload the service;</li>
        <li>use the app for anything illegal.</li>
      </ul>
      <p>We may suspend accounts that do these things.</p>

      <h2>6. Availability</h2>
      <p>
        LifeBudget is provided free and “as is” as part of a student project. We try to keep it working and your data safe,
        but we can’t promise it will always be available or error-free. Features may change, and the service may end when the
        project finishes; if that happens we will try to give users notice on the site first.
      </p>

      <h2>7. Responsibility</h2>
      <p>
        As far as the law allows, {TEAM} is not responsible for losses that come from relying on LifeBudget’s estimates or
        from the service being unavailable.
      </p>

      <h2>8. Changes and contact</h2>
      <p>
        We may update these terms; the date at the top will change when we do. Questions? Contact {TEAM} through <Contact />.
      </p>
    </LegalPage>
  )
}
