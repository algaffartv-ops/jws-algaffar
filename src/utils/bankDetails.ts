/**
 * Utility for parsing and managing detailed bank account information.
 * Supports explicit fields (bankName, nomorRekening, atasNama)
 * as well as legacy single-string fields (e.g. "Bank Muamalat 86776543").
 */

export interface DetailedBankInfo {
    bankName: string;
    nomorRekening: string;
    atasNama: string;
}

/**
 * Extracts distinct bankName, nomorRekening, and atasNama from input fields.
 */
export function extractBankDetails(
    explicitBank?: string,
    explicitNomorRekening?: string,
    explicitAtasNama?: string,
    legacyCombinedRek?: string
): DetailedBankInfo {
    let bankName = (explicitBank || '').trim();
    let nomorRekening = (explicitNomorRekening || '').trim();
    const atasNama = (explicitAtasNama || '').trim();

    // If explicit bank or nomorRekening is missing, try to intelligently extract from legacy combined rekening
    if ((!bankName || !nomorRekening) && legacyCombinedRek) {
        const text = legacyCombinedRek.trim();
        // Regex matches bank name and trailing account number (supports digits, spaces, hyphens)
        const match = text.match(/^(.*?)(?:\s*[-–:]\s*|\s+)(\d[\d\s-]*\d|\d+)$/);
        if (match) {
            if (!bankName) bankName = match[1].trim();
            if (!nomorRekening) nomorRekening = match[2].trim();
        } else if (!bankName) {
            bankName = text;
        }
    }

    return {
        bankName,
        nomorRekening,
        atasNama
    };
}
