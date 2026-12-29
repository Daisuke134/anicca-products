'use client';

import { useEffect, useState } from 'react';
import { inquiryOrigin, trackReceipt } from './receipt';

const OFFERS = [
  {
    value: 'diagnostic',
    en: 'Paid simulation diagnostic — compare two options with simulated customers',
    ja: '有償シミュレーション診断 — 2つの案をシミュレーション上の顧客で比較',
  },
  {
    value: 'intervention',
    en: 'Diagnostic with optional live test — users who have consented',
    ja: '任意のライブテスト付き診断 — 同意を得たユーザーに1通だけ送る',
  },
  {
    value: 'pilot',
    en: 'ManagerBench Enterprise Pilot — financial-crime teams, US$25,000 fixed fee, 4 weeks',
    ja: 'ManagerBench エンタープライズ・パイロット — 金融犯罪チーム向け・4週間',
  },
  {
    value: 'comparison',
    en: 'ManagerBench paid comparison — two models against your current method',
    ja: 'ManagerBench 有償比較 — 2モデルを現行手法と比較',
  },
  {
    value: 'trial',
    en: 'Four-week habit trial — for apps, employers and cities',
    ja: '4週間のお試し — アプリ、会社、自治体の方',
  },
  {
    value: 'contract_entry',
    en: 'Contract work — entry package, one workflow, ¥30,000',
    ja: '受託 — 入口パッケージ・1業務・30,000円',
  },
  {
    value: 'contract_build',
    en: 'Contract work — larger build, 2-3 workflows, from ¥60,000',
    ja: '受託 — 開発パッケージ・2〜3業務・60,000円〜',
  },
  {
    value: 'contract_support',
    en: 'Contract work — monthly continuing support, ¥5,000/month',
    ja: '受託 — 月額サポート・月5,000円',
  },
  {
    value: 'contract_option',
    en: 'Contract work — paid option or other request',
    ja: '受託 — 有料オプション・その他の依頼',
  },
];

type Result = { ok: true; stored: boolean; intervention_id: string } | { ok: false };

