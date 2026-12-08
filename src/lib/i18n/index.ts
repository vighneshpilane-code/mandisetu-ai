import type { SupportedLanguage } from '@/types';

export interface TranslationBundle {
  brand: string;
  tagline: string;
  nav: {
    overview: string;
    prices: string;
    marketplace: string;
    cropGuide: string;
    calculator: string;
    advisor: string;
    advisory: string;
    pools: string;
    buyers: string;
    orders: string;
    finance: string;
    dairy: string;
    admin: string;
    profile: string;
    logout: string;
    login: string;
  };
  dairyMode: {
    active: string;
    inactive: string;
    banner: string;
  };
  simpleMode: {
    title: string;
    subtitle: string;
    checkPrice: string;
    checkPriceDesc: string;
    whereToSell: string;
    whereToSellDesc: string;
    joinGroup: string;
    joinGroupDesc: string;
    myOrders: string;
    myOrdersDesc: string;
    financeDesc: string;
    dairyDesc: string;
    switchToSimple: string;
    switchToAdvanced: string;
  };
  badges: {
    verifiedData: string;
    aiEstimate: string;
    disclaimer: string;
    demoBanner: string;
    staleWarning: string;
    outlierWarning: string;
  };
  voice: {
    speakHint: string;
    listening: string;
    readAloud: string;
    stopReading: string;
    unsupported: string;
  };
  hero: {
    ctaPrimary: string;
    ctaSecondary: string;
    badge: string;
  };
  calculator: {
    title: string;
    formulaLabel: string;
    bestNet: string;
    grossRevenue: string;
    totalCosts: string;
    netRealization: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationBundle> = {
  en: {
    brand: 'MANDISETU',
    tagline: 'Bridging Farmers to Better Markets.',
    nav: {
      overview: 'Dashboard',
      prices: 'Mandi Prices',
      marketplace: 'Crop Marketplace',
      cropGuide: 'Crop Guide & QR',
      calculator: 'Net Calculator',
      advisor: 'Gemini AI Advisor',
      advisory: 'Weather & Schemes',
      pools: 'Collective Pools',
      buyers: 'Verified Buyers',
      orders: 'Orders & Tracking',
      finance: 'Year Finance',
      dairy: 'Dairy Mode',
      admin: 'Admin Analytics',
      profile: 'Profile & Settings',
      logout: 'Sign Out',
      login: 'Sign in with Google',
    },
    dairyMode: {
      active: 'Dairy Mode: ON',
      inactive: 'Dairy Mode: OFF',
      banner:
        'Dairy Mode Active — Tracking cattle milk Fat/SNF, fodder rations & annual dairy profit',
    },
    simpleMode: {
      title: 'Simple Farmer Mode',
      subtitle: 'Tap any big button or use your voice to ask in your language.',
      checkPrice: 'Check Price',
      checkPriceDesc: 'See today’s verified mandi rates near you',
      whereToSell: 'Where to Sell',
      whereToSellDesc: 'AI advice & net profit after transport',
      joinGroup: 'Join Group',
      joinGroupDesc: 'Sell together in an FPO pool for better price',
      myOrders: 'My Orders',
      myOrdersDesc: 'Track offers, pickup & bank payment',
      financeDesc: 'Track annual crop + dairy income, costs & profit (Apr–Mar)',
      dairyDesc: 'Calculate Fat/SNF milk payout, herd yield & fodder ration',
      switchToSimple: 'Simple Mode',
      switchToAdvanced: 'Advanced Mode',
    },
    badges: {
      verifiedData: 'Verified Market Data',
      aiEstimate: 'AI Suggestion / Estimate',
      disclaimer: 'Estimate only. Not guaranteed.',
      demoBanner: 'Demo Data Mode active — showing Agmarknet-schema sample mandi feeds.',
      staleWarning: 'Stale (>3 days old)',
      outlierWarning: 'Outlier check',
    },
    voice: {
      speakHint: 'Tap mic & speak your crop question',
      listening: 'Listening… speak now',
      readAloud: 'Read Aloud',
      stopReading: 'Stop Audio',
      unsupported: 'Voice input unavailable in this browser; type your question.',
    },
    hero: {
      ctaPrimary: 'Continue with Google',
      ctaSecondary: 'Explore Live Mandi Rates',
      badge: 'PS2 • Transparent Markets & Collective Selling',
    },
    calculator: {
      title: 'Net Realization Estimator',
      formulaLabel:
        'Formula: net = (price × quantity) − transport − loading/unloading − commission − mandi fee − other costs',
      bestNet: 'Best Net Realization',
      grossRevenue: 'Gross Revenue',
      totalCosts: 'Total Costs',
      netRealization: 'Net in Hand',
    },
  },
  hi: {
    brand: 'मंडीसेतु (MANDISETU)',
    tagline: 'किसानों को बेहतर बाजारों से जोड़ने का सेतु।',
    nav: {
      overview: 'डैशबोर्ड',
      prices: 'मंडी भाव',
      marketplace: 'फसल बाज़ार',
      cropGuide: 'फसल गाइड और QR',
      calculator: 'शुद्ध लाभ कैलकुलेटर',
      advisor: 'जेमिनी AI सलाहकार',
      advisory: 'मौसम और योजनाएं',
      pools: 'सामूहिक पूल (FPO)',
      buyers: 'सत्यापित खरीदार',
      orders: 'ऑर्डर ट्रैकिंग',
      finance: 'वार्षिक वित्त (साल)',
      dairy: 'डेयरी मोड',
      admin: 'एडमिन विश्लेषण',
      profile: 'प्रोफ़ाइल और सेटिंग्स',
      logout: 'लॉग आउट',
      login: 'Google से लॉगिन',
    },
    dairyMode: {
      active: 'डेयरी मोड: चालू',
      inactive: 'डेयरी मोड: बंद',
      banner: 'डेयरी मोड सक्रिय — दूध Fat/SNF दर, पशु चारा राशन और वार्षिक डेयरी आय ट्रैकिंग',
    },
    simpleMode: {
      title: 'सरल किसान मोड',
      subtitle: 'किसी भी बड़े बटन को दबाएं या अपनी भाषा में बोलकर पूछें।',
      checkPrice: 'भाव देखें',
      checkPriceDesc: 'अपने पास की मंडियों के आज के सत्यापित भाव देखें',
      whereToSell: 'कहाँ बेचें',
      whereToSellDesc: 'किराया घटाकर सबसे ज्यादा शुद्ध लाभ और AI सलाह',
      joinGroup: 'समूह से जुड़ें',
      joinGroupDesc: 'बेहतर दाम के लिए FPO समूह में साथ बेचें',
      myOrders: 'मेरे ऑर्डर',
      myOrdersDesc: 'ऑर्डर, पिकअप और बैंक भुगतान ट्रैक करें',
      financeDesc: 'पूरे साल (अप्रैल–मार्च) की खेती और डेयरी आय-खर्च का हिसाब रखें',
      dairyDesc: 'दूध Fat/SNF दर, पशु उत्पादन और चारा राशन की गणना करें',
      switchToSimple: 'सरल मोड',
      switchToAdvanced: 'एडवांस मोड',
    },
    badges: {
      verifiedData: 'सत्यापित मंडी डेटा',
      aiEstimate: 'AI सुझाव / अनुमान',
      disclaimer: 'केवल अनुमान। गारंटी नहीं। (Estimate only. Not guaranteed.)',
      demoBanner: 'डेमो डेटा मोड सक्रिय — Agmarknet प्रारूप के नमूना मंडी भाव दिखाए जा रहे हैं।',
      staleWarning: 'पुराना डेटा (>3 दिन)',
      outlierWarning: 'असामान्य भाव जांच',
    },
    voice: {
      speakHint: 'माइक दबाएं और फसल के बारे में पूछें',
      listening: 'सुन रहे हैं… अभी बोलें',
      readAloud: 'सुनें (Read Aloud)',
      stopReading: 'आवाज़ रोकें',
      unsupported: 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है; कृपया लिखें।',
    },
    hero: {
      ctaPrimary: 'Google से शुरू करें',
      ctaSecondary: 'मंडी भाव देखें',
      badge: 'PS2 • पारदर्शी बाजार और सामूहिक बिक्री',
    },
    calculator: {
      title: 'शुद्ध प्राप्ति कैलकुलेटर (Net Realization)',
      formulaLabel: 'सूत्र: शुद्ध आय = (भाव × मात्रा) − परिवहन − हमाली − आढ़त − मंडी शुल्क − अन्य खर्च',
      bestNet: 'सर्वश्रेष्ठ शुद्ध आय',
      grossRevenue: 'कुल बिक्री मूल्य',
      totalCosts: 'कुल खर्च',
      netRealization: 'हाथ में शुद्ध लाभ',
    },
  },
  mr: {
    brand: 'मंडीसेतू (MANDISETU)',
    tagline: 'शेतकऱ्यांना उत्तम बाजारपेठांशी जोडणारा सेतू.',
    nav: {
      overview: 'डॅशबोर्ड',
      prices: 'बाजार भाव',
      marketplace: 'पीक बाजारपेठ',
      cropGuide: 'पीक मार्गदर्शक व QR',
      calculator: 'निव्वळ नफा कॅल्क्युलेटर',
      advisor: 'जेमिनी AI सल्लागार',
      advisory: 'हवामान आणि योजना',
      pools: 'सामूहिक गट (FPO)',
      buyers: 'प्रमाणित खरेदीदार',
      orders: 'ऑर्डर ट्रॅकिंग',
      finance: 'वार्षिक वित्त (वर्ष)',
      dairy: 'डेअरी मोड',
      admin: 'प्रशासक विश्लेषण',
      profile: 'प्रोफाइल आणि सेटिंग्ज',
      logout: 'लॉग आउट',
      login: 'Google ने लॉगिन',
    },
    dairyMode: {
      active: 'डेअरी मोड: सुरू',
      inactive: 'डेअरी मोड: बंद',
      banner: 'डेअरी मोड सुरू — दूध Fat/SNF दर, पशुखाद्य प्रमाण आणि वार्षिक डेअरी नफा ट्रॅकिंग',
    },
    simpleMode: {
      title: 'सोपा शेतकरी मोड',
      subtitle: 'कोणत्याही मोठ्या बटणावर टॅप करा किंवा तुमच्या भाषेत बोलून विचारा.',
      checkPrice: 'भाव तपासा',
      checkPriceDesc: 'जवळच्या बाजार समित्यांचे आजचे प्रमाणित दर पहा',
      whereToSell: 'कुठे विकावे',
      whereToSellDesc: 'वाहतूक खर्च वजा करून निव्वळ नफा आणि AI सल्ला',
      joinGroup: 'गटात सामील व्हा',
      joinGroupDesc: 'चांगल्या दरासाठी FPO गटासोबत एकत्र विक्री करा',
      myOrders: 'माझ्या ऑर्डर',
      myOrdersDesc: 'ऑर्डर, पिकअप आणि बँक पेमेंट स्थिती पहा',
      financeDesc: 'संपूर्ण वर्षाचे (एप्रिल–मार्च) पीक व डेअरी उत्पन्न, खर्च आणि निव्वळ नफा पहा',
      dairyDesc: 'दूध Fat/SNF दर, जनावरांचे उत्पादन आणि चारा प्रमाण मोजा',
      switchToSimple: 'सोपा मोड',
      switchToAdvanced: 'प्रगत मोड',
    },
    badges: {
      verifiedData: 'प्रमाणित बाजार डेटा',
      aiEstimate: 'AI सूचना / अंदाज',
      disclaimer: 'फक्त अंदाज. हमी नाही. (Estimate only. Not guaranteed.)',
      demoBanner: 'डेमो डेटा मोड सुरू आहे — Agmarknet नमुना बाजारभाव दाखवले जात आहेत.',
      staleWarning: 'जुना डेटा (>3 दिवस)',
      outlierWarning: 'असामान्य दर तपासणी',
    },
    voice: {
      speakHint: 'माईक दाबा आणि पिकाबद्दल प्रश्न विचारा',
      listening: 'ऐकत आहे… आता बोला',
      readAloud: 'ऐका (Read Aloud)',
      stopReading: 'आवाज थांबवा',
      unsupported: 'या ब्राउझरमध्ये व्हॉइस इनपुट उपलब्ध नाही; कृपया टाइप करा.',
    },
    hero: {
      ctaPrimary: 'Google ने सुरू करा',
      ctaSecondary: 'बाजार भाव पहा',
      badge: 'PS2 • पारदर्शक बाजार आणि सामूहिक विक्री',
    },
    calculator: {
      title: 'निव्वळ नफा अंदाजक (Net Realization)',
      formulaLabel: 'सूत्र: निव्वळ नफा = (दर × प्रमाण) − वाहतूक − हमाली − कमिशन − बाजार शुल्क − इतर खर्च',
      bestNet: 'सर्वोत्तम निव्वळ नफा',
      grossRevenue: 'एकूण विक्री रक्कम',
      totalCosts: 'एकूण खर्च',
      netRealization: 'हातात येणारा निव्वळ नफा',
    },
  },
};

export function getTranslations(lang: SupportedLanguage): TranslationBundle {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.en;
}
