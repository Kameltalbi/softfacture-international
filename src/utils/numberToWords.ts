
export function numberToWords(num: number, currency: string = 'EUR'): string {
  if (num === 0) return `zéro ${getCurrencyNames(currency).singular}`;

  const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
  const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante-dix', 'quatre-vingt', 'quatre-vingt-dix'];

  function convertHundreds(n: number): string {
    let result = '';

    if (n >= 100) {
      const hundreds = Math.floor(n / 100);
      if (hundreds === 1) {
        result += 'cent';
      } else {
        result += units[hundreds] + ' cent';
        if (hundreds > 1) {
          result += 's';
        }
      }
      if (n % 100 !== 0) {
        result += ' ';
      }
      n %= 100;
    }

    if (n >= 20) {
      const tensDigit = Math.floor(n / 10);
      const unitsDigit = n % 10;
      
      if (tensDigit === 7) {
        result += 'soixante';
        if (unitsDigit === 1) {
          result += ' et onze';
        } else if (unitsDigit > 1 && unitsDigit <= 9) {
          result += '-' + teens[unitsDigit + 10 - 10];
        } else if (unitsDigit === 0) {
          result += '-dix';
        }
      } else if (tensDigit === 9) {
        result += 'quatre-vingt';
        if (unitsDigit === 1) {
          result += ' et onze';  
        } else if (unitsDigit > 1 && unitsDigit <= 9) {
          result += '-' + teens[unitsDigit + 10 - 10];
        } else if (unitsDigit === 0) {
          result += '-dix';
        }
      } else {
        result += tens[tensDigit];
        if (unitsDigit === 1 && tensDigit !== 8) {
          result += ' et un';
        } else if (unitsDigit > 1) {
          result += '-' + units[unitsDigit];
        }
        // Cas spécial pour 81
        if (tensDigit === 8 && unitsDigit === 1) {
          result += '-un';
        }
      }
    } else if (n >= 10) {
      result += teens[n - 10];
    } else if (n > 0) {
      result += units[n];
    }

    return result;
  }

  function getCurrencyNames(currencyCode: string): { singular: string; plural: string; centSingular: string; centPlural: string } {
    const currencyNames: Record<string, { singular: string; plural: string; centSingular: string; centPlural: string }> = {
      'EUR': { singular: 'euro', plural: 'euros', centSingular: 'centime', centPlural: 'centimes' },
      'USD': { singular: 'dollar', plural: 'dollars', centSingular: 'cent', centPlural: 'cents' },
      'GBP': { singular: 'livre sterling', plural: 'livres sterling', centSingular: 'penny', centPlural: 'pence' },
      'CHF': { singular: 'franc suisse', plural: 'francs suisses', centSingular: 'centime', centPlural: 'centimes' },
      'CAD': { singular: 'dollar canadien', plural: 'dollars canadiens', centSingular: 'cent', centPlural: 'cents' },
      'JPY': { singular: 'yen', plural: 'yens', centSingular: 'sen', centPlural: 'sen' },
      'TND': { singular: 'dinar tunisien', plural: 'dinars tunisiens', centSingular: 'millime', centPlural: 'millimes' },
      'MAD': { singular: 'dirham marocain', plural: 'dirhams marocains', centSingular: 'centime', centPlural: 'centimes' },
      'DZD': { singular: 'dinar algérien', plural: 'dinars algériens', centSingular: 'centime', centPlural: 'centimes' },
    };
    
    return currencyNames[currencyCode] || { singular: 'unité', plural: 'unités', centSingular: 'centième', centPlural: 'centièmes' };
  }

  // Arrondir correctement le nombre selon la devise
  // Pour TND (Dinar Tunisien), utiliser 3 décimales (millimes)
  // Pour les autres devises, utiliser 2 décimales (centimes)
  const decimalPlaces = currency === 'TND' ? 3 : 2;
  const multiplier = Math.pow(10, decimalPlaces);
  const roundedNum = Math.round(num * multiplier) / multiplier;
  const wholePart = Math.floor(roundedNum);
  const centsPart = Math.round((roundedNum - wholePart) * multiplier);
  const currencyInfo = getCurrencyNames(currency);

  let result = '';

  if (wholePart >= 1000000) {
    const millions = Math.floor(wholePart / 1000000);
    result += convertHundreds(millions);
    if (millions === 1) {
      result += ' million';
    } else {
      result += ' millions';
    }
    
    const remainder = wholePart % 1000000;
    if (remainder > 0) {
      result += ' ';
      if (remainder >= 1000) {
        const thousands = Math.floor(remainder / 1000);
        if (thousands === 1) {
          result += 'mille ';
        } else {
          result += convertHundreds(thousands) + ' mille ';
        }
        const lastPart = remainder % 1000;
        if (lastPart > 0) {
          result += convertHundreds(lastPart);
        }
      } else {
        result += convertHundreds(remainder);
      }
    }
  } else if (wholePart >= 1000) {
    const thousands = Math.floor(wholePart / 1000);
    if (thousands === 1) {
      result += 'mille';
    } else {
      result += convertHundreds(thousands) + ' mille';
    }
    
    const remainder = wholePart % 1000;
    if (remainder > 0) {
      result += ' ' + convertHundreds(remainder);
    }
  } else {
    result += convertHundreds(wholePart);
  }

  // Ajout de la devise
  if (wholePart === 0) {
    result = 'zéro';
  }
  
  if (wholePart <= 1) {
    result += ' ' + currencyInfo.singular;
  } else {
    result += ' ' + currencyInfo.plural;
  }

  // Ajout des centimes/millimes s'il y en a
  if (centsPart > 0) {
    result += ' et ' + convertHundreds(centsPart);
    if (centsPart === 1) {
      result += ' ' + currencyInfo.centSingular;
    } else {
      result += ' ' + currencyInfo.centPlural;
    }
  }

  return result.charAt(0).toUpperCase() + result.slice(1);
}
