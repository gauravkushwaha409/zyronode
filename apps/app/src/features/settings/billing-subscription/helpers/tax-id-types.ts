export interface TaxIdTypeOption {
	value: string;
	label: string;
}

const EU_COUNTRIES = [
	"AT",
	"BE",
	"BG",
	"HR",
	"CY",
	"CZ",
	"DK",
	"EE",
	"FI",
	"FR",
	"DE",
	"GR",
	"HU",
	"IE",
	"IT",
	"LV",
	"LT",
	"LU",
	"MT",
	"NL",
	"PL",
	"PT",
	"RO",
	"SK",
	"SI",
	"ES",
	"SE",
];

/**
 * Stripe's supported customer tax ID types (the `type` enum of a customer
 * tax ID in the Stripe API reference, copied for the 2026-10 docs; recheck
 * when Stripe adds types), each with the country it belongs to. Stripe checks
 * the number against the chosen type; the server does not filter by country,
 * so this list only keeps the select short. `eu_vat` and `eu_oss_vat` are
 * added for every EU country below, and `eu_vat` for GB (Northern Ireland).
 */
const TYPES: [country: string, value: string, label: string][] = [
	["AD", "ad_nrt", "Andorran NRT"],
	["AE", "ae_trn", "UAE TRN"],
	["AL", "al_tin", "Albanian TIN"],
	["AM", "am_tin", "Armenian TIN"],
	["AO", "ao_tin", "Angolan TIN"],
	["AR", "ar_cuit", "Argentine CUIT"],
	["AU", "au_abn", "Australian ABN"],
	["AU", "au_arn", "Australian ARN"],
	["AW", "aw_tin", "Aruban TIN"],
	["AZ", "az_tin", "Azerbaijani TIN"],
	["BA", "ba_tin", "Bosnian TIN"],
	["BB", "bb_tin", "Barbadian TIN"],
	["BD", "bd_bin", "Bangladeshi BIN"],
	["BF", "bf_ifu", "Burkinabe IFU"],
	["BG", "bg_uic", "Bulgarian UIC"],
	["BH", "bh_vat", "Bahraini VAT"],
	["BJ", "bj_ifu", "Beninese IFU"],
	["BO", "bo_tin", "Bolivian TIN"],
	["BR", "br_cnpj", "Brazilian CNPJ"],
	["BR", "br_cpf", "Brazilian CPF"],
	["BS", "bs_tin", "Bahamian TIN"],
	["BY", "by_tin", "Belarusian TIN"],
	["CA", "ca_bn", "Canadian BN"],
	["CA", "ca_gst_hst", "Canadian GST/HST"],
	["CA", "ca_pst_bc", "Canadian PST (BC)"],
	["CA", "ca_pst_mb", "Canadian PST (MB)"],
	["CA", "ca_pst_sk", "Canadian PST (SK)"],
	["CA", "ca_qst", "Canadian QST"],
	["CD", "cd_nif", "Congolese NIF"],
	["CH", "ch_uid", "Swiss UID"],
	["CH", "ch_vat", "Swiss VAT"],
	["CL", "cl_tin", "Chilean TIN"],
	["CM", "cm_niu", "Cameroonian NIU"],
	["CN", "cn_tin", "Chinese TIN"],
	["CO", "co_nit", "Colombian NIT"],
	["CR", "cr_tin", "Costa Rican TIN"],
	["CV", "cv_nif", "Cape Verdean NIF"],
	["DE", "de_stn", "German STN"],
	["DO", "do_rcn", "Dominican RCN"],
	["EC", "ec_ruc", "Ecuadorian RUC"],
	["EG", "eg_tin", "Egyptian TIN"],
	["ES", "es_cif", "Spanish CIF"],
	["ET", "et_tin", "Ethiopian TIN"],
	["GB", "gb_vat", "UK VAT"],
	["GE", "ge_vat", "Georgian VAT"],
	["GN", "gn_nif", "Guinean NIF"],
	["HK", "hk_br", "Hong Kong BR"],
	["HR", "hr_oib", "Croatian OIB"],
	["HU", "hu_tin", "Hungarian TIN"],
	["ID", "id_npwp", "Indonesian NPWP"],
	["IL", "il_vat", "Israeli VAT"],
	["IN", "in_gst", "Indian GST"],
	["IS", "is_vat", "Icelandic VAT"],
	["JP", "jp_cn", "Japanese CN"],
	["JP", "jp_rn", "Japanese RN"],
	["JP", "jp_trn", "Japanese TRN"],
	["KE", "ke_pin", "Kenyan PIN"],
	["KG", "kg_tin", "Kyrgyzstani TIN"],
	["KH", "kh_tin", "Cambodian TIN"],
	["KR", "kr_brn", "Korean BRN"],
	["KZ", "kz_bin", "Kazakhstani BIN"],
	["LA", "la_tin", "Laotian TIN"],
	["LI", "li_uid", "Liechtenstein UID"],
	["LI", "li_vat", "Liechtenstein VAT"],
	["MA", "ma_vat", "Moroccan VAT"],
	["MD", "md_vat", "Moldovan VAT"],
	["ME", "me_pib", "Montenegrin PIB"],
	["MK", "mk_vat", "North Macedonian VAT"],
	["MR", "mr_nif", "Mauritanian NIF"],
	["MX", "mx_rfc", "Mexican RFC"],
	["MY", "my_frp", "Malaysian FRP"],
	["MY", "my_itn", "Malaysian ITN"],
	["MY", "my_sst", "Malaysian SST"],
	["NG", "ng_tin", "Nigerian TIN"],
	["NO", "no_vat", "Norwegian VAT"],
	["NO", "no_voec", "Norwegian VOEC"],
	["NP", "np_pan", "Nepalese PAN"],
	["NZ", "nz_gst", "New Zealand GST"],
	["OM", "om_vat", "Omani VAT"],
	["PE", "pe_ruc", "Peruvian RUC"],
	["PH", "ph_tin", "Philippine TIN"],
	["RO", "ro_tin", "Romanian TIN"],
	["RS", "rs_pib", "Serbian PIB"],
	["RU", "ru_inn", "Russian INN"],
	["RU", "ru_kpp", "Russian KPP"],
	["SA", "sa_vat", "Saudi VAT"],
	["SG", "sg_gst", "Singapore GST"],
	["SG", "sg_uen", "Singapore UEN"],
	["SI", "si_tin", "Slovenian TIN"],
	["SN", "sn_ninea", "Senegalese NINEA"],
	["SR", "sr_fin", "Surinamese FIN"],
	["SV", "sv_nit", "Salvadoran NIT"],
	["TH", "th_vat", "Thai VAT"],
	["TJ", "tj_tin", "Tajikistani TIN"],
	["TR", "tr_tin", "Turkish TIN"],
	["TW", "tw_vat", "Taiwanese VAT"],
	["TZ", "tz_vat", "Tanzanian VAT"],
	["UA", "ua_vat", "Ukrainian VAT"],
	["UG", "ug_tin", "Ugandan TIN"],
	["US", "us_ein", "US EIN"],
	["UY", "uy_ruc", "Uruguayan RUC"],
	["UZ", "uz_tin", "Uzbek TIN"],
	["UZ", "uz_vat", "Uzbek VAT"],
	["VE", "ve_rif", "Venezuelan RIF"],
	["VN", "vn_tin", "Vietnamese TIN"],
	["ZA", "za_vat", "South African VAT"],
	["ZM", "zm_tin", "Zambian TIN"],
	["ZW", "zw_tin", "Zimbabwean TIN"],
];

