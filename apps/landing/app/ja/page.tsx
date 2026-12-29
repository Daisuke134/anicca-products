import type { Metadata } from "next";
import ManagerHome from "@/components/site/ManagerHome";
import JsonLd from "@/components/JsonLd";

const DESCRIPTION =
  "アニッチャは仏教の会社です。創業者は成田大祐（Daisuke Narita）。2016年頃からOCDと執着に苦しみ、少なくとも10年の痛みが、執着を終わらせ苦しみを終わらせる技術づくりの原点になりました。シミュレーションにもとづく介入をめざすiPhoneアプリAnicca。";

export const metadata: Metadata = {
  title: "アニッチャ — つらい日のための仏教アプリ",
  description: DESCRIPTION,
  alternates: {
    canonical: "https://aniccaai.com/ja",
    languages: {
      en: "https://aniccaai.com/en",
      ja: "https://aniccaai.com/ja",
      "x-default": "https://aniccaai.com/en",
    },
  },
  openGraph: {
    title: "アニッチャ — つらい日のための仏教アプリ",
    description: DESCRIPTION,
    url: "https://aniccaai.com/ja",
    type: "website",
    locale: "ja_JP",
    alternateLocale: ["en_US"],
    siteName: "Anicca",
  },
  twitter: {
    card: "summary",
    title: "アニッチャ — つらい日のための仏教アプリ",
    description: DESCRIPTION,
  },
};

export default function Page() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Anicca",
          url: "https://aniccaai.com/ja",
          description: DESCRIPTION,
          inLanguage: "ja",
          publisher: {
            "@type": "Organization",
            name: "Anicca",
            url: "https://aniccaai.com",
            logo: "https://aniccaai.com/anicca-app-icon.png",
          },
        }}
      />
      <ManagerHome locale="ja" />
    </>
  );
}
