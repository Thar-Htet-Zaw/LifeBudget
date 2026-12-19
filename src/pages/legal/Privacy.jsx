import LegalPage, { Contact, TEAM } from './LegalPage.jsx'

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={<>
        <h2>The short version</h2>
        <ul>
          <li>You can use LifeBudget without an account. Then everything stays in your own browser and nothing is sent to us.</li>
          <li>With an account, we store your email, your profile and the estimates, comparisons and plans you save, so you can use them on any device.</li>
          <li>We do not sell your data, show ads, or use tracking or analytics tools.</li>
          <li>You can delete your account at any time in Settings. It is removed for good after 3 days.</li>
        </ul>
      </>}
    >
      <h2>1. Who we are</h2>
      <p>
        LifeBudget is a free web app that helps students plan their living costs. It is a university
        senior project made by {TEAM}, a team of students. It is not a company. In this policy, “we” means {TEAM}.
      </p>

      <h2>2. Using LifeBudget without an account</h2>
      <p>
        If you don’t sign up, your estimate, comparisons, simulations and saved plans are kept only in your
        browser’s storage on your device. We cannot see them. Clearing your browser data removes them.
        Accommodation search suggestions you see come from built-in sample data or from combined figures
        (see section 4); searching does not store what you type.
      </p>

      <h2>3. What we collect when you have an account</h2>
      <ul>
        <li><strong>Sign-in details.</strong> Your email address. If you sign up with email, your password is stored
          only in encrypted (hashed) form by our sign-in provider; we never see it.</li>
        <li><strong>Google sign-in.</strong> If you choose “Continue with Google”, Google shares your name and email
          address with us. We do not get access to your Gmail, Google Drive, contacts or anything else in your Google account.</li>
        <li><strong>Profile.</strong> Your name, and optionally your student status and university, which you can change in Settings.</li>
        <li><strong>Your plans.</strong> The estimate you are working on, your comparison, and the plans and simulations you save,
          including their names and notes.</li>
        <li><strong>Account timestamps.</strong> When records were created or updated, and when you asked to delete your account.</li>
      </ul>

      <h2>4. Accommodations you choose to share</h2>
      <p>
        When you add an accommodation in Comparison while logged in, the box “Share this place anonymously” is ticked by default.
        If you leave it ticked, we store that place’s name, location, rent range, number of people sharing, and water and
        electricity rates and usage. Other users only ever see <strong>combined figures</strong> (for example, the middle value
        of all entries for a place) — never who entered them or any single person’s entry.
      </p>
      <p>
        Shared entries are linked to your account in our database only so you can update them and so they are deleted
        together with your account. Untick the box on any place to stop sharing it. Please don’t put personal details,
        such as a room number or someone’s name, in the place name or location.
      </p>

      <h2>5. How we use your data</h2>
      <ul>
        <li>To run the app: sign you in, save your work and show it on any device you log in from.</li>
        <li>To suggest typical costs for accommodations from shared entries (section 4).</li>
        <li>For our senior project report and presentation, we may use <strong>anonymous, combined statistics</strong>,
          such as the average rent in an area. These never identify you.</li>
        <li>To send you emails you ask for, such as confirming your email address or resetting your password.</li>
      </ul>
      <p>We do not sell or rent your data, use it for advertising, or make automated decisions about you.</p>

      <h2>6. Services that process data for us</h2>
      <ul>
        <li><strong>Supabase</strong> runs our database and sign-in. Your account data is stored on its servers in Singapore.</li>
        <li><strong>Vercel</strong> hosts the website. Like most websites, its servers may keep basic technical logs
          (such as IP address, browser type and pages requested) for a short time for security and reliability.</li>
        <li><strong>Google</strong>, only if you choose to sign in with Google.</li>
      </ul>
      <p>
        LifeBudget’s use of information received from Google APIs adheres to the{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">Google API Services User Data Policy</a>,
        including the Limited Use requirements.
      </p>

      <h2>7. Browser storage</h2>
      <p>
        LifeBudget uses your browser’s local storage to keep your work and, if you log in, to keep you signed in.
        It is not used to track you across other websites, and we don’t use advertising or analytics cookies.
      </p>

      <h2>8. How long we keep data, and deleting it</h2>
      <ul>
        <li>We keep your account data for as long as you have an account.</li>
        <li>You can delete your account in <strong>Settings → Delete account</strong>. You then have 3 days to change your mind
          by logging in and restoring it. After that, your account, profile, plans and shared accommodations are permanently deleted.</li>
        <li>You can delete a single plan at any time in Saved Plans.</li>
        <li>Combined statistics that were already calculated (section 5) contain no personal data and may remain in our project report.</li>
      </ul>

      <h2>9. Your choices</h2>
      <p>
        You can see and change your profile and plans in the app at any time, stop sharing a place, or delete your account.
        If you want a copy of your data, or have any other request about your data, contact us (section 12) and we will
        reply as soon as we can.
      </p>

      <h2>10. Security</h2>
      <p>
        Data is sent over encrypted connections (HTTPS). Our database is set up so that each account can only read and change
        its own data. No system is perfectly secure, so please use a strong password and don’t store sensitive information
        in plan names or notes.
      </p>

      <h2>11. Children</h2>
      <p>LifeBudget is made for university students. It is not intended for children under 13.</p>

      <h2>12. Changes and contact</h2>
      <p>
        If we change this policy, we will update the date at the top of this page. For questions or requests about
        your data, contact {TEAM} through <Contact />.
      </p>
    </LegalPage>
  )
}
