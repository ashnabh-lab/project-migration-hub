import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { lovable } from "@/integrations/lovable-client";
import { Workspace, Panel, Stat } from "@/components/app/Workspace";
import { DemoPanels } from "@/components/app/DemoPanels";
import { Button } from "@/components/ui/button";
import { readPractice, populatePractice, clearPractice } from "@/lib/practice.functions";
import { practicePage, practiceTotals } from "@/lib/practice";
import { formatINR } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { metadata } from "@/components/app/page-metadata";
export const Route = createFileRoute("/practice")({
  validateSearch: (s: Record<string, unknown>): { page?: number } =>
    typeof s["page"] === "number" && Number.isFinite(s["page"]) ? { page: s["page"] } : {},
  head: () =>
    metadata(
      "Practice workspace",
      "Populate a private fictional household dataset without changing your real financial records.",
    ),
  component: Page,
});
function Page() {
  const { lang } = useLang();
  return (
    <Workspace
      title={lang === "hi" ? "अपना नमूना संसार बनाएँ" : "Your practice workspace"}
      subtitle={
        lang === "hi"
          ? "बहुत सारे काल्पनिक रिकॉर्ड आज़माएँ। असली खाते और रिमाइंडर अलग रहते हैं।"
          : "Explore a full fictional year. Real balances, consent choices and reminders stay untouched."
      }
    >
      <Practice />
    </Workspace>
  );
}
function Practice() {
  const { lang } = useLang();
  const text = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const { data: session } = lovable.auth.useSession();
  const read = useServerFn(readPractice),
    populate = useServerFn(populatePractice),
    clear = useServerFn(clearPractice),
    qc = useQueryClient();
  const key = ["practice", session?.user.id];
  const q = useQuery({ queryKey: key, queryFn: () => read(), enabled: !!session, retry: false });
  const [count, setCount] = useState<120 | 500 | 1000>(500),
    [confirmed, setConfirmed] = useState(false);
  const { page: rawPage } = Route.useSearch(),
    navigate = Route.useNavigate();
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: key });
    await navigate({ search: { page: 0 } });
  };
  const save = useMutation({
    mutationFn: () => populate({ data: { count, confirmation: "CREATE SAMPLE DATA" } }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: () => clear({ data: { confirmation: "CLEAR SAMPLE DATA" } }),
    onSuccess: refresh,
  });
  const pages = Math.ceil((q.data?.record_count ?? 0) / 50);
  const page = Math.max(0, Math.min(pages - 1, Math.floor(rawPage ?? 0)));
  const totals = q.data ? practiceTotals(q.data) : null;
  return (
    <div className="grid gap-5">
      <Panel
        title={text("Populate sample data", "नमूना डेटा भरें")}
        description={text(
          "Only sample-generation settings are saved to your private practice workspace in Lovable Cloud. Fictional rows are reproduced from those settings. No real transactions, goals, bills or notifications are created.",
          "Lovable Cloud में आपके निजी अभ्यास के लिए सिर्फ नमूना बनाने की सेटिंग सेव होती है। उससे काल्पनिक रिकॉर्ड दिखते हैं। असली खर्च, लक्ष्य, बिल या सूचनाएँ नहीं बनते।",
        )}
      >
        <div
          role="radiogroup"
          aria-label={text("Sample record count", "नमूना रिकॉर्ड की संख्या")}
          className="flex flex-wrap gap-3"
        >
          {([120, 500, 1000] as const).map((n) => (
            <Button
              role="radio"
              aria-checked={count === n}
              variant={count === n ? "default" : "outline"}
              onClick={() => setCount(n)}
              key={n}
            >
              {n} {text("records", "रिकॉर्ड")}
            </Button>
          ))}
        </div>
        <label className="mt-5 flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="mt-1 size-5 shrink-0"
          />
          {text(
            "I understand these are fictional samples, stored separately from my real finances. Generating again replaces only my practice workspace.",
            "मैं समझता हूँ कि ये काल्पनिक नमूने हैं और असली वित्त से अलग हैं। दोबारा बनाने पर सिर्फ अभ्यास की सेटिंग बदलेगी।",
          )}
        </label>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            disabled={!confirmed || save.isPending || remove.isPending}
            onClick={() => save.mutate()}
          >
            {save.isPending
              ? text("Creating…", "बना रहे हैं…")
              : text("Populate sample workspace", "नमूना संसार भरें")}
          </Button>
          {q.data && (
            <Button
              variant="outline"
              disabled={save.isPending || remove.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    text(
                      "Clear only this sample workspace? Real records will not change.",
                      "सिर्फ नमूना हटाएँ? असली रिकॉर्ड नहीं बदलेंगे।",
                    ),
                  )
                )
                  remove.mutate();
              }}
            >
              {text("Clear sample data", "नमूना डेटा हटाएँ")}
            </Button>
          )}
        </div>
        {(save.isError || remove.isError || q.isError) && (
          <p role="alert" className="mt-4 text-destructive">
            {text(
              "Could not complete this action. Confirm your authenticator and try again.",
              "यह काम पूरा नहीं हुआ। ऑथेंटिकेटर की पुष्टि करके फिर कोशिश करें।",
            )}
          </p>
        )}
      </Panel>
      {q.isPending && (
        <p>{text("Loading practice settings…", "अभ्यास की सेटिंग लोड हो रही हैं…")}</p>
      )}
      {q.data && totals && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              label={text("Fictional records", "काल्पनिक रिकॉर्ड")}
              value={String(q.data.record_count)}
            />
            <Stat
              label={text("Sample yearly income", "नमूना सालाना कमाई")}
              value={formatINR(totals.income)}
            />
            <Stat
              label={text("Sample yearly spending", "नमूना सालाना खर्च")}
              value={formatINR(totals.spending)}
            />
          </div>
          <Panel
            title={text("A year of everyday life · Sample", "रोज़मर्रा की ज़िंदगी का साल · नमूना")}
            description={text(
              "These generated rows belong only to practice. They are not included in your real trends or reminder jobs.",
              "ये रिकॉर्ड सिर्फ अभ्यास के हैं। असली रुझान या रिमाइंडर में नहीं जुड़ते।",
            )}
          >
            <div className="overflow-x-auto">
              <table className="finance-table">
                <thead>
                  <tr>
                    <th>{text("Date", "तारीख")}</th>
                    <th>{text("Category", "श्रेणी")}</th>
                    <th>{text("Type", "प्रकार")}</th>
                    <th>{text("Amount", "राशि")}</th>
                  </tr>
                </thead>
                <tbody>
                  {practicePage(q.data, page).map((r) => (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap">{r.date}</td>
                      <td>{r.category}</td>
                      <td>
                        <span className="finance-badge">{r.kind}</span>
                      </td>
                      <td className="whitespace-nowrap">{formatINR(r.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="outline"
                disabled={page <= 0}
                onClick={() => void navigate({ search: { page: page - 1 } })}
              >
                {text("Previous", "पिछला")}
              </Button>
              <span className="text-xs">
                {page + 1} / {pages} · {text("50 per page", "50 प्रति पेज")}
              </span>
              <Button
                variant="outline"
                disabled={page + 1 >= pages}
                onClick={() => void navigate({ search: { page: page + 1 } })}
              >
                {text("Next", "अगला")}
              </Button>
            </div>
          </Panel>
          <DemoPanels section="goals" />
          <DemoPanels section="bills" />
          <DemoPanels section="investments" />
        </>
      )}
    </div>
  );
}
