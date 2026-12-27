import { createFileRoute, Link } from "@tanstack/react-router";
import { Workspace, Panel } from "@/components/app/Workspace";
import { metadata } from "@/components/app/page-metadata";
export const Route = createFileRoute("/privacy")({
  head: () =>
    metadata(
      "Privacy policy",
      "How tribemoney uses financial data, consent, access logs and your privacy choices.",
    ),
  component: Page,
});
function Page() {
  return (
    <Workspace
      title="Privacy policy"
      subtitle="Plain-language information about your choices. Version 27 December 2026."
      publicPage
    >
      <Panel>
        <article className="max-w-3xl space-y-6 text-sm leading-7">
          <section>
            <h2 className="text-lg font-bold">Who to contact</h2>
            <p>
              tribemoney’s grievance contact is{" "}
              <a className="text-primary underline" href="mailto:ashnabh@gmail.com">
                ashnabh@gmail.com
              </a>
              .
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">What you choose to share</h2>
            <p>
              Income and expense records support your own charts and spending comparisons. Goals
              support savings calculations, emergency targets and challenges. Bills support due
              dates and reminders. Portfolio records support dated values, asset mix and
              concentration. Family details support income, savings, loan and insurance planning.
              Notification details support reminders only. Each type has separate consent in{" "}
              <Link to="/profile" className="text-primary underline">
                Privacy &amp; security
              </Link>
              ; none starts enabled.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Withdrawal, export and deletion</h2>
            <p>
              You can withdraw any consent. This stops that feature’s normal reads, new collection
              and processing; existing records remain until erased. You can export your records,
              including records for withdrawn consents. Erase app data removes financial records,
              consent and access histories, roles and authenticator setup. A device you had signed
              out stays signed out: only a minimal entry for it is kept. Delete your sign-in account
              through Manage account. Scheduled checks inspect up to five confirmed accounts each
              hour and automatically erases remaining records when Lovable Auth explicitly confirms
              an account was deleted. Removal is not immediate; the time depends on how many
              accounts need checking. Failed checks keep records for retry. Imported records
              awaiting identity mapping are excluded.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Security and storage</h2>
            <p>
              Your records are stored in Lovable Cloud and private to your account. Financial
              actions require a device-specific authenticator check. New portfolio names, goal
              names, bill names and transaction notes are encrypted on the server. Some legacy
              financial fields and amounts remain unencrypted at the application-field level; do not
              enter full bank or card numbers, passwords, PINs or OTPs. Passwords and sign-in
              sessions are handled by Lovable Auth, not stored in financial tables. Data access is
              recorded as action, type and time, without copying financial details into the log.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Reminders and external services</h2>
            <p>
              Email reminders are not active. Push reminders are sent only if you give notification
              and bill consent and turn them on for a device. They are delivered through Google
              Firebase Cloud Messaging and say the type of bill and when it is due, never its name
              or amount. The identifier for your device is stored encrypted. Turn reminders off on
              the Bills page, or withdraw consent to stop them on every device. The Sign out button
              stops them on that browser. The automatic sign-out after 15 minutes without activity
              keeps them on, so that reminders still arrive.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Practice samples</h2>
            <p>
              Public demos use fictional records and do not save your changes. If you choose to
              populate a signed-in practice workspace, we store only the sample count, reference
              date and generator version in Lovable Cloud for your account. The fictional records
              are generated from those settings. They never change your real balances or trigger
              reminders. You can clear these settings separately; your data download includes them
              and app-data erasure removes them.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Retention and limits</h2>
            <p>
              Application records and access history remain until you erase them. Consent history
              records each choice and its purpose. A formal automatic retention schedule and
              backup-erasure timeline have not yet been established. An application deletion does
              not establish when copies in hosting backups disappear. No claim of legal compliance
              is made; rules differ by country and need review for where your visitors are.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Visitor analytics</h2>
            <p>
              Lovable collects this data for us.{" "}
              <a
                href="https://lovable.dev/privacy"
                target="_blank"
                rel="noreferrer"
                className="text-primary underline"
              >
                Lovable’s privacy policy
              </a>{" "}
              explains how it handles it. Its visitor analytics uses no cookies, stores nothing on
              your device, does not keep IP addresses and does not identify visitors. It records
              pages visited, referrers, country, browser, operating system, device type, time on
              page, page speed, errors and clicks. Detailed data is kept for 90 days and daily
              summaries for a year.
            </p>
            <p>
              We record clicks and other actions for every visitor, unless your browser sends a
              Global Privacy Control signal. We count basic visit statistics for every visitor:
              pages visited, time on page, page speed and errors. This uses no cookies and doesn’t
              identify you.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Essential cookies</h2>
            <p>
              Our hosting provider sets one strictly necessary cookie. It makes sure every page you
              load comes from the same version of the site. It holds no information about you and
              expires within 7 days. Signing in also sets cookies that keep you signed in. The app
              saves your language preference in a cookie; it does not save financial records in
              browser storage.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Financial information</h2>
            <p>
              Market history and sample prices are labelled as illustrations until a licensed source
              is connected. Market Insights are shared general information, not personalised
              investment advice. The app does not recommend a stock, fund or ETF to buy, sell or
              hold.
            </p>
          </section>
        </article>
      </Panel>
    </Workspace>
  );
}
