export function validateMobileNumber(raw) {
    const cleaned = String(raw || '').trim().replace(/[\s\-().]/g, '');
    if (!cleaned) {
    return { valid: false, message: 'Mobile number is required' };
    }

    const isInternational = /^\+[1-9]\d{6,14}$/.test(cleaned);
    const isLocalPH = /^09\d{9}$/.test(cleaned);

    if (!isInternational && !isLocalPH) {
    return {
        valid: false,
        message: 'Enter a valid mobile number (e.g., 09XXXXXXXXX or +XXXXXXXXXXX)', };
    }

    const digitsOnly = cleaned.replace(/^\+/, '');
    if (/^(\d)\1+$/.test(digitsOnly) || /^09(\d)\1{8}$/.test(digitsOnly)) {
    return {
        valid: false,
        message: 'Please enter a real mobile number, not repeated digits', };
    }

    return { valid: true, normalized: cleaned };
}