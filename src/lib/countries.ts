export const countries = [
  { name: 'Argentina', code: 'AR', flag: '🇦🇷' },
  { name: 'España', code: 'ES', flag: '🇪🇸' },
  { name: 'México', code: 'MX', flag: '🇲🇽' },
  { name: 'Colombia', code: 'CO', flag: '🇨🇴' },
  { name: 'Chile', code: 'CL', flag: '🇨🇱' },
  { name: 'Uruguay', code: 'UY', flag: '🇺🇾' },
  { name: 'Perú', code: 'PE', flag: '🇵🇪' },
  { name: 'Venezuela', code: 'VE', flag: '🇻🇪' },
  { name: 'Ecuador', code: 'EC', flag: '🇪🇨' },
  { name: 'Paraguay', code: 'PY', flag: '🇵🇾' },
  { name: 'Bolivia', code: 'BO', flag: '🇧🇴' },
  { name: 'Estados Unidos', code: 'US', flag: '🇺🇸' },
  { name: 'Brasil', code: 'BR', flag: '🇧🇷' },
  { name: 'Italia', code: 'IT', flag: '🇮🇹' },
  { name: 'Francia', code: 'FR', flag: '🇫🇷' },
  { name: 'Reino Unido', code: 'GB', flag: '🇬🇧' },
  { name: 'Otro', code: 'OT', flag: '🏳️' },
];

export function getFlag(identifier?: string) {
  if (!identifier) return '';
  // Buscar por código o por nombre para ser más robustos
  const country = countries.find(c => 
    c.code.toLowerCase() === identifier.toLowerCase() || 
    c.name.toLowerCase() === identifier.toLowerCase()
  );
  return country ? country.flag : '🏳️';
}
