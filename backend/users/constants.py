LIFE_SITUATIONS = [
    {'value': 'business_owner', 'label': 'Business owner'},
    {'value': 'landlord',       'label': 'Landlord'},
    {'value': 'tenant',         'label': 'Tenant / Renter'},
    {'value': 'employee',       'label': 'Employee'},
    {'value': 'employer',       'label': 'Employer'},
    {'value': 'student',        'label': 'Student'},
    {'value': 'parent',         'label': 'Parent / Guardian'},
    {'value': 'retiree',        'label': 'Retiree'},
    {'value': 'freelancer',     'label': 'Freelancer'},
]

LEGAL_INTERESTS = [
    {'value': 'property',        'label': 'Property & Real Estate'},
    {'value': 'business',        'label': 'Business & Commerce'},
    {'value': 'employment',      'label': 'Employment & Labor'},
    {'value': 'family',          'label': 'Family Law'},
    {'value': 'criminal',        'label': 'Criminal Law'},
    {'value': 'traffic',         'label': 'Traffic & Transport'},
    {'value': 'consumer',        'label': 'Consumer Rights'},
    {'value': 'immigration',     'label': 'Immigration'},
    {'value': 'tax',             'label': 'Tax Law'},
    {'value': 'land_agriculture','label': 'Land & Agriculture'},
    {'value': 'education',       'label': 'Education'},
    {'value': 'health',          'label': 'Health Law'},
    {'value': 'digital_rights',  'label': 'Digital Rights'},
]

OCCUPATIONS = [
    {'value': 'law_enforcement', 'label': 'Law Enforcement'},
    {'value': 'healthcare',      'label': 'Healthcare'},
    {'value': 'education',       'label': 'Education'},
    {'value': 'government',      'label': 'Government'},
    {'value': 'private_sector',  'label': 'Private Sector'},
    {'value': 'self_employed',   'label': 'Self-employed'},
    {'value': 'student',         'label': 'Student'},
    {'value': 'other',           'label': 'Other'},
]

# Flat value lists used for serializer validation
LIFE_SITUATION_VALUES = [c['value'] for c in LIFE_SITUATIONS]
LEGAL_INTEREST_VALUES = [c['value'] for c in LEGAL_INTERESTS]
OCCUPATION_VALUES     = [c['value'] for c in OCCUPATIONS]