const EU_VAT: TaxIdTypeOption = { value: "eu_vat", label: "EU VAT" };
const EU_OSS_VAT: TaxIdTypeOption = {
	value: "eu_oss_vat",
	label: "EU OSS VAT",
};

const TYPES_BY_COUNTRY: Record<string, TaxIdTypeOption[]> = {};
for (const [country, value, label] of TYPES) {
	TYPES_BY_COUNTRY[country] = [
		...(TYPES_BY_COUNTRY[country] ?? []),
		{ value, label },
	];
}
for (const country of EU_COUNTRIES) {
	TYPES_BY_COUNTRY[country] = [
		EU_VAT,
		...(TYPES_BY_COUNTRY[country] ?? []),
		EU_OSS_VAT,
	];
}
// Northern Ireland businesses carry an EU VAT number with a GB address.
const NORTHERN_IRELAND_COUNTRY = "GB";
TYPES_BY_COUNTRY[NORTHERN_IRELAND_COUNTRY] = [
	...(TYPES_BY_COUNTRY[NORTHERN_IRELAND_COUNTRY] ?? []),
	EU_VAT,
];

const ALL_TYPES = new Map<string, string>([
	...TYPES.map(([, value, label]) => [value, label] as const),
	[EU_VAT.value, EU_VAT.label],
	[EU_OSS_VAT.value, EU_OSS_VAT.label],
]);

export function taxIdTypesForCountry(
	country: string | undefined,
): TaxIdTypeOption[] {
	return (country && TYPES_BY_COUNTRY[country]) || [];
}

/** "EU VAT" for `eu_vat`; an unknown type falls back to its code. */
export function taxIdTypeLabel(type: string): string {
	return ALL_TYPES.get(type) ?? type;
}
