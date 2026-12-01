function validateMobileNumber(raw) {
  const cleaned = String(raw || '').trim().replace(/[\s\-().]/g, '');
  if (!cleaned) {
    return { valid: false, message: 'Mobile number is required' };
  }

  // International E.164 (+[1-9] followed by 6 to 14 digits) OR local PH (09XXXXXXXXX)
  const isInternational = /^\+[1-9]\d{6,14}$/.test(cleaned);
  const isLocalPH = /^09\d{9}$/.test(cleaned);

  if (!isInternational && !isLocalPH) {
    return {
      valid: false,
      message: 'Enter a valid mobile number (e.g., 09171234567 or international +14155550192)',
    };
  }

  // Reject all-same-digit placeholders like 09999999999 or +11111111111
  const digitsOnly = cleaned.replace(/^\+/, '');
  if (/^(\d)\1+$/.test(digitsOnly) || /^09(\d)\1{8}$/.test(digitsOnly)) {
    return {
      valid: false,
      message: 'Please enter a real mobile number, not repeated digits',
    };
  }

  return { valid: true, normalized: cleaned };
}

module.exports = validateMobileNumber;