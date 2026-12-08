import type { AIRecommendation, MarketPrice, SupportedLanguage } from '@/types';
import { MANDATORY_DISCLAIMER, PROMPT_VERSION } from '@/lib/ai/prompts/v1';

interface LocalizedTemplates {
  rec: (market: string, commodity: string, price: number, qty: number, spread: number) => string;
  timingFresh: (date: string) => string;
  timingStale: (date: string, ageDays: number) => string;
  reasonTop: (market: string, price: number, min: number, max: number) => string;
  reasonCompare: (
    secondMarket: string,
    secondPrice: number,
    diff: number,
    grossDiff: number,
  ) => string;
  assumption1: (grade: string) => string;
  assumption2: string;
  risk1: string;
  riskStale: string;
}

const TEMPLATES: Record<SupportedLanguage, LocalizedTemplates> = {
  en: {
    rec: (market, commodity, price, qty, spread) =>
      `Best verified option for ${qty} Quintals of ${commodity} is ${market} (modal ₹${price}/Quintal)${spread > 0 ? `, which is ₹${spread}/Quintal above the next market` : ''}. Compare net realization after transport before dispatching.`,
    timingFresh: (date) =>
      `Latest verified quote is from ${date}. Check morning arrivals before loading.`,
    timingStale: (date, ageDays) =>
      `Note: Latest quote is ${ageDays} days old (${date}). Call the mandi trader or FPO before transport.`,
    reasonTop: (market, price, min, max) =>
      `${market} leads with modal ₹${price}/Quintal (range ₹${min}–₹${max}/Quintal).`,
    reasonCompare: (secondMarket, secondPrice, diff, grossDiff) =>
      `${secondMarket} is at ₹${secondPrice}/Quintal; the ₹${diff}/Q spread equals ~₹${grossDiff.toLocaleString('en-IN')} gross difference.`,
    assumption1: (grade) => `Produce matches ${grade} grade and standard moisture limits.`,
    assumption2: 'Transport, loading, and mandi commission match standard regional rates.',
    risk1: 'Daily auction modal prices vary with arrival volume and buyer demand.',
    riskStale: 'Some market quotes are older than 3 days; live rate at gate may differ.',
  },
  hi: {
    rec: (market, commodity, price, qty, spread) =>
      `${qty} क्विंटल ${commodity} के लिए ${market} (मॉडल भाव ₹${price}/क्विंटल) सबसे बेहतर सत्यापित विकल्प दिखता है${spread > 0 ? `, जो दूसरे बाजार से ₹${spread}/क्विंटल अधिक है` : ''}। माल भेजने से पहले किराया घटाकर शुद्ध लाभ जरूर जांचें।`,
    timingFresh: (date) => `ताजा सत्यापित भाव ${date} का है। लोडिंग से पहले सुबह की आवक जांचें।`,
    timingStale: (date, ageDays) =>
      `ध्यान दें: यह भाव ${ageDays} दिन पुराना (${date}) है। भेजने से पहले मंडी या FPO से पुष्टि करें।`,
    reasonTop: (market, price, min, max) =>
      `${market} में मॉडल भाव ₹${price}/क्विंटल है (न्यूनतम ₹${min} - अधिकतम ₹${max})।`,
    reasonCompare: (secondMarket, secondPrice, diff, grossDiff) =>
      `${secondMarket} में भाव ₹${secondPrice}/क्विंटल है; ₹${diff}/क्विंटल अंतर से कुल ~₹${grossDiff.toLocaleString('en-IN')} का फर्क पड़ता है।`,
    assumption1: (grade) => `फसल ${grade} ग्रेड और मानक नमी सीमा के अनुरूप है।`,
    assumption2: 'परिवहन, हमाली और मंडी शुल्क सामान्य क्षेत्रीय दरों के अनुसार हैं।',
    risk1: 'दैनिक नीलामी भाव मंडी आवक और खरीदार की मांग के अनुसार बदलते रहते हैं।',
    riskStale: 'कुछ मंडियों के भाव 3 दिन से पुराने हैं; गेट पर ताजा भाव अलग हो सकता है।',
  },
  mr: {
    rec: (market, commodity, price, qty, spread) =>
      `${qty} क्विंटल ${commodity} साठी ${market} (सरासरी दर ₹${price}/क्विंटल) हा सर्वोत्तम प्रमाणित पर्याय दिसतो${spread > 0 ? `, जो पुढील बाजारापेक्षा ₹${spread}/क्विंटल जास्त आहे` : ''}. माल पाठवण्यापूर्वी वाहतूक खर्च वजा करून निव्वळ नफा तपासा.`,
    timingFresh: (date) => `ताजा प्रमाणित दर ${date} चा आहे. माल भरण्यापूर्वी सकाळची आवक तपासा.`,
    timingStale: (date, ageDays) =>
      `लक्ष द्या: हा दर ${ageDays} दिवस जुना (${date}) आहे. वाहतुकीपूर्वी बाजार समिती किंवा FPO शी खात्री करा.`,
    reasonTop: (market, price, min, max) =>
      `${market} मध्ये सरासरी दर ₹${price}/क्विंटल आहे (किमान ₹${min} - कमाल ₹${max}).`,
    reasonCompare: (secondMarket, secondPrice, diff, grossDiff) =>
      `${secondMarket} मध्ये दर ₹${secondPrice}/क्विंटल आहे; ₹${diff}/क्विंटल फरकामुळे एकूण ~₹${grossDiff.toLocaleString('en-IN')} फरक पडतो.`,
    assumption1: (grade) => `माल ${grade} प्रतवारी आणि मानक आर्द्रता मर्यादेनुसार आहे.`,
    assumption2: 'वाहतूक, हमाली आणि बाजार शुल्क नेहमीच्या प्रादेशिक दरांप्रमाणे आहेत.',
    risk1: 'दैनिक लिलाव दर आवक आणि खरेदीदारांच्या मागणीनुसार बदलू शकतात.',
    riskStale: 'काही बाजारभाव 3 दिवसांपेक्षा जुने आहेत; प्रत्यक्ष दर वेगळा असू शकतो.',
  },
};

