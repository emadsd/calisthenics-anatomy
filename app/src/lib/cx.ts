/** Join class names, skipping falsy values. (NativeWind needs full class strings — never build them.) */
export const cx = (...parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join(' ');
