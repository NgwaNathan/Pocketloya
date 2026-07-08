import type { DocTemplate } from '@/types';

export const docTemplates: DocTemplate[] = [
  {
    id: 'rental-agreement',
    name: 'Rental Agreement',
    icon: 'home-outline',
    description: 'Residential lease contract between landlord and tenant under Cameroonian law.',
    category: 'Real Estate',
    creditsCost: 5,
    sections: [
      {
        id: 'parties',
        title: 'Parties',
        fields: [
          { id: 'landlordName', label: 'Landlord full name', type: 'text', required: true, placeholder: 'e.g. Jean-Pierre Atangana' },
          { id: 'landlordAddress', label: 'Landlord address', type: 'textarea', required: true, placeholder: 'Street, city, region' },
          { id: 'landlordPhone', label: 'Landlord phone', type: 'text', required: false, placeholder: '+237...' },
          { id: 'tenantName', label: 'Tenant full name', type: 'text', required: true, placeholder: 'e.g. Ngwa Fon Emmanuel' },
          { id: 'tenantAddress', label: 'Tenant current address', type: 'textarea', required: false, placeholder: 'Current address before move-in' },
          { id: 'tenantPhone', label: 'Tenant phone', type: 'text', required: false, placeholder: '+237...' },
          { id: 'tenantId', label: 'Tenant ID number', type: 'text', required: false, placeholder: 'National ID or passport number' },
        ],
      },
      {
        id: 'property',
        title: 'Property Description',
        fields: [
          { id: 'propertyAddress', label: 'Property address', type: 'textarea', required: true, placeholder: 'Full address of the property' },
          { id: 'propertyType', label: 'Property type', type: 'select', required: true, options: ['Apartment', 'House', 'Studio', 'Shop', 'Office', 'Room', 'Other'] },
          { id: 'rooms', label: 'Number of rooms', type: 'number', required: true, placeholder: 'e.g. 3' },
          { id: 'furnished', label: 'Furnished?', type: 'select', required: true, options: ['Unfurnished', 'Partially furnished', 'Fully furnished'] },
          { id: 'condition', label: 'Current condition', type: 'textarea', required: false, placeholder: 'Describe the state of the property' },
        ],
      },
      {
        id: 'duration',
        title: 'Lease Duration',
        fields: [
          { id: 'startDate', label: 'Start date', type: 'date', required: true },
          { id: 'endDate', label: 'End date', type: 'date', required: true },
          { id: 'renewalTerms', label: 'Renewal terms', type: 'select', required: true, options: ['Auto-renew', 'Fixed term (no renewal)', 'Renewable by mutual agreement'] },
        ],
      },
      {
        id: 'rent',
        title: 'Rent & Payment',
        fields: [
          { id: 'monthlyRent', label: 'Monthly rent', type: 'currency', required: true, suffix: 'XAF', placeholder: 'e.g. 75000' },
          { id: 'paymentMethod', label: 'Payment method', type: 'select', required: true, options: ['Cash', 'Bank transfer', 'Mobile Money (MTN MoMo)', 'Mobile Money (Orange Money)', 'Cheque'] },
          { id: 'dueDay', label: 'Due day of month', type: 'number', required: true, placeholder: 'e.g. 5' },
          { id: 'latePenalty', label: 'Late payment penalty', type: 'currency', required: false, suffix: 'XAF/day', placeholder: 'e.g. 1000' },
        ],
      },
      {
        id: 'deposit',
        title: 'Security Deposit',
        fields: [
          { id: 'depositAmount', label: 'Deposit amount', type: 'currency', required: true, suffix: 'XAF', placeholder: 'e.g. 150000' },
          { id: 'depositReturn', label: 'Return conditions', type: 'textarea', required: false, placeholder: 'When and how the deposit is returned' },
        ],
      },
      {
        id: 'obligations',
        title: 'Obligations',
        fields: [
          { id: 'landlordObligations', label: 'Landlord obligations', type: 'list', required: true, placeholder: 'e.g. Maintain plumbing and electrical systems' },
          { id: 'tenantObligations', label: 'Tenant obligations', type: 'list', required: true, placeholder: 'e.g. Pay rent on time' },
        ],
      },
      {
        id: 'termination',
        title: 'Termination Clauses',
        fields: [
          { id: 'noticePeriod', label: 'Notice period', type: 'select', required: true, options: ['1 month', '2 months', '3 months', '6 months'] },
          { id: 'earlyTermination', label: 'Early termination conditions', type: 'textarea', required: false, placeholder: 'Under what conditions can either party terminate early?' },
        ],
      },
      {
        id: 'special',
        title: 'Special Clauses',
        fields: [
          { id: 'specialClauses', label: 'Additional terms', type: 'list', required: false, placeholder: 'e.g. No pets allowed' },
        ],
      },
    ],
  },
  {
    id: 'employment-contract',
    name: 'Employment Contract',
    icon: 'briefcase-outline',
    description: 'Standard employment agreement compliant with the Cameroon Labor Code.',
    category: 'Employment',
    creditsCost: 5,
    sections: [
      {
        id: 'parties',
        title: 'Employer & Employee',
        fields: [
          { id: 'companyName', label: 'Company name', type: 'text', required: true, placeholder: 'e.g. SARL TechCam' },
          { id: 'companyAddress', label: 'Company address', type: 'textarea', required: true, placeholder: 'Registered office address' },
          { id: 'companyReg', label: 'Registration number', type: 'text', required: false, placeholder: 'RCCM or trade register number' },
          { id: 'employeeName', label: 'Employee full name', type: 'text', required: true, placeholder: 'Full legal name' },
          { id: 'employeeId', label: 'Employee ID number', type: 'text', required: false, placeholder: 'National ID or passport' },
          { id: 'employeeAddress', label: 'Employee address', type: 'textarea', required: false, placeholder: 'Current address' },
        ],
      },
      {
        id: 'position',
        title: 'Position & Duties',
        fields: [
          { id: 'jobTitle', label: 'Job title', type: 'text', required: true, placeholder: 'e.g. Marketing Manager' },
          { id: 'department', label: 'Department', type: 'text', required: false, placeholder: 'e.g. Sales & Marketing' },
          { id: 'duties', label: 'Key responsibilities', type: 'list', required: true, placeholder: 'e.g. Manage social media campaigns' },
          { id: 'reportsTo', label: 'Reports to', type: 'text', required: false, placeholder: 'e.g. Director of Operations' },
          { id: 'workLocation', label: 'Work location', type: 'text', required: true, placeholder: 'e.g. Douala, Cameroon' },
        ],
      },
      {
        id: 'duration',
        title: 'Contract Duration',
        fields: [
          { id: 'contractType', label: 'Contract type', type: 'select', required: true, options: ['Fixed-term (CDD)', 'Indefinite (CDI)'] },
          { id: 'startDate', label: 'Start date', type: 'date', required: true },
          { id: 'endDate', label: 'End date (if fixed-term)', type: 'date', required: false },
          { id: 'probationMonths', label: 'Probation period (months)', type: 'number', required: true, placeholder: 'e.g. 3' },
        ],
      },
      {
        id: 'compensation',
        title: 'Compensation & Benefits',
        fields: [
          { id: 'baseSalary', label: 'Monthly gross salary', type: 'currency', required: true, suffix: 'XAF', placeholder: 'e.g. 350000' },
          { id: 'paymentSchedule', label: 'Payment schedule', type: 'select', required: true, options: ['Monthly', 'Bi-monthly', 'Weekly'] },
          { id: 'bonuses', label: 'Bonuses & allowances', type: 'list', required: false, placeholder: 'e.g. Transport allowance: 25,000 XAF/month' },
        ],
      },
      {
        id: 'hours',
        title: 'Working Hours',
        fields: [
          { id: 'weeklyHours', label: 'Weekly hours', type: 'number', required: true, placeholder: 'e.g. 40' },
          { id: 'workDays', label: 'Working days', type: 'select', required: true, options: ['Monday to Friday', 'Monday to Saturday', 'Shift-based'] },
          { id: 'overtimeRate', label: 'Overtime rate', type: 'select', required: false, options: ['125% of hourly rate', '150% of hourly rate', 'No overtime', 'As per Labor Code'] },
        ],
      },
      {
        id: 'leave',
        title: 'Leave & Holidays',
        fields: [
          { id: 'annualLeaveDays', label: 'Annual leave (days)', type: 'number', required: true, placeholder: 'e.g. 18' },
          { id: 'sickLeave', label: 'Sick leave policy', type: 'select', required: true, options: ['As per Labor Code', 'Company policy (specify below)', 'Unlimited with medical certificate'] },
          { id: 'otherLeave', label: 'Other leave provisions', type: 'list', required: false, placeholder: 'e.g. 14 days maternity leave' },
        ],
      },
      {
        id: 'termination',
        title: 'Termination',
        fields: [
          { id: 'noticePeriod', label: 'Notice period', type: 'select', required: true, options: ['15 days', '1 month', '2 months', '3 months', 'As per Labor Code'] },
          { id: 'groundsForDismissal', label: 'Grounds for immediate dismissal', type: 'list', required: false, placeholder: 'e.g. Gross misconduct' },
          { id: 'severance', label: 'Severance terms', type: 'textarea', required: false, placeholder: 'Any terms beyond the Labor Code minimum' },
        ],
      },
      {
        id: 'confidentiality',
        title: 'Confidentiality',
        fields: [
          { id: 'nonDisclosure', label: 'Non-disclosure scope', type: 'textarea', required: false, placeholder: 'What information must remain confidential' },
          { id: 'nonCompeteDuration', label: 'Non-compete duration after exit', type: 'select', required: false, options: ['None', '6 months', '1 year', '2 years'] },
        ],
      },
    ],
  },
  {
    id: 'demand-notice',
    name: 'Demand Notice',
    icon: 'mail-outline',
    description: 'Formal demand letter requesting action or payment before legal proceedings.',
    category: 'Dispute',
    creditsCost: 3,
    sections: [
      {
        id: 'sender',
        title: 'Sender Details',
        fields: [
          { id: 'senderName', label: 'Your full name', type: 'text', required: true, placeholder: 'Full legal name' },
          { id: 'senderAddress', label: 'Your address', type: 'textarea', required: true, placeholder: 'Street, city, region' },
          { id: 'senderPhone', label: 'Your phone', type: 'text', required: false, placeholder: '+237...' },
        ],
      },
      {
        id: 'recipient',
        title: 'Recipient Details',
        fields: [
          { id: 'recipientName', label: 'Recipient full name', type: 'text', required: true, placeholder: 'Person or company name' },
          { id: 'recipientAddress', label: 'Recipient address', type: 'textarea', required: true, placeholder: 'Street, city, region' },
        ],
      },
      {
        id: 'background',
        title: 'Background',
        fields: [
          { id: 'relationship', label: 'Your relationship', type: 'select', required: true, options: ['Landlord/Tenant', 'Employer/Employee', 'Business partners', 'Buyer/Seller', 'Lender/Borrower', 'Other'] },
          { id: 'backgroundSummary', label: 'Summary of situation', type: 'textarea', required: true, placeholder: 'Describe what happened and when' },
        ],
      },
      {
        id: 'demand',
        title: 'Specific Demand',
        fields: [
          { id: 'demandType', label: 'Type of demand', type: 'select', required: true, options: ['Payment of money', 'Return of property', 'Performance of obligation', 'Cease and desist', 'Other'] },
          { id: 'amountOwed', label: 'Amount owed (if applicable)', type: 'currency', required: false, suffix: 'XAF', placeholder: 'e.g. 500000' },
          { id: 'demandDetails', label: 'What you are demanding', type: 'textarea', required: true, placeholder: 'Be specific about what you want' },
        ],
      },
      {
        id: 'deadline',
        title: 'Deadline',
        fields: [
          { id: 'deadlineDate', label: 'Deadline date', type: 'date', required: true },
          { id: 'deadlineDays', label: 'Days from receipt', type: 'number', required: false, placeholder: 'e.g. 15' },
        ],
      },
      {
        id: 'consequences',
        title: 'Consequences',
        fields: [
          { id: 'legalAction', label: 'Intended legal action', type: 'select', required: true, options: ['File civil suit', 'Report to authorities', 'Seek arbitration', 'File criminal complaint', 'Other'] },
          { id: 'additionalConsequences', label: 'Additional consequences', type: 'textarea', required: false, placeholder: 'e.g. Interest charges, public disclosure' },
        ],
      },
    ],
  },
  {
    id: 'nda',
    name: 'Non-Disclosure Agreement',
    icon: 'lock-closed-outline',
    description: 'Confidentiality agreement to protect sensitive information between parties.',
    category: 'Business',
    creditsCost: 3,
    sections: [
      {
        id: 'parties',
        title: 'Parties',
        fields: [
          { id: 'disclosingParty', label: 'Disclosing party name', type: 'text', required: true, placeholder: 'Person or company sharing info' },
          { id: 'disclosingAddress', label: 'Disclosing party address', type: 'textarea', required: true, placeholder: 'Full address' },
          { id: 'receivingParty', label: 'Receiving party name', type: 'text', required: true, placeholder: 'Person or company receiving info' },
          { id: 'receivingAddress', label: 'Receiving party address', type: 'textarea', required: true, placeholder: 'Full address' },
          { id: 'ndaType', label: 'Agreement type', type: 'select', required: true, options: ['One-way (unilateral)', 'Two-way (mutual)'] },
        ],
      },
      {
        id: 'definition',
        title: 'Confidential Information',
        fields: [
          { id: 'infoTypes', label: 'Types of confidential information', type: 'list', required: true, placeholder: 'e.g. Business plans, client lists, trade secrets' },
          { id: 'purpose', label: 'Purpose of disclosure', type: 'textarea', required: true, placeholder: 'Why is this information being shared?' },
        ],
      },
      {
        id: 'obligations',
        title: 'Obligations',
        fields: [
          { id: 'obligations', label: 'Specific obligations', type: 'list', required: true, placeholder: 'e.g. Not share with third parties' },
          { id: 'allowedDisclosure', label: 'Allowed disclosures', type: 'textarea', required: false, placeholder: 'e.g. May share with legal counsel under same NDA' },
        ],
      },
      {
        id: 'duration',
        title: 'Duration',
        fields: [
          { id: 'effectiveDate', label: 'Effective date', type: 'date', required: true },
          { id: 'confidentialityYears', label: 'Confidentiality period (years)', type: 'number', required: true, placeholder: 'e.g. 3' },
        ],
      },
      {
        id: 'exclusions',
        title: 'Exclusions',
        fields: [
          { id: 'exclusions', label: 'Information NOT covered', type: 'list', required: false, placeholder: 'e.g. Publicly available information' },
        ],
      },
      {
        id: 'remedies',
        title: 'Breach & Remedies',
        fields: [
          { id: 'penaltyAmount', label: 'Penalty for breach (if any)', type: 'currency', required: false, suffix: 'XAF', placeholder: 'e.g. 5000000' },
          { id: 'remedies', label: 'Remedies', type: 'select', required: true, options: ['Injunctive relief + damages', 'Monetary damages only', 'Injunctive relief only', 'As determined by court'] },
          { id: 'jurisdiction', label: 'Jurisdiction', type: 'text', required: false, placeholder: 'e.g. Courts of Douala, Cameroon' },
        ],
      },
    ],
  },
  {
    id: 'sale-agreement',
    name: 'Sale Agreement',
    icon: 'cart-outline',
    description: 'Contract for the sale of goods or property between buyer and seller.',
    category: 'Commerce',
    creditsCost: 5,
    sections: [
      {
        id: 'parties',
        title: 'Buyer & Seller',
        fields: [
          { id: 'sellerName', label: 'Seller full name', type: 'text', required: true, placeholder: 'Person or company name' },
          { id: 'sellerAddress', label: 'Seller address', type: 'textarea', required: true, placeholder: 'Full address' },
          { id: 'sellerIdNumber', label: 'Seller ID/registration', type: 'text', required: false, placeholder: 'National ID or company registration' },
          { id: 'buyerName', label: 'Buyer full name', type: 'text', required: true, placeholder: 'Person or company name' },
          { id: 'buyerAddress', label: 'Buyer address', type: 'textarea', required: true, placeholder: 'Full address' },
          { id: 'buyerIdNumber', label: 'Buyer ID/registration', type: 'text', required: false, placeholder: 'National ID or company registration' },
        ],
      },
      {
        id: 'item',
        title: 'Item Description',
        fields: [
          { id: 'itemCategory', label: 'Item category', type: 'select', required: true, options: ['Land/Property', 'Vehicle', 'Electronics', 'Goods/Merchandise', 'Equipment', 'Other'] },
          { id: 'itemDescription', label: 'Detailed description', type: 'textarea', required: true, placeholder: 'Model, serial number, size, condition, etc.' },
          { id: 'itemCondition', label: 'Condition', type: 'select', required: true, options: ['New', 'Like new', 'Good', 'Fair', 'As-is'] },
        ],
      },
      {
        id: 'price',
        title: 'Price & Payment',
        fields: [
          { id: 'totalPrice', label: 'Total price', type: 'currency', required: true, suffix: 'XAF', placeholder: 'e.g. 2500000' },
          { id: 'paymentMethod', label: 'Payment method', type: 'select', required: true, options: ['Full payment at signing', 'Installments', 'Bank transfer', 'Mobile Money', 'Cash'] },
          { id: 'installmentCount', label: 'Number of installments (if applicable)', type: 'number', required: false, placeholder: 'e.g. 6' },
          { id: 'installmentAmount', label: 'Amount per installment', type: 'currency', required: false, suffix: 'XAF', placeholder: 'e.g. 420000' },
        ],
      },
      {
        id: 'delivery',
        title: 'Delivery',
        fields: [
          { id: 'deliveryDate', label: 'Delivery/transfer date', type: 'date', required: true },
          { id: 'deliveryLocation', label: 'Delivery location', type: 'text', required: true, placeholder: 'Where the item will be handed over' },
          { id: 'deliveryMethod', label: 'Delivery method', type: 'select', required: false, options: ['In person', 'Shipped', 'Picked up by buyer', 'Title transfer (property)'] },
        ],
      },
      {
        id: 'warranty',
        title: 'Warranty & Defects',
        fields: [
          { id: 'warrantyPeriod', label: 'Warranty period', type: 'select', required: false, options: ['None (as-is)', '30 days', '90 days', '6 months', '1 year'] },
          { id: 'defectPolicy', label: 'Defect policy', type: 'textarea', required: false, placeholder: 'What happens if defects are found?' },
        ],
      },
      {
        id: 'dispute',
        title: 'Dispute Resolution',
        fields: [
          { id: 'disputeMethod', label: 'Resolution method', type: 'select', required: true, options: ['Negotiation first, then court', 'Mediation', 'Arbitration', 'Direct court action'] },
          { id: 'jurisdiction', label: 'Jurisdiction', type: 'text', required: false, placeholder: 'e.g. Courts of Yaounde' },
        ],
      },
    ],
  },
  {
    id: 'power-of-attorney',
    name: 'Power of Attorney',
    icon: 'hand-left-outline',
    description: 'Authorization for someone to act on your behalf in legal or financial matters.',
    category: 'Legal',
    creditsCost: 4,
    sections: [
      {
        id: 'principal',
        title: 'Principal',
        fields: [
          { id: 'principalName', label: 'Your full name', type: 'text', required: true, placeholder: 'Full legal name' },
          { id: 'principalAddress', label: 'Your address', type: 'textarea', required: true, placeholder: 'Full address' },
          { id: 'principalId', label: 'ID number', type: 'text', required: true, placeholder: 'National ID or passport number' },
        ],
      },
      {
        id: 'agent',
        title: 'Agent / Attorney-in-Fact',
        fields: [
          { id: 'agentName', label: 'Agent full name', type: 'text', required: true, placeholder: 'Full legal name of the person you are authorizing' },
          { id: 'agentAddress', label: 'Agent address', type: 'textarea', required: true, placeholder: 'Full address' },
          { id: 'agentId', label: 'Agent ID number', type: 'text', required: true, placeholder: 'National ID or passport number' },
          { id: 'agentRelation', label: 'Relationship to you', type: 'text', required: false, placeholder: 'e.g. Brother, lawyer, business partner' },
        ],
      },
      {
        id: 'powers',
        title: 'Powers Granted',
        fields: [
          { id: 'poaType', label: 'Type of power', type: 'select', required: true, options: ['General (all matters)', 'Special (specific matters only)'] },
          { id: 'specificPowers', label: 'Specific powers granted', type: 'list', required: true, placeholder: 'e.g. Sign documents on my behalf at the land registry' },
        ],
      },
      {
        id: 'limitations',
        title: 'Limitations',
        fields: [
          { id: 'limitations', label: 'Actions NOT authorized', type: 'list', required: false, placeholder: 'e.g. Cannot sell real property' },
          { id: 'maxAmount', label: 'Maximum transaction amount (if any)', type: 'currency', required: false, suffix: 'XAF', placeholder: 'e.g. 10000000' },
        ],
      },
      {
        id: 'duration',
        title: 'Duration & Revocation',
        fields: [
          { id: 'effectiveDate', label: 'Effective date', type: 'date', required: true },
          { id: 'expiryDate', label: 'Expiry date', type: 'date', required: false },
          { id: 'revocation', label: 'Revocation terms', type: 'select', required: true, options: ['Revocable at any time with written notice', 'Irrevocable until expiry date', 'Revocable with 7 days notice'] },
        ],
      },
    ],
  },
  {
    id: 'complaint-letter',
    name: 'Formal Complaint',
    icon: 'alert-circle-outline',
    description: 'Official complaint to an authority, institution, or organization.',
    category: 'Dispute',
    creditsCost: 2,
    sections: [
      {
        id: 'sender',
        title: 'Your Details',
        fields: [
          { id: 'senderName', label: 'Your full name', type: 'text', required: true, placeholder: 'Full legal name' },
          { id: 'senderAddress', label: 'Your address', type: 'textarea', required: true, placeholder: 'Street, city, region' },
          { id: 'senderPhone', label: 'Your phone', type: 'text', required: true, placeholder: '+237...' },
          { id: 'senderId', label: 'ID number', type: 'text', required: false, placeholder: 'National ID or passport' },
        ],
      },
      {
        id: 'recipient',
        title: 'Addressed To',
        fields: [
          { id: 'authority', label: 'Authority or institution', type: 'text', required: true, placeholder: 'e.g. Commissariat Central de Douala' },
          { id: 'officerName', label: 'Specific officer (if known)', type: 'text', required: false, placeholder: 'e.g. Le Commissaire' },
          { id: 'authorityAddress', label: 'Address', type: 'textarea', required: false, placeholder: 'Address of the institution' },
        ],
      },
      {
        id: 'facts',
        title: 'Statement of Facts',
        fields: [
          { id: 'incidentDate', label: 'Date of incident', type: 'date', required: true },
          { id: 'incidentLocation', label: 'Location of incident', type: 'text', required: true, placeholder: 'Where it happened' },
          { id: 'factsSummary', label: 'What happened', type: 'textarea', required: true, placeholder: 'Describe the facts in chronological order' },
          { id: 'personsInvolved', label: 'Persons involved', type: 'list', required: false, placeholder: 'e.g. Officer badge #1234' },
        ],
      },
      {
        id: 'grievance',
        title: 'Grievance',
        fields: [
          { id: 'rightsViolated', label: 'Rights violated', type: 'list', required: true, placeholder: 'e.g. Right to liberty, right to property' },
          { id: 'harmSuffered', label: 'Harm suffered', type: 'textarea', required: true, placeholder: 'Physical, financial, emotional, or other harm' },
        ],
      },
      {
        id: 'relief',
        title: 'Relief Sought',
        fields: [
          { id: 'reliefType', label: 'Type of relief', type: 'select', required: true, options: ['Investigation', 'Disciplinary action', 'Compensation', 'Apology', 'Policy change', 'Other'] },
          { id: 'reliefDetails', label: 'Specific relief requested', type: 'textarea', required: true, placeholder: 'What action do you want them to take?' },
        ],
      },
      {
        id: 'evidence',
        title: 'Supporting Evidence',
        fields: [
          { id: 'evidenceList', label: 'Documents or witnesses', type: 'list', required: false, placeholder: 'e.g. Photo of damaged property, receipt dated 2024-01-15' },
        ],
      },
    ],
  },
];
