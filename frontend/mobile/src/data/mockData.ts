import type {
  Country,
  CreditPack,
  Lawyer,
  PaymentMethod,
  VerificationDocReq,
} from '@/types';

// Real backend will deliver the supported-country list. We currently model
// Cameroon only — this stays the single source of truth in the mock layer.
const cmPaymentMethods: PaymentMethod[] = [
  { id: 'mtn', kind: 'mtn-momo', label: 'MTN Mobile Money', iconBg: '#FFCC00', iconLetter: 'M' },
  { id: 'om', kind: 'orange-money', label: 'Orange Money', iconBg: '#FF6600', iconLetter: 'O' },
  { id: 'card', kind: 'card', label: 'Card (Visa / Mastercard)', iconBg: '#1A1F71', iconLetter: '🗸' },
  { id: 'voucher', kind: 'cash-voucher', label: 'Cash voucher', iconBg: '#2C7A3F', iconLetter: '₣' },
];

export const COUNTRIES: Country[] = [
  {
    code: 'CM',
    backendId: 1,
    name: 'Cameroon',
    dialCode: '+237',
    flag: '🇨🇲',
    defaultLanguage: 'en',
    paymentMethods: cmPaymentMethods,
    currency: 'XAF',
    currencySymbol: 'F',
  },
];

export const CREDIT_PACKS: CreditPack[] = [
  { id: 'starter', label: 'Starter', credits: 20, priceXaf: 1000 },
  { id: 'curious', label: 'Curious', credits: 60, bonusCredits: 5, priceXaf: 2500, popular: true },
  { id: 'serious', label: 'Serious', credits: 150, bonusCredits: 25, priceXaf: 5000 },
  { id: 'pro', label: 'Pro', credits: 400, bonusCredits: 100, priceXaf: 12000, bestValue: true },
];

export const VERIFICATION_DOCS: VerificationDocReq[] = [
  {
    id: 'bar-cert',
    label: 'Bar admission certificate',
    description: 'Photo or scan of your certificate of admission to the Cameroon Bar.',
    required: true,
  },
  {
    id: 'national-id',
    label: 'National ID (front & back)',
    description: 'A clear scan or photo of both sides of your CNI.',
    required: true,
  },
  {
    id: 'practicing-cert',
    label: 'Current practicing certificate',
    description: 'Most recent annual practicing certificate.',
    required: true,
  },
  {
    id: 'office-proof',
    label: 'Proof of office address',
    description: 'Optional. Lease, utility bill, or signage photo. Speeds up verification.',
    required: false,
  },
];

export const PRACTICE_AREAS = [
  'Family law',
  'Criminal defense',
  'Labor & employment',
  'Real estate & tenancy',
  'Commercial & contracts',
  'Tax',
  'Immigration',
  'Human rights',
  'Cybercrime',
  'Intellectual property',
];

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

export const MOCK_LAWYERS: Lawyer[] = [
  {
    id: 'l1',
    fullName: 'Me. Florence Njie',
    initials: initials('Florence Njie'),
    yearsExp: 12,
    barId: 'CM/BAR/2013/0421',
    bio: 'Specialist in family and tenancy disputes. Calm, structured, and thorough — most of my clients come back for a second matter.',
    practiceAreas: ['Family law', 'Real estate & tenancy', 'Human rights'],
    languages: ['English', 'French'],
    rating: 4.9,
    ratingCount: 142,
    pricingHourlyXaf: 30000,
    pricingConsultXaf: 10000,
    city: 'Buea',
    verified: true,
    responseTimeMins: 22,
    casesHandled: 86,
  },
  {
    id: 'l2',
    fullName: 'Me. Samuel Atanga',
    initials: initials('Samuel Atanga'),
    yearsExp: 18,
    barId: 'CM/BAR/2007/1188',
    bio: 'Criminal defense and police-checkpoint matters. I work fast in the first 48 hours when it matters most.',
    practiceAreas: ['Criminal defense', 'Human rights'],
    languages: ['English', 'French'],
    rating: 4.8,
    ratingCount: 218,
    pricingHourlyXaf: 45000,
    pricingConsultXaf: 15000,
    city: 'Douala',
    verified: true,
    responseTimeMins: 12,
    casesHandled: 173,
  },
  {
    id: 'l3',
    fullName: 'Me. Aïcha Mbarga',
    initials: initials('Aïcha Mbarga'),
    yearsExp: 7,
    barId: 'CM/BAR/2018/0732',
    bio: 'Labor disputes, unpaid wages, wrongful termination. I represent employees, never employers.',
    practiceAreas: ['Labor & employment'],
    languages: ['French', 'English'],
    rating: 4.95,
    ratingCount: 64,
    pricingHourlyXaf: 25000,
    pricingConsultXaf: 7500,
    city: 'Yaoundé',
    verified: true,
    responseTimeMins: 35,
    casesHandled: 41,
  },
  {
    id: 'l4',
    fullName: 'Me. Eric Tchoumi',
    initials: initials('Eric Tchoumi'),
    yearsExp: 15,
    barId: 'CM/BAR/2010/0890',
    bio: 'Commercial contracts and business setup. Ex-corporate counsel, now boutique practice.',
    practiceAreas: ['Commercial & contracts', 'Tax', 'Intellectual property'],
    languages: ['French', 'English'],
    rating: 4.7,
    ratingCount: 91,
    pricingHourlyXaf: 60000,
    pricingConsultXaf: 20000,
    city: 'Douala',
    verified: true,
    responseTimeMins: 48,
    casesHandled: 122,
  },
];

export function getDefaultCountry(): Country {
  return COUNTRIES[0];
}

export function getPaymentMethodsForCountry(code: string): PaymentMethod[] {
  return COUNTRIES.find((c) => c.code === code)?.paymentMethods ?? [];
}