export function buildRuleBasedRecommendation(input: {
  commodity: string;
  quantityQuintals: number;
  language: SupportedLanguage;
  prices: MarketPrice[];
}): AIRecommendation {
  const t = TEMPLATES[input.language];
  const sorted = [...input.prices].sort((a, b) => {
    const scoreA = a.modalPrice - (a.distanceKm ?? 40) * 1.5 - (a.qualityFlags.isStale ? 250 : 0);
    const scoreB = b.modalPrice - (b.distanceKm ?? 40) * 1.5 - (b.qualityFlags.isStale ? 250 : 0);
    return scoreB - scoreA;
  });

  const top = sorted[0];
  if (!top) {
    return {
      recommendation:
        input.language === 'hi'
          ? `${input.commodity} के लिए पर्याप्त सत्यापित मंडी डेटा उपलब्ध नहीं है।`
          : input.language === 'mr'
            ? `${input.commodity} साठी पुरेसा प्रमाणित बाजार डेटा उपलब्ध नाही.`
            : `Not enough verified mandi data is currently available for ${input.commodity}.`,
      bestMarket: 'No Verified Mandi Found',
      timingAdvice: 'Check local APMC notice board before dispatching.',
      reasoning: ['No matching verified market records were returned for this filter.'],
      assumptions: ['Standard grade produce.'],
      risks: ['Missing recent arrival quotes increases price uncertainty.'],
      confidence: 'Low',
      dataPointsUsed: [
        {
          market: 'N/A',
          commodity: input.commodity,
          modalPrice: 0,
          arrivalDate: new Date().toISOString().slice(0, 10),
          source: 'None',
        },
      ],
      disclaimer: MANDATORY_DISCLAIMER,
      modelUsed: 'rule-based-fallback',
      promptVersion: PROMPT_VERSION,
      isFallback: true,
    };
  }

  const second = sorted[1];
  const spread = second ? Math.max(0, top.modalPrice - second.modalPrice) : 0;
  const grossDiff = Math.round(spread * input.quantityQuintals);

  const anyStale = sorted.some((p) => p.qualityFlags.isStale);
  const confidence: 'Low' | 'Medium' | 'High' = top.qualityFlags.isStale
    ? 'Low'
    : sorted.length >= 2 && !top.qualityFlags.isOutlier
      ? 'High'
      : 'Medium';

  const reasoning = [t.reasonTop(top.market, top.modalPrice, top.minPrice, top.maxPrice)];
  if (second) {
    reasoning.push(t.reasonCompare(second.market, second.modalPrice, spread, grossDiff));
  }

  const risks = [t.risk1];
  if (anyStale || top.qualityFlags.isStale) {
    risks.push(t.riskStale);
  }

  return {
    recommendation: t.rec(
      top.market,
      top.commodity,
      top.modalPrice,
      input.quantityQuintals,
      spread,
    ),
    bestMarket: top.market,
    timingAdvice: top.qualityFlags.isStale
      ? t.timingStale(top.arrivalDate, top.qualityFlags.ageDays)
      : t.timingFresh(top.arrivalDate),
    reasoning,
    assumptions: [t.assumption1(top.grade), t.assumption2],
    risks,
    confidence,
    dataPointsUsed: sorted.slice(0, 3).map((p) => ({
      market: p.market,
      commodity: p.commodity,
      modalPrice: p.modalPrice,
      arrivalDate: p.arrivalDate,
      source: p.source,
    })),
    disclaimer: MANDATORY_DISCLAIMER,
    modelUsed: 'rule-based-fallback',
    promptVersion: PROMPT_VERSION,
    isFallback: true,
  };
}