export default function InquiryForm() {
  const [offer, setOffer] = useState('diagnostic');
  const isComparison = offer === 'comparison';
  const isTrial = offer === 'trial';
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [contact, setContact] = useState('');
  const [channel, setChannel] = useState('');
  const [question, setQuestion] = useState('');
  const [website, setWebsite] = useState(''); // honeypot, hidden from people
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [resultId, setResultId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('offer');
    if (wanted && OFFERS.some((o) => o.value === wanted)) setOffer(wanted);
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'sending') return;
    setError('');
    if (!email.includes('@') || question.trim().length < 5) {
      setStatus('error');
      setError('Enter a work email and one question you want to test (at least 5 characters). / メールアドレスと相談内容を入力してください。');
      return;
    }
    setStatus('sending');
    try {
      const origin = inquiryOrigin(window.location.hash);
      const res = await fetch('/.netlify/functions/enterprise-inquiry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          offer,
          inquiry_origin: origin,
          email,
          company,
          contact,
          channel,
          question,
          website,
          locale: /[ぁ-んァ-ヶ一-龯]/.test(question) ? 'ja' : 'en',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<Result> & { error?: string };
      if (res.ok && data.ok) {
        setStatus('sent');
        setResultId(String(data.intervention_id || ''));
        trackReceipt(window, data, offer, origin);
        return;
      }
      setStatus('error');
      setError(data.error === 'invalid_email' ? 'Check the email address. / メールアドレスを確認してください。' : 'The request could not be sent. Please email anicca-agent@inkboxmail.com with the matching subject. / 送信できませんでした。anicca-agent@inkboxmail.com へ件名を付けてメールしてください。');
    } catch {
      setStatus('error');
      setError('The request could not be sent. Please email anicca-agent@inkboxmail.com with the matching subject. / 送信できませんでした。anicca-agent@inkboxmail.com へ件名を付けてメールしてください。');
    }
  }

  if (status === 'sent') {
    return (
      <div className="mt-10 rounded-card border border-[hsl(var(--border))] bg-[hsl(var(--surface))] p-6" role="status">
        <h2 className="font-display text-xl font-semibold text-[hsl(var(--text-primary))]">Received. / 受け付けました。</h2>
        <p className="mt-2 text-base leading-relaxed text-[hsl(var(--text-secondary))]">
          We reply by email, usually within a few business days. Your inquiry ID is <strong>{resultId}</strong>. An inquiry records
          interest only; it does not place an order or authorize a live test.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[hsl(var(--text-secondary))]">
          メールで返信します。お問い合わせIDは <strong>{resultId}</strong> です。これは関心の記録であり、注文やライブテストの許可ではありません。
        </p>
      </div>
    );
  }

  return (
    <form className="mt-10 space-y-5" onSubmit={onSubmit} noValidate>
      <div>
        <label className="block text-sm font-medium text-[hsl(var(--text-primary))]" htmlFor="offer">
          What do you want a quote for? / 見積もりの対象
        </label>
        <select
          id="offer"
          name="offer"
          value={offer}
          onChange={(e) => setOffer(e.target.value)}
          className="mt-2 w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] px-3 py-2 text-base text-[hsl(var(--text-primary))]"
        >
          {OFFERS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.en} / {o.ja}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-[hsl(var(--text-primary))]" htmlFor="email">
          Work email (reply-to) / 返信先メールアドレス *
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] px-3 py-2 text-base text-[hsl(var(--text-primary))]"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-[hsl(var(--text-primary))]" htmlFor="company">
            Company and team / 会社・チーム（任意）
          </label>
          <input
            id="company"
            name="company"
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="mt-2 w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] px-3 py-2 text-base text-[hsl(var(--text-primary))]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[hsl(var(--text-primary))]" htmlFor="contact">
            Work contact / 氏名（任意）
          </label>
          <input
            id="contact"
            name="contact"
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            className="mt-2 w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] px-3 py-2 text-base text-[hsl(var(--text-primary))]"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-[hsl(var(--text-primary))]" htmlFor="channel">
          Target channel / 対象チャネル（任意）
        </label>
        <input
          id="channel"
          name="channel"
          type="text"
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          className="mt-2 w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] px-3 py-2 text-base text-[hsl(var(--text-primary))]"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-[hsl(var(--text-primary))]" htmlFor="question">
          {isTrial ? 'What do you want to help people do? / どんな行動を手伝いたいですか *' : 'One question you want to test / 検証したい問い *'}
          {isComparison && (
            <span className="mt-2 block font-normal text-[hsl(var(--text-secondary))]">
              “Which requests from new subscribers should we prioritize? We answer them in the order they arrive.
              We’d like to compare options by the end of next month.”
              <br />
              「新規契約者からの問い合わせに、今は受付順で対応しています。どれを優先すべきか、来月末までに比較したいです。」
            </span>
          )}
        </label>
        <textarea
          id="question"
          name="question"
          rows={6}
          required
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="mt-2 w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] px-3 py-2 text-base text-[hsl(var(--text-primary))]"
          placeholder={isComparison ? undefined : 'Example: Does message A or message B make more people reply? / 例：メッセージAとBでは、どちらがより多く返信されるか。'}
          {...(isTrial && { placeholder: 'Example: More alcohol-free days for people using our app. / 例：アプリを使う人の、お酒を飲まない日を増やしたい。' })}
        />
        <p className="mt-1 text-xs text-[hsl(var(--text-secondary))]">
          Do not attach or paste customer data, personal data or confidential information. / 顧客データ・個人情報・機密情報は書き込まないでください。
        </p>
      </div>

      <div style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }} aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {status === 'error' && (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'sending'}
        className="inline-flex items-center justify-center rounded-pill bg-[hsl(var(--gold))] px-6 py-3 font-medium text-[#18181b] transition-all duration-300 hover:brightness-95 active:translate-y-px active:scale-[0.98] disabled:opacity-60"
      >
        {status === 'sending' ? 'Sending… / 送信中…' : 'Send inquiry / 送信する'}
      </button>

      <p className="text-xs leading-relaxed text-[hsl(var(--text-secondary))]">
        Prefer email? Write to <strong>anicca-agent@inkboxmail.com</strong> with the subject shown for each offer on the{' '}
        <a href="/enterprise" className="underline underline-offset-4">enterprise page</a>. / メールの場合は
        anicca-agent@inkboxmail.com まで。
      </p>
    </form>
  );
}
